import { Router } from 'express';
import { TradingEngine } from '../services/TradingEngine.js';
import { db } from '../models/db.js';

const router = Router();

router.post('/place', (req, res) => {
  try {
    const result = TradingEngine.placeOrder(req.user.id, req.body);
    if (result.error) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Order placement failed' });
  }
});

router.get('/orders', (req, res) => {
  const orders = db.getOrders(req.user.id);
  res.json(orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

router.get('/history', (req, res) => {
  const trades = db.getTrades(req.user.id);
  res.json(trades.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
});

export default router;
