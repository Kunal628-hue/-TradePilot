import { v4 as uuidv4 } from 'uuid';
import { db } from '../models/db.js';
import { livePrices, STOCKS, getMarketStatus } from './MarketDataService.js';

export class TradingEngine {
  static placeOrder(userId, orderData) {
    const { symbol, side, type, quantity, price, stopPrice, duration } = orderData;
    const stock = STOCKS[symbol];
    if (!stock) return { error: 'Invalid symbol' };

    const marketStatus = getMarketStatus(stock.exchange);
    if (marketStatus === 'closed' && duration === 'DAY') {
      return { error: `${stock.exchange} is currently closed. Use GTC order or wait for market open.` };
    }

    const currentPrice = livePrices[symbol];
    if (!currentPrice) return { error: 'No price data available' };

    const portfolio = db.getPortfolio(userId);
    if (!portfolio) return { error: 'Portfolio not found' };

    // Validate order
    if (quantity <= 0) return { error: 'Quantity must be positive' };

    const order = {
      id: uuidv4(),
      userId,
      symbol,
      side, // BUY or SELL
      type, // MARKET, LIMIT, STOP, STOP_LIMIT, TRAILING_STOP
      quantity: parseInt(quantity),
      price: price ? parseFloat(price) : null,
      stopPrice: stopPrice ? parseFloat(stopPrice) : null,
      duration: duration || 'DAY', // DAY, GTC, GTD
      status: 'PENDING',
      filledQty: 0,
      avgFillPrice: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Try to fill immediately for market orders
    if (type === 'MARKET') {
      return this.fillOrder(order, portfolio, currentPrice);
    }

    // For limit/stop orders, check if they can be filled immediately
    if (type === 'LIMIT') {
      if (side === 'BUY' && currentPrice.ask <= price) {
        return this.fillOrder(order, portfolio, currentPrice);
      }
      if (side === 'SELL' && currentPrice.bid >= price) {
        return this.fillOrder(order, portfolio, currentPrice);
      }
    }

    // Queue the order
    order.status = 'OPEN';
    db.addOrder(order);
    return { success: true, order };
  }

  static fillOrder(order, portfolio, currentPrice) {
    // Simulate slippage (0.01% - 0.05%)
    const slippage = 1 + (Math.random() * 0.0004 + 0.0001) * (order.side === 'BUY' ? 1 : -1);
    const fillPrice = order.side === 'BUY'
      ? +(currentPrice.ask * slippage).toFixed(2)
      : +(currentPrice.bid * slippage).toFixed(2);

    const totalCost = fillPrice * order.quantity;

    if (order.side === 'BUY') {
      if (portfolio.cash < totalCost) {
        return { error: `Insufficient funds. Need $${totalCost.toFixed(2)}, have $${portfolio.cash.toFixed(2)}` };
      }
      portfolio.cash -= totalCost;

      // Add to holdings
      const existingHolding = portfolio.holdings.find(h => h.symbol === order.symbol);
      if (existingHolding) {
        const totalQty = existingHolding.quantity + order.quantity;
        existingHolding.avgCost = +((existingHolding.avgCost * existingHolding.quantity + totalCost) / totalQty).toFixed(2);
        existingHolding.quantity = totalQty;
      } else {
        portfolio.holdings.push({
          symbol: order.symbol,
          quantity: order.quantity,
          avgCost: fillPrice,
          purchasedAt: new Date().toISOString(),
        });
      }
    } else {
      // SELL
      const holding = portfolio.holdings.find(h => h.symbol === order.symbol);
      if (!holding || holding.quantity < order.quantity) {
        return { error: `Insufficient shares. Have ${holding ? holding.quantity : 0}, trying to sell ${order.quantity}` };
      }
      portfolio.cash += totalCost;
      holding.quantity -= order.quantity;
      if (holding.quantity === 0) {
        portfolio.holdings = portfolio.holdings.filter(h => h.symbol !== order.symbol);
      }
    }

    db.updatePortfolio(order.userId, portfolio);

    order.status = 'FILLED';
    order.filledQty = order.quantity;
    order.avgFillPrice = fillPrice;
    order.updatedAt = new Date().toISOString();
    db.addOrder(order);

    // Record trade
    const trade = {
      id: uuidv4(),
      userId: order.userId,
      orderId: order.id,
      symbol: order.symbol,
      side: order.side,
      quantity: order.quantity,
      price: fillPrice,
      total: totalCost,
      timestamp: new Date().toISOString(),
    };
    db.addTrade(trade);

    return { success: true, order, trade, portfolio };
  }
}
