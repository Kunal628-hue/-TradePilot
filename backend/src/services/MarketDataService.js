import INDIAN_STOCKS from './IndianStocks.js';
import US_STOCKS from './USStocks.js';
import GLOBAL_STOCKS from './GlobalStocks.js';

// Simulated market data for 50+ stocks across exchanges
const STOCKS_BASE = {
  // US Stocks (NYSE/NASDAQ)
  AAPL: { name: 'Apple Inc.', exchange: 'NASDAQ', currency: 'USD', sector: 'Technology', marketCap: 3200, pe: 33.5, base: 192.50 },
  MSFT: { name: 'Microsoft Corp.', exchange: 'NASDAQ', currency: 'USD', sector: 'Technology', marketCap: 3100, pe: 37.2, base: 420.80 },
  GOOGL: { name: 'Alphabet Inc.', exchange: 'NASDAQ', currency: 'USD', sector: 'Technology', marketCap: 2100, pe: 27.8, base: 175.20 },
  AMZN: { name: 'Amazon.com Inc.', exchange: 'NASDAQ', currency: 'USD', sector: 'Consumer Cyclical', marketCap: 1900, pe: 62.5, base: 186.40 },
  NVDA: { name: 'NVIDIA Corp.', exchange: 'NASDAQ', currency: 'USD', sector: 'Technology', marketCap: 2800, pe: 72.1, base: 880.50 },
  META: { name: 'Meta Platforms', exchange: 'NASDAQ', currency: 'USD', sector: 'Technology', marketCap: 1300, pe: 28.9, base: 505.75 },
  TSLA: { name: 'Tesla Inc.', exchange: 'NASDAQ', currency: 'USD', sector: 'Consumer Cyclical', marketCap: 580, pe: 45.3, base: 182.30 },
  JPM: { name: 'JPMorgan Chase', exchange: 'NYSE', currency: 'USD', sector: 'Financial Services', marketCap: 580, pe: 12.1, base: 198.60 },
  V: { name: 'Visa Inc.', exchange: 'NYSE', currency: 'USD', sector: 'Financial Services', marketCap: 560, pe: 31.2, base: 280.40 },
  JNJ: { name: 'Johnson & Johnson', exchange: 'NYSE', currency: 'USD', sector: 'Healthcare', marketCap: 380, pe: 22.8, base: 156.70 },
  WMT: { name: 'Walmart Inc.', exchange: 'NYSE', currency: 'USD', sector: 'Consumer Defensive', marketCap: 530, pe: 28.4, base: 165.80 },
  MA: { name: 'Mastercard Inc.', exchange: 'NYSE', currency: 'USD', sector: 'Financial Services', marketCap: 420, pe: 34.5, base: 455.20 },
  PG: { name: 'Procter & Gamble', exchange: 'NYSE', currency: 'USD', sector: 'Consumer Defensive', marketCap: 370, pe: 26.1, base: 158.90 },
  UNH: { name: 'UnitedHealth Group', exchange: 'NYSE', currency: 'USD', sector: 'Healthcare', marketCap: 480, pe: 22.5, base: 520.30 },
  HD: { name: 'Home Depot', exchange: 'NYSE', currency: 'USD', sector: 'Consumer Cyclical', marketCap: 350, pe: 24.8, base: 352.40 },
  DIS: { name: 'Walt Disney Co.', exchange: 'NYSE', currency: 'USD', sector: 'Communication', marketCap: 195, pe: 44.2, base: 112.50 },
  NFLX: { name: 'Netflix Inc.', exchange: 'NASDAQ', currency: 'USD', sector: 'Communication', marketCap: 280, pe: 48.3, base: 635.20 },
  AMD: { name: 'AMD Inc.', exchange: 'NASDAQ', currency: 'USD', sector: 'Technology', marketCap: 240, pe: 280, base: 162.80 },
  CRM: { name: 'Salesforce Inc.', exchange: 'NYSE', currency: 'USD', sector: 'Technology', marketCap: 280, pe: 52.1, base: 295.60 },
  INTC: { name: 'Intel Corp.', exchange: 'NASDAQ', currency: 'USD', sector: 'Technology', marketCap: 120, pe: -15, base: 31.20 },
  AVGO: { name: 'Broadcom Inc.', exchange: 'NASDAQ', currency: 'USD', sector: 'Technology', marketCap: 680, pe: 38.2, base: 1420.50 },
  COST: { name: 'Costco Wholesale', exchange: 'NASDAQ', currency: 'USD', sector: 'Consumer Defensive', marketCap: 380, pe: 52.3, base: 860.40 },
  ADBE: { name: 'Adobe Inc.', exchange: 'NASDAQ', currency: 'USD', sector: 'Technology', marketCap: 240, pe: 46.5, base: 535.80 },
  ORCL: { name: 'Oracle Corp.', exchange: 'NYSE', currency: 'USD', sector: 'Technology', marketCap: 340, pe: 35.8, base: 125.60 },
  PEP: { name: 'PepsiCo Inc.', exchange: 'NASDAQ', currency: 'USD', sector: 'Consumer Defensive', marketCap: 230, pe: 25.1, base: 168.90 },
  KO: { name: 'Coca-Cola Co.', exchange: 'NYSE', currency: 'USD', sector: 'Consumer Defensive', marketCap: 260, pe: 23.8, base: 62.40 },
  PYPL: { name: 'PayPal Holdings', exchange: 'NASDAQ', currency: 'USD', sector: 'Financial Services', marketCap: 72, pe: 18.5, base: 65.80 },
  BAC: { name: 'Bank of America', exchange: 'NYSE', currency: 'USD', sector: 'Financial Services', marketCap: 310, pe: 13.2, base: 38.50 },
  XOM: { name: 'Exxon Mobil', exchange: 'NYSE', currency: 'USD', sector: 'Energy', marketCap: 460, pe: 12.8, base: 108.20 },
  CVX: { name: 'Chevron Corp.', exchange: 'NYSE', currency: 'USD', sector: 'Energy', marketCap: 290, pe: 14.5, base: 155.30 },
  ABBV: { name: 'AbbVie Inc.', exchange: 'NYSE', currency: 'USD', sector: 'Healthcare', marketCap: 310, pe: 16.2, base: 175.40 },
  MRK: { name: 'Merck & Co.', exchange: 'NYSE', currency: 'USD', sector: 'Healthcare', marketCap: 320, pe: 18.5, base: 128.60 },
  PFE: { name: 'Pfizer Inc.', exchange: 'NYSE', currency: 'USD', sector: 'Healthcare', marketCap: 155, pe: 22.1, base: 27.80 },
  LLY: { name: 'Eli Lilly', exchange: 'NYSE', currency: 'USD', sector: 'Healthcare', marketCap: 780, pe: 125, base: 820.50 },
  GS: { name: 'Goldman Sachs', exchange: 'NYSE', currency: 'USD', sector: 'Financial Services', marketCap: 160, pe: 15.8, base: 475.30 },
  MS: { name: 'Morgan Stanley', exchange: 'NYSE', currency: 'USD', sector: 'Financial Services', marketCap: 155, pe: 16.2, base: 98.50 },
  T: { name: 'AT&T Inc.', exchange: 'NYSE', currency: 'USD', sector: 'Communication', marketCap: 125, pe: 8.5, base: 17.40 },
  VZ: { name: 'Verizon Comm.', exchange: 'NYSE', currency: 'USD', sector: 'Communication', marketCap: 170, pe: 9.2, base: 40.80 },
  NKE: { name: 'Nike Inc.', exchange: 'NYSE', currency: 'USD', sector: 'Consumer Cyclical', marketCap: 140, pe: 28.5, base: 92.60 },
  UBER: { name: 'Uber Technologies', exchange: 'NYSE', currency: 'USD', sector: 'Technology', marketCap: 155, pe: 85, base: 76.20 },
  SQ: { name: 'Block Inc.', exchange: 'NYSE', currency: 'USD', sector: 'Technology', marketCap: 42, pe: -20, base: 72.40 },
  COIN: { name: 'Coinbase Global', exchange: 'NASDAQ', currency: 'USD', sector: 'Financial Services', marketCap: 55, pe: 35.2, base: 225.80 },
  SHOP: { name: 'Shopify Inc.', exchange: 'NYSE', currency: 'USD', sector: 'Technology', marketCap: 95, pe: 72.5, base: 78.40 },
  SNAP: { name: 'Snap Inc.', exchange: 'NYSE', currency: 'USD', sector: 'Communication', marketCap: 18, pe: -25, base: 11.20 },
  PLTR: { name: 'Palantir Tech.', exchange: 'NYSE', currency: 'USD', sector: 'Technology', marketCap: 55, pe: 220, base: 24.80 },

  // Indian Stocks (NSE)
  RELIANCE: { name: 'Reliance Industries', exchange: 'NSE', currency: 'INR', sector: 'Energy', marketCap: 19500, pe: 28.5, base: 2880.50 },
  TCS: { name: 'Tata Consultancy', exchange: 'NSE', currency: 'INR', sector: 'Technology', marketCap: 15200, pe: 32.1, base: 4120.30 },
  INFY: { name: 'Infosys Ltd.', exchange: 'NSE', currency: 'INR', sector: 'Technology', marketCap: 7500, pe: 28.9, base: 1580.40 },
  HDFCBANK: { name: 'HDFC Bank', exchange: 'NSE', currency: 'INR', sector: 'Financial Services', marketCap: 12800, pe: 19.2, base: 1650.20 },
  ICICIBANK: { name: 'ICICI Bank', exchange: 'NSE', currency: 'INR', sector: 'Financial Services', marketCap: 8200, pe: 18.5, base: 1120.80 },
  WIPRO: { name: 'Wipro Ltd.', exchange: 'NSE', currency: 'INR', sector: 'Technology', marketCap: 2800, pe: 23.4, base: 480.60 },
  HINDUNILVR: { name: 'Hindustan Unilever', exchange: 'NSE', currency: 'INR', sector: 'Consumer Defensive', marketCap: 5800, pe: 58.2, base: 2450.70 },
  TATAMOTORS: { name: 'Tata Motors', exchange: 'NSE', currency: 'INR', sector: 'Consumer Cyclical', marketCap: 3200, pe: 8.5, base: 980.40 },
  SBIN: { name: 'State Bank of India', exchange: 'NSE', currency: 'INR', sector: 'Financial Services', marketCap: 7100, pe: 11.2, base: 780.50 },
  BAJFINANCE: { name: 'Bajaj Finance', exchange: 'NSE', currency: 'INR', sector: 'Financial Services', marketCap: 4500, pe: 35.8, base: 7200.30 },
  ITC: { name: 'ITC Ltd.', exchange: 'NSE', currency: 'INR', sector: 'Consumer Defensive', marketCap: 5500, pe: 26.5, base: 445.20 },
  KOTAKBANK: { name: 'Kotak Mahindra Bank', exchange: 'NSE', currency: 'INR', sector: 'Financial Services', marketCap: 3800, pe: 20.1, base: 1780.50 },
  LT: { name: 'Larsen & Toubro', exchange: 'NSE', currency: 'INR', sector: 'Industrials', marketCap: 5100, pe: 33.2, base: 3520.80 },
  AXISBANK: { name: 'Axis Bank', exchange: 'NSE', currency: 'INR', sector: 'Financial Services', marketCap: 3500, pe: 14.8, base: 1150.30 },
  SUNPHARMA: { name: 'Sun Pharma', exchange: 'NSE', currency: 'INR', sector: 'Healthcare', marketCap: 4200, pe: 38.5, base: 1720.60 },
  MARUTI: { name: 'Maruti Suzuki', exchange: 'NSE', currency: 'INR', sector: 'Consumer Cyclical', marketCap: 3800, pe: 28.9, base: 12500.40 },
  HCLTECH: { name: 'HCL Technologies', exchange: 'NSE', currency: 'INR', sector: 'Technology', marketCap: 4100, pe: 24.3, base: 1580.90 },
  TITAN: { name: 'Titan Company', exchange: 'NSE', currency: 'INR', sector: 'Consumer Cyclical', marketCap: 3200, pe: 82.5, base: 3580.20 },
  ADANIENT: { name: 'Adani Enterprises', exchange: 'NSE', currency: 'INR', sector: 'Energy', marketCap: 3600, pe: 75.2, base: 3150.70 },
  POWERGRID: { name: 'Power Grid Corp', exchange: 'NSE', currency: 'INR', sector: 'Utilities', marketCap: 2800, pe: 16.5, base: 310.40 },
  NTPC: { name: 'NTPC Ltd.', exchange: 'NSE', currency: 'INR', sector: 'Utilities', marketCap: 3500, pe: 18.2, base: 380.60 },
  TATASTEEL: { name: 'Tata Steel', exchange: 'NSE', currency: 'INR', sector: 'Basic Materials', marketCap: 1900, pe: 12.8, base: 155.30 },
  DRREDDY: { name: "Dr. Reddy's Labs", exchange: 'NSE', currency: 'INR', sector: 'Healthcare', marketCap: 1100, pe: 20.5, base: 6520.80 },
  COALINDIA: { name: 'Coal India', exchange: 'NSE', currency: 'INR', sector: 'Energy', marketCap: 2900, pe: 8.5, base: 475.20 },
  BHARTIARTL: { name: 'Bharti Airtel', exchange: 'NSE', currency: 'INR', sector: 'Communication', marketCap: 8500, pe: 78.3, base: 1680.50 },
  ASIANPAINT: { name: 'Asian Paints', exchange: 'NSE', currency: 'INR', sector: 'Basic Materials', marketCap: 2700, pe: 58.4, base: 2850.30 },
  TECHM: { name: 'Tech Mahindra', exchange: 'NSE', currency: 'INR', sector: 'Technology', marketCap: 1500, pe: 42.1, base: 1580.40 },
  ONGC: { name: 'ONGC Ltd.', exchange: 'NSE', currency: 'INR', sector: 'Energy', marketCap: 3300, pe: 7.8, base: 265.80 },
  JSWSTEEL: { name: 'JSW Steel', exchange: 'NSE', currency: 'INR', sector: 'Basic Materials', marketCap: 2200, pe: 28.5, base: 895.60 },
  TATAPOWER: { name: 'Tata Power', exchange: 'NSE', currency: 'INR', sector: 'Utilities', marketCap: 1400, pe: 35.2, base: 435.20 },
  BAJAJFINSV: { name: 'Bajaj Finserv', exchange: 'NSE', currency: 'INR', sector: 'Financial Services', marketCap: 2600, pe: 32.1, base: 1620.50 },
  ZOMATO: { name: 'Zomato Ltd.', exchange: 'NSE', currency: 'INR', sector: 'Technology', marketCap: 1800, pe: 320, base: 215.30 },
  PAYTM: { name: 'One97 Communications', exchange: 'NSE', currency: 'INR', sector: 'Technology', marketCap: 450, pe: -25, base: 680.40 },

  // UK Stocks (LSE)
  'SHEL.L': { name: 'Shell plc', exchange: 'LSE', currency: 'GBP', sector: 'Energy', marketCap: 210, pe: 12.3, base: 27.80 },
  'AZN.L': { name: 'AstraZeneca plc', exchange: 'LSE', currency: 'GBP', sector: 'Healthcare', marketCap: 225, pe: 38.5, base: 118.50 },
  'HSBA.L': { name: 'HSBC Holdings', exchange: 'LSE', currency: 'GBP', sector: 'Financial Services', marketCap: 155, pe: 7.2, base: 7.45 },
  'BP.L': { name: 'BP plc', exchange: 'LSE', currency: 'GBP', sector: 'Energy', marketCap: 95, pe: 14.8, base: 5.12 },
  'VOD.L': { name: 'Vodafone Group', exchange: 'LSE', currency: 'GBP', sector: 'Communication', marketCap: 20, pe: -5.2, base: 0.72 },

  // Japanese Stocks (TSE)
  '7203.T': { name: 'Toyota Motor', exchange: 'TSE', currency: 'JPY', sector: 'Consumer Cyclical', marketCap: 42000, pe: 10.5, base: 3250 },
  '6758.T': { name: 'Sony Group', exchange: 'TSE', currency: 'JPY', sector: 'Technology', marketCap: 16800, pe: 18.2, base: 13200 },
  '9984.T': { name: 'SoftBank Group', exchange: 'TSE', currency: 'JPY', sector: 'Technology', marketCap: 12500, pe: -8.5, base: 8450 },

  // Crypto
  BTC: { name: 'Bitcoin', exchange: 'CRYPTO', currency: 'USD', sector: 'Cryptocurrency', marketCap: 1350, pe: 0, base: 68500 },
  ETH: { name: 'Ethereum', exchange: 'CRYPTO', currency: 'USD', sector: 'Cryptocurrency', marketCap: 420, pe: 0, base: 3520 },
  SOL: { name: 'Solana', exchange: 'CRYPTO', currency: 'USD', sector: 'Cryptocurrency', marketCap: 78, pe: 0, base: 178.40 },
  ADA: { name: 'Cardano', exchange: 'CRYPTO', currency: 'USD', sector: 'Cryptocurrency', marketCap: 22, pe: 0, base: 0.62 },
  DOGE: { name: 'Dogecoin', exchange: 'CRYPTO', currency: 'USD', sector: 'Cryptocurrency', marketCap: 24, pe: 0, base: 0.165 },
  DOT: { name: 'Polkadot', exchange: 'CRYPTO', currency: 'USD', sector: 'Cryptocurrency', marketCap: 10, pe: 0, base: 7.80 },
  AVAX: { name: 'Avalanche', exchange: 'CRYPTO', currency: 'USD', sector: 'Cryptocurrency', marketCap: 15, pe: 0, base: 38.50 },
  LINK: { name: 'Chainlink', exchange: 'CRYPTO', currency: 'USD', sector: 'Cryptocurrency', marketCap: 9, pe: 0, base: 15.20 },
  MATIC: { name: 'Polygon', exchange: 'CRYPTO', currency: 'USD', sector: 'Cryptocurrency', marketCap: 7, pe: 0, base: 0.72 },
  XRP: { name: 'Ripple', exchange: 'CRYPTO', currency: 'USD', sector: 'Cryptocurrency', marketCap: 35, pe: 0, base: 0.58 },
  BNB: { name: 'BNB', exchange: 'CRYPTO', currency: 'USD', sector: 'Cryptocurrency', marketCap: 92, pe: 0, base: 605.20 },
  // Indian F&O (Simulated)
  NIFTY_25000_CE: { name: 'NIFTY 25000 CE 30MAY', exchange: 'NSE_FO', currency: 'INR', sector: 'Indices', marketCap: 0, pe: 0, base: 145.20, lotSize: 50 },
  NIFTY_25000_PE: { name: 'NIFTY 25000 PE 30MAY', exchange: 'NSE_FO', currency: 'INR', sector: 'Indices', marketCap: 0, pe: 0, base: 112.40, lotSize: 50 },
  BANKNIFTY_FUT: { name: 'BANKNIFTY MAY FUT', exchange: 'NSE_FO', currency: 'INR', sector: 'Indices', marketCap: 0, pe: 0, base: 48500, lotSize: 15 },
};

// Combine: base stocks + Indian + US + Global (base stocks take priority on conflicts)
const ALL_STOCKS = { ...INDIAN_STOCKS, ...US_STOCKS, ...GLOBAL_STOCKS, ...STOCKS_BASE };
const STOCKS = ALL_STOCKS;

console.log(`📊 Loaded ${Object.keys(STOCKS).length} stocks across ${[...new Set(Object.values(STOCKS).map(s => s.exchange))].join(', ')}`);

// Generate realistic OHLCV data
function generateCandle(base, volatility = 0.02) {
  const change = (Math.random() - 0.48) * volatility * base;
  const open = base + change;
  const high = open + Math.random() * volatility * base * 0.5;
  const low = open - Math.random() * volatility * base * 0.5;
  const close = low + Math.random() * (high - low);
  const volume = Math.floor(Math.random() * 10000000) + 500000;
  return { open: +open.toFixed(2), high: +high.toFixed(2), low: +low.toFixed(2), close: +close.toFixed(2), volume };
}

// Generate historical data (180 days)
function generateHistoricalData(symbol) {
  const stock = STOCKS[symbol];
  if (!stock) return [];

  const data = [];
  let currentBase = stock.base * (0.85 + Math.random() * 0.15);
  const now = Date.now();

  for (let i = 180; i >= 0; i--) {
    const timestamp = now - i * 86400000;
    const date = new Date(timestamp);
    // Skip weekends for non-crypto
    if (stock.exchange !== 'CRYPTO' && (date.getDay() === 0 || date.getDay() === 6)) continue;

    const candle = generateCandle(currentBase);
    currentBase = candle.close;
    data.push({
      time: Math.floor(timestamp / 1000),
      ...candle,
    });
  }

  // Ensure last candle close is near the stock's base price
  if (data.length > 0) {
    data[data.length - 1].close = stock.base;
  }

  return data;
}

// Live price simulation
const livePrices = {};
function initializePrices() {
  for (const [symbol, stock] of Object.entries(STOCKS)) {
    const spread = stock.base * 0.001; // 0.1% spread
    livePrices[symbol] = {
      symbol,
      price: stock.base,
      bid: +(stock.base - spread).toFixed(2),
      ask: +(stock.base + spread).toFixed(2),
      change: +(Math.random() * 6 - 3).toFixed(2),
      changePercent: +((Math.random() * 4 - 2)).toFixed(2),
      volume: Math.floor(Math.random() * 50000000) + 1000000,
      dayHigh: +(stock.base * 1.02).toFixed(2),
      dayLow: +(stock.base * 0.98).toFixed(2),
      prevClose: +(stock.base * (1 - (Math.random() * 0.02 - 0.01))).toFixed(2),
      timestamp: Date.now(),
    };
  }
}

function tickPrices() {
  for (const [symbol, stock] of Object.entries(STOCKS)) {
    const current = livePrices[symbol];
    const volatility = stock.exchange === 'CRYPTO' ? 0.003 : 0.001;
    const change = (Math.random() - 0.48) * volatility * current.price;
    const newPrice = +(current.price + change).toFixed(2);
    
    const status = getMarketStatus(stock.exchange);
    const spreadMult = (status === 'pre-market' || status === 'after-hours') ? 3 : 1;
    const spread = newPrice * 0.001 * spreadMult;

    const dayChange = +(newPrice - current.prevClose).toFixed(2);
    const dayChangePercent = +((dayChange / current.prevClose) * 100).toFixed(2);

    livePrices[symbol] = {
      ...current,
      price: newPrice,
      bid: +(newPrice - spread).toFixed(2),
      ask: +(newPrice + spread).toFixed(2),
      change: dayChange,
      changePercent: dayChangePercent,
      dayHigh: Math.max(current.dayHigh, newPrice),
      dayLow: Math.min(current.dayLow, newPrice),
      volume: current.volume + Math.floor(Math.random() * 10000),
      timestamp: Date.now(),
    };
  }
}

initializePrices();

// Market hours configuration
const EXCHANGE_HOURS = {
  NYSE: { open: '09:30', close: '16:00', timezone: 'America/New_York', preMarketOpen: '04:00', afterHoursClose: '20:00' },
  NASDAQ: { open: '09:30', close: '16:00', timezone: 'America/New_York', preMarketOpen: '04:00', afterHoursClose: '20:00' },
  NSE: { open: '09:15', close: '15:30', timezone: 'Asia/Kolkata', preMarketOpen: '09:00', afterHoursClose: '15:30' },
  BSE: { open: '09:15', close: '15:30', timezone: 'Asia/Kolkata', preMarketOpen: '09:00', afterHoursClose: '15:30' },
  LSE: { open: '08:00', close: '16:30', timezone: 'Europe/London', preMarketOpen: '07:00', afterHoursClose: '16:30' },
  TSE: { open: '09:00', close: '15:00', timezone: 'Asia/Tokyo', preMarketOpen: '08:00', afterHoursClose: '15:00' },
  HKEX: { open: '09:30', close: '16:00', timezone: 'Asia/Hong_Kong', preMarketOpen: '09:00', afterHoursClose: '16:00' },
  CRYPTO: { open: '00:00', close: '23:59', timezone: 'UTC', preMarketOpen: '00:00', afterHoursClose: '23:59' },
};

function getMarketStatus(exchange) {
  if (exchange === 'CRYPTO') return 'open';

  const hours = EXCHANGE_HOURS[exchange];
  if (!hours) return 'unknown';

  const now = new Date();
  // Simplified: use UTC offset approximation
  const offsets = {
    'America/New_York': -4, 'Asia/Kolkata': 5.5, 'Europe/London': 1,
    'Asia/Tokyo': 9, 'Asia/Hong_Kong': 8, UTC: 0,
  };

  const offset = offsets[hours.timezone] || 0;
  const localHour = (now.getUTCHours() + offset + 24) % 24;
  const localMinute = now.getUTCMinutes() + (offset % 1) * 60;
  const localTime = localHour * 60 + localMinute;

  const [openH, openM] = hours.open.split(':').map(Number);
  const [closeH, closeM] = hours.close.split(':').map(Number);
  const [preH, preM] = hours.preMarketOpen.split(':').map(Number);
  const [afterH, afterM] = hours.afterHoursClose.split(':').map(Number);

  const openTime = openH * 60 + openM;
  const closeTime = closeH * 60 + closeM;
  const preTime = preH * 60 + preM;
  const afterTime = afterH * 60 + afterM;

  const day = now.getDay();
  if (day === 0 || day === 6) return 'closed';

  if (localTime >= openTime && localTime < closeTime) return 'open';
  if (localTime >= preTime && localTime < openTime) return 'pre-market';
  if (localTime >= closeTime && localTime < afterTime) return 'after-hours';
  return 'closed';
}

// News simulation
const NEWS_TEMPLATES = [
  { title: '{company} Reports Strong Q4 Earnings, Beats Estimates', sentiment: 'bullish' },
  { title: '{company} Announces New Product Launch for 2025', sentiment: 'bullish' },
  { title: '{company} CEO Discusses Growth Strategy in Interview', sentiment: 'neutral' },
  { title: 'Analysts Upgrade {company} to Buy Rating', sentiment: 'bullish' },
  { title: '{company} Faces Regulatory Scrutiny Over Data Practices', sentiment: 'bearish' },
  { title: '{company} Expands Operations to New Markets', sentiment: 'bullish' },
  { title: '{company} Stock Slides on Weak Guidance', sentiment: 'bearish' },
  { title: 'Breaking: {company} Announces Major Partnership', sentiment: 'bullish' },
  { title: '{company} Shares Dip After Industry Downturn', sentiment: 'bearish' },
  { title: '{company} Invests Heavily in AI and Automation', sentiment: 'bullish' },
  { title: 'Insider Selling Detected at {company}', sentiment: 'bearish' },
  { title: '{company} Board Approves Share Buyback Program', sentiment: 'bullish' },
  { title: '{company} Revenue Growth Slows in Latest Report', sentiment: 'bearish' },
  { title: 'Market Watch: {company} Hits 52-Week High', sentiment: 'bullish' },
  { title: '{company} Settles Class Action Lawsuit for $2B', sentiment: 'bearish' },
];

function generateNews() {
  const symbols = Object.keys(STOCKS);
  const news = [];
  for (let i = 0; i < 25; i++) {
    const symbol = symbols[Math.floor(Math.random() * symbols.length)];
    const template = NEWS_TEMPLATES[Math.floor(Math.random() * NEWS_TEMPLATES.length)];
    const hoursAgo = Math.floor(Math.random() * 48);
    news.push({
      id: `news_${i}`,
      symbol,
      title: template.title.replace('{company}', STOCKS[symbol].name),
      sentiment: template.sentiment,
      source: ['Reuters', 'Bloomberg', 'CNBC', 'MarketWatch', 'WSJ'][Math.floor(Math.random() * 5)],
      publishedAt: new Date(Date.now() - hoursAgo * 3600000).toISOString(),
      url: '#',
    });
  }
  return news.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
}

export { STOCKS, livePrices, tickPrices, generateHistoricalData, EXCHANGE_HOURS, getMarketStatus, generateNews };
