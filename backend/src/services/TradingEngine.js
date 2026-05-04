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

    const user = db.findUserById(userId);
    if (!user) return { error: 'User not found' };

    // Enforce Risk Rules
    const todayOrders = db.getOrders(userId).filter(o => 
      new Date(o.createdAt).toDateString() === new Date().toDateString()
    );
    
    if (todayOrders.length >= (user.riskRules?.maxTradesPerDay || 10)) {
      return { error: 'Daily trade limit reached. Take a break to maintain discipline.' };
    }

    if (type === 'STOP' || type === 'STOP_LIMIT') {
      const riskPerShare = Math.abs(currentPrice.price - stopPrice);
      const totalRisk = riskPerShare * quantity;
      const portfolio = db.getPortfolio(userId);
      const riskPct = (totalRisk / portfolio.totalValue) * 100;
      
      if (riskPct > (user.riskRules?.maxLossPerTrade || 2)) {
         return { error: `Risk too high: ${riskPct.toFixed(1)}% of portfolio. Max allowed is ${user.riskRules?.maxLossPerTrade}% per trade.` };
      }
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

    const totalCostBase = fillPrice * order.quantity;
    
    // Simulate Charges (STT, Brokerage, GST)
    const isIndian = currentPrice.currency === 'INR' || order.symbol === 'RELIANCE'; 
    const stt = totalCostBase * 0.001; // 0.1% STT
    const brokerage = isIndian ? 20 : 0; // Flat ₹20 per trade for Indian, $0 for US
    const exchangeCharge = totalCostBase * 0.0000345;
    const gst = (brokerage + exchangeCharge) * 0.18; // 18% GST on brokerage + exchange
    const totalCharges = stt + brokerage + exchangeCharge + gst;
    
    const totalCost = order.side === 'BUY' ? totalCostBase + totalCharges : totalCostBase - totalCharges;

    // Calculate Realism Score
    const slippagePct = Math.abs((fillPrice - currentPrice.price) / currentPrice.price) * 100;
    const realismScore = Math.min(99.9, Math.max(85.0, 100 - (slippagePct * 20))).toFixed(1);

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

    // AI Journaling
    const recentTrades = db.getTrades(order.userId).slice(-5);
    const lastTrade = recentTrades[0];
    let aiNote = `Trade executed based on ${order.type.toLowerCase()} parameters.`;
    
    // Simple behavioral detection: Revenge Trading
    if (lastTrade && (new Date() - new Date(lastTrade.timestamp)) < 30 * 60 * 1000) {
      if (lastTrade.side === 'SELL' && order.side === 'BUY') {
         aiNote += " Detected potential revenge trading pattern: entering shortly after an exit.";
      }
    }

    const trade = {
      id: uuidv4(),
      userId: order.userId,
      orderId: order.id,
      symbol: order.symbol,
      side: order.side,
      quantity: order.quantity,
      price: fillPrice,
      total: totalCost,
      charges: totalCharges,
      realismScore: realismScore,
      timestamp: new Date().toISOString(),
      aiNote: aiNote
    };
    db.addTrade(trade);

    // Award XP for disciplined trading
    let xpGain = 50;
    if (order.type !== 'MARKET') xpGain += 25; // Bonus for using limit/stop
    if (order.stopPrice) xpGain += 25; // Bonus for using protection
    
    const user = db.findUserById(order.userId);
    if (user) {
      user.xp = (user.xp || 0) + xpGain;
      // Update missions progress
      const slMission = user.missions.find(m => m.id === 'sl_trades');
      if (slMission && order.stopPrice && slMission.status === 'IN_PROGRESS') {
        slMission.progress += 1;
        if (slMission.progress >= slMission.target) {
          slMission.status = 'COMPLETED';
          user.xp += slMission.reward;
          user.unlockedFeatures.push('OPTIONS');
        }
      }
      db.updateUser(user.id, { xp: user.xp, missions: user.missions, unlockedFeatures: user.unlockedFeatures });
    }

    return { success: true, order, trade, portfolio, xpGain };
  }
}
