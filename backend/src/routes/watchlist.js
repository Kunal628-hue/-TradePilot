import { Router } from 'express';
import { db } from '../models/db.js';

const router = Router();

router.get('/', (req, res) => {
  res.json(db.getWatchlist(req.user.id));
});

router.post('/add', (req, res) => {
  const { symbol } = req.body;
  const watchlist = db.getWatchlist(req.user.id);
  if (!watchlist.includes(symbol)) {
    watchlist.push(symbol);
    db.setWatchlist(req.user.id, watchlist);
  }
  res.json(watchlist);
});

router.delete('/:symbol', (req, res) => {
  const watchlist = db.getWatchlist(req.user.id).filter(s => s !== req.params.symbol);
  db.setWatchlist(req.user.id, watchlist);
  res.json(watchlist);
});

export default router;
