import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../models/db.js';

const router = Router();

router.get('/', (req, res) => {
  res.json(db.getAlerts(req.user.id));
});

router.post('/', (req, res) => {
  const { symbol, targetPrice, condition } = req.body;
  const alert = {
    id: uuidv4(), userId: req.user.id, symbol,
    targetPrice: parseFloat(targetPrice),
    condition, // 'above' or 'below'
    active: true, createdAt: new Date().toISOString(),
  };
  db.addAlert(alert);
  res.json(alert);
});

router.delete('/:id', (req, res) => {
  db.removeAlert(req.params.id);
  res.json({ success: true });
});

export default router;
