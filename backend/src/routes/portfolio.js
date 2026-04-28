import { Router } from 'express';
import { db } from '../models/db.js';
import { livePrices } from '../services/MarketDataService.js';

const router = Router();

router.get('/', (req, res) => {
  const portfolio = db.getPortfolio(req.user.id);
  if (!portfolio) return res.status(404).json({ error: 'Portfolio not found' });

  // Calculate current values
  let totalValue = portfolio.cash;
  let totalCost = 0;
  const holdingsWithPrices = portfolio.holdings.map(h => {
    const currentPrice = livePrices[h.symbol]?.price || h.avgCost;
    const marketValue = currentPrice * h.quantity;
    const costBasis = h.avgCost * h.quantity;
    const unrealizedPnL = marketValue - costBasis;
    const unrealizedPnLPercent = ((unrealizedPnL / costBasis) * 100);
    totalValue += marketValue;
    totalCost += costBasis;
    return {
      ...h, currentPrice, marketValue: +marketValue.toFixed(2),
      costBasis: +costBasis.toFixed(2), unrealizedPnL: +unrealizedPnL.toFixed(2),
      unrealizedPnLPercent: +unrealizedPnLPercent.toFixed(2),
      dayChange: livePrices[h.symbol]?.change || 0,
      dayChangePercent: livePrices[h.symbol]?.changePercent || 0,
    };
  });

  const totalPnL = totalValue - portfolio.initialCash;
  const totalPnLPercent = ((totalPnL / portfolio.initialCash) * 100);

  res.json({
    cash: +portfolio.cash.toFixed(2),
    totalValue: +totalValue.toFixed(2),
    initialCash: portfolio.initialCash,
    totalPnL: +totalPnL.toFixed(2),
    totalPnLPercent: +totalPnLPercent.toFixed(2),
    holdings: holdingsWithPrices,
    dayPnL: +holdingsWithPrices.reduce((sum, h) => sum + (h.dayChange * h.quantity), 0).toFixed(2),
  });
});

router.post('/reset', (req, res) => {
  db.updatePortfolio(req.user.id, {
    userId: req.user.id, cash: 100000, initialCash: 100000,
    holdings: [], createdAt: new Date().toISOString(),
  });
  res.json({ success: true, message: 'Portfolio reset to $100,000' });
});

export default router;
