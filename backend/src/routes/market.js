import { Router } from 'express';
import { STOCKS, livePrices, generateHistoricalData, EXCHANGE_HOURS, getMarketStatus, generateNews } from '../services/MarketDataService.js';

const router = Router();

router.get('/stocks', (req, res) => {
  const { exchange, sector, search } = req.query;
  let stocks = Object.entries(STOCKS).map(([symbol, info]) => ({
    symbol, ...info, ...livePrices[symbol],
  }));
  if (exchange) stocks = stocks.filter(s => s.exchange === exchange);
  if (sector) stocks = stocks.filter(s => s.sector === sector);
  if (search) {
    const q = search.toLowerCase();
    stocks = stocks.filter(s => s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q));
  }
  res.json(stocks);
});

router.get('/quote/:symbol', (req, res) => {
  const { symbol } = req.params;
  const stock = STOCKS[symbol];
  if (!stock) return res.status(404).json({ error: 'Symbol not found' });
  res.json({ symbol, ...stock, ...livePrices[symbol], marketStatus: getMarketStatus(stock.exchange) });
});

router.get('/history/:symbol', (req, res) => {
  const { symbol } = req.params;
  if (!STOCKS[symbol]) return res.status(404).json({ error: 'Symbol not found' });
  res.json(generateHistoricalData(symbol));
});

router.get('/exchanges', (req, res) => {
  const exchanges = Object.entries(EXCHANGE_HOURS).map(([name, hours]) => ({
    name, ...hours, status: getMarketStatus(name),
  }));
  res.json(exchanges);
});

router.get('/sectors', (req, res) => {
  const sectors = [...new Set(Object.values(STOCKS).map(s => s.sector))];
  res.json(sectors);
});

router.get('/news', (req, res) => {
  const { symbol } = req.query;
  let news = generateNews();
  if (symbol) news = news.filter(n => n.symbol === symbol);
  res.json(news);
});

export default router;
