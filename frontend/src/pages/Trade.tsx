import { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import { useMarketFilter } from '../context/MarketContext';
import { marketAPI, tradeAPI, portfolioAPI } from '../utils/api';
import MarketToggle from '../components/MarketToggle';
import TradingViewChart from '../components/TradingViewChart';
import AICoachModal from '../components/AICoachModal';
import { IconSearch, IconCheck, IconX, IconTrendUp, IconTrendDown } from '../components/Icons';
import './Trade.css';

interface StockInfo {
  symbol: string; name: string; exchange: string;
  currency: string; sector: string; pe: number;
  marketCap: number; marketStatus?: string;
}

export default function Trade() {
  const [searchParams] = useSearchParams();
  const { allPrices } = useSocket();
  const { matchesRegion } = useMarketFilter();

  const [symbol, setSymbol] = useState(searchParams.get('symbol') || 'AAPL');

  // Sync symbol from URL params (handles new tab opens)
  useEffect(() => {
    const urlSymbol = searchParams.get('symbol');
    if (urlSymbol && urlSymbol !== symbol) {
      setSymbol(urlSymbol);
    }
  }, [searchParams]);
  const [quote, setQuote] = useState<StockInfo | null>(null);
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState('MARKET');
  const [quantity, setQuantity] = useState(10);
  const [limitPrice, setLimitPrice] = useState('');
  const [stocks, setStocks] = useState<any[]>([]);
  const [cash, setCash] = useState(100000);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: string; msg: string } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCoach, setShowCoach] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Fetch stocks + cash
  useEffect(() => {
    marketAPI.getStocks().then(r => setStocks(r.data)).catch(() => {});
    portfolioAPI.get().then(r => setCash(r.data.cash)).catch(() => {});
  }, []);

  // Fetch quote
  useEffect(() => {
    marketAPI.getQuote(symbol).then(r => {
      setQuote(r.data);
      if (orderType !== 'MARKET') setLimitPrice(r.data.price?.toFixed(2) || '');
    }).catch(() => {});
  }, [symbol]);



  // Live price
  const live = allPrices[symbol];
  const currentPrice = live?.price || 0;
  const changePercent = live?.changePercent || 0;
  const change = live?.change || 0;

  // Search results
  const searchResults = useMemo(() => {
    if (!searchQuery) return stocks.filter(s => matchesRegion(s.exchange)).slice(0, 8);
    const q = searchQuery.toLowerCase();
    return stocks
      .filter(s => matchesRegion(s.exchange))
      .filter(s => s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q))
      .slice(0, 10);
  }, [stocks, searchQuery, matchesRegion]);

  // Order book from live data
  const orderBook = useMemo(() => {
    if (!live) return { asks: [], bids: [] };
    const step = live.price * 0.001;
    const asks = [3, 2, 1].map(i => ({
      price: live.ask + i * step,
      qty: +((live.volume / 1e6) * (0.3 + i * 0.15)).toFixed(3),
      pct: 20 + i * 15,
    }));
    const bids = [1, 2, 3].map(i => ({
      price: live.bid - i * step,
      qty: +((live.volume / 1e6) * (0.3 + i * 0.15)).toFixed(3),
      pct: 20 + i * 18,
    }));
    return { asks, bids };
  }, [live?.price]);

  const estTotal = currentPrice * quantity;
  const isIndian = quote?.currency === 'INR' || symbol === 'RELIANCE';
  const stt = estTotal * 0.001;
  const brokerage = isIndian ? 20 : 0;
  const exchangeCharge = estTotal * 0.0000345;
  const gst = (brokerage + exchangeCharge) * 0.18;
  const estCharges = stt + brokerage + exchangeCharge + gst;
  const maxQty = Math.floor(cash / (currentPrice || 1));
  const currency = quote?.currency === 'INR' ? '₹' : '$';

  const [voiceActive, setVoiceActive] = useState(false);

  const handleVoiceTrade = () => {
    setVoiceActive(true);
    setTimeout(() => {
      setSide('BUY');
      setQuantity(10);
      setSymbol('RELIANCE');
      setVoiceActive(false);
      setToast({ type: 'success', msg: 'Voice Command: "Buy 10 Reliance at Market"' });
    }, 2000);
  };

  const handlePlaceOrderClick = () => {
    setShowCoach(true);
  };

  const placeOrder = async () => {
    setLoading(true);
    try {
      const data: any = { symbol, side, type: orderType, quantity };
      if (orderType === 'LIMIT') data.price = parseFloat(limitPrice);
      if (orderType === 'STOP') data.stopPrice = parseFloat(limitPrice);
      const res = await tradeAPI.placeOrder(data);
      if (res.data.success) {
        const fillPrice = res.data.order.avgFillPrice || limitPrice;
        setToast({ type: 'success', msg: `${side} ${quantity} ${symbol} @ ${currency}${Number(fillPrice).toFixed(2)}` });
        portfolioAPI.get().then(r => setCash(r.data.cash)).catch(() => {});
      }
    } catch (err: any) {
      setToast({ type: 'error', msg: err.response?.data?.error || 'Order failed' });
    } finally {
      setLoading(false);
      setShowCoach(false);
      setTimeout(() => setToast(null), 4000);
    }
  };

  // Open search on Cmd+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setSearchOpen(true); }
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) searchInputRef.current.focus();
  }, [searchOpen]);

  return (
    <div className="trade-page">
      {/* Toast */}
      {toast && (
        <div className={`trade-toast ${toast.type}`}>
          {toast.type === 'success' ? <IconCheck size={16} color="#22c55e" /> : <IconX size={16} color="#ef4444" />} {toast.msg}
        </div>
      )}

      {/* ===== TOP BAR ===== */}
      <div className="trade-topbar">
        <div className="trade-topbar-left">
          {/* Symbol Picker */}
          <button className="trade-symbol-picker" onClick={() => setSearchOpen(!searchOpen)}>
            <span className="trade-sym-name">{symbol}</span>
            <span className="trade-sym-exchange">{quote?.exchange || ''}</span>
            <IconSearch size={14} color="#555860" />
          </button>
          {/* Price */}
          <div className="trade-topbar-price">
            <span className="trade-ltp">{currency}{currentPrice.toFixed(2)}</span>
            <span className={`trade-chg ${changePercent >= 0 ? 'pos' : 'neg'}`}>
              {changePercent >= 0 ? <IconTrendUp size={12} /> : <IconTrendDown size={12} />}
              {change >= 0 ? '+' : ''}{currency}{Math.abs(change).toFixed(2)} ({changePercent >= 0 ? '+' : ''}{changePercent.toFixed(2)}%)
            </span>
          </div>
          {/* Quick stats */}
          <div className="trade-topbar-stats">
            <div className="trade-qstat"><span className="trade-qstat-label">H</span> {currency}{(live?.dayHigh || 0).toFixed(2)}</div>
            <div className="trade-qstat"><span className="trade-qstat-label">L</span> {currency}{(live?.dayLow || 0).toFixed(2)}</div>
            <div className="trade-qstat"><span className="trade-qstat-label">Vol</span> {((live?.volume || 0) / 1e6).toFixed(1)}M</div>
          </div>
        </div>
        <div className="trade-topbar-right">
          <MarketToggle />
        </div>
      </div>

      {/* ===== MAIN LAYOUT: Chart + Order Panel ===== */}
      <div className="trade-body">
        {/* LEFT: Chart */}
        <div className="trade-chart-col">
          <TradingViewChart key={`${symbol}-${quote?.exchange || ''}`} symbol={symbol} exchange={quote?.exchange} />
        </div>

        {/* RIGHT: Order + Book */}
        <div className="trade-order-col">
          {/* Buy/Sell Toggle & Voice */}
          <div className="trade-side-toggle" style={{ display: 'flex', gap: '8px' }}>
            <div style={{ display: 'flex', flex: 1, background: '#161b2e', borderRadius: '8px', padding: '4px' }}>
              <button className={`trade-side-btn buy ${side === 'BUY' ? 'active' : ''}`} onClick={() => setSide('BUY')}>Buy</button>
              <button className={`trade-side-btn sell ${side === 'SELL' ? 'active' : ''}`} onClick={() => setSide('SELL')}>Sell</button>
            </div>
            <button className={`trade-voice-btn ${voiceActive ? 'active' : ''}`} onClick={handleVoiceTrade} title="Voice Trade">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"></path>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                <line x1="12" y1="19" x2="12" y2="23"></line>
                <line x1="8" y1="23" x2="16" y2="23"></line>
              </svg>
            </button>
          </div>

          {/* Order Type */}
          <div className="trade-field">
            <div className="trade-field-label">Order Type</div>
            <div className="trade-type-tabs">
              {['MARKET', 'LIMIT', 'STOP'].map(t => (
                <button key={t} className={`trade-type-tab ${orderType === t ? 'active' : ''}`} onClick={() => { setOrderType(t); if (t !== 'MARKET') setLimitPrice(currentPrice.toFixed(2)); }}>
                  {t.charAt(0) + t.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity */}
          <div className="trade-field">
            <div className="trade-field-row">
              <span className="trade-field-label">Quantity</span>
              <button className="trade-max-link" onClick={() => setQuantity(maxQty)}>Max: {maxQty.toLocaleString()}</button>
            </div>
            <div className="trade-qty-wrap">
              <button className="trade-qty-btn" onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button>
              <input className="trade-qty-input" type="number" value={quantity} onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))} min={1} />
              <button className="trade-qty-btn" onClick={() => setQuantity(quantity + 1)}>+</button>
            </div>
            
            {/* Risk Calculator */}
            <div className="trade-risk-calc">
               <div className="risk-calc-title">Risk-based Sizing</div>
               <div className="risk-calc-row">
                  <span>Risk Per Trade</span>
                  <div className="risk-pct-tags">
                    {[1, 2, 5].map(p => (
                      <button key={p} className="risk-pct-tag" onClick={() => {
                        const riskAmount = cash * (p / 100);
                        const stopPrice = parseFloat(limitPrice || currentPrice.toString()) * 0.95; // default 5% SL
                        const riskPerShare = Math.abs(currentPrice - stopPrice);
                        const qty = Math.floor(riskAmount / (riskPerShare || 1));
                        setQuantity(Math.min(qty, maxQty));
                      }}>{p}%</button>
                    ))}
                  </div>
               </div>
            </div>
          </div>

          {/* Price */}
          {orderType !== 'MARKET' && (
            <div className="trade-field">
              <div className="trade-field-label">{orderType === 'STOP' ? 'Stop Price' : 'Limit Price'}</div>
              <input className="trade-price-input" type="number" step="0.01" value={limitPrice} onChange={e => setLimitPrice(e.target.value)} placeholder="0.00" />
            </div>
          )}

          {/* Summary */}
          <div className="trade-summary">
            <div className="trade-sum-row">
              <span>Estimated Value</span>
              <span className="trade-sum-val">{currency}{estTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div className="trade-sum-row" style={{ fontSize: '11px', color: '#555860' }}>
              <span>Est. Charges (STT, Brokerage, GST)</span>
              <span className="trade-sum-val">{currency}{estCharges.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div className="trade-sum-row">
              <span>Total Cost</span>
              <span className="trade-sum-val" style={{ color: '#d4a017' }}>{currency}{(side === 'BUY' ? estTotal + estCharges : estTotal - estCharges).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div className="trade-sum-row" style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #1e2024' }}>
              <span>Available Cash</span>
              <span className="trade-sum-val">{currency}{cash.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          {/* Place Order */}
          <button className={`trade-place-btn ${side === 'BUY' ? 'buy-btn' : 'sell-btn'}`} onClick={handlePlaceOrderClick} disabled={loading || quantity < 1}>
            {loading ? 'Placing...' : `${side} ${quantity} ${symbol}`}
          </button>

          {/* Order Book */}
          <div className="trade-orderbook">
            <div className="trade-ob-title">Order Book</div>
            {orderBook.asks.map((a, i) => (
              <div key={`ask-${i}`} className="trade-ob-row">
                <span className="trade-ob-price ask">{a.price.toFixed(2)}</span>
                <span className="trade-ob-qty">{a.qty.toFixed(3)}</span>
                <div className="trade-ob-bar ask-bar" style={{ width: `${a.pct}%` }} />
              </div>
            ))}
            <div className="trade-ob-spread">
              <span className="trade-ob-mid">{currency}{currentPrice.toFixed(2)}</span>
              <span className={`trade-ob-dir ${changePercent >= 0 ? 'up' : 'down'}`}>
                {changePercent >= 0 ? '▲' : '▼'}
              </span>
            </div>
            {orderBook.bids.map((b, i) => (
              <div key={`bid-${i}`} className="trade-ob-row">
                <span className="trade-ob-price bid">{b.price.toFixed(2)}</span>
                <span className="trade-ob-qty">{b.qty.toFixed(3)}</span>
                <div className="trade-ob-bar bid-bar" style={{ width: `${b.pct}%` }} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ===== SEARCH OVERLAY ===== */}
      {searchOpen && (
        <div className="trade-search-overlay" onClick={() => setSearchOpen(false)}>
          <div className="trade-search-modal" onClick={e => e.stopPropagation()}>
            <div className="trade-search-input-wrap">
              <IconSearch size={18} color="#555860" />
              <input
                ref={searchInputRef}
                className="trade-search-input"
                placeholder="Search stocks, crypto..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              <kbd className="trade-search-kbd">ESC</kbd>
            </div>
            <div className="trade-search-results">
              {searchResults.map(s => {
                const p = allPrices[s.symbol];
                return (
                  <button key={s.symbol} className="trade-search-item" onClick={() => { setSymbol(s.symbol); setSearchOpen(false); setSearchQuery(''); }}>
                    <div className="trade-search-left">
                      <span className="trade-search-sym">{s.symbol}</span>
                      <span className="trade-search-name">{s.name}</span>
                    </div>
                    <div className="trade-search-right">
                      <span className="trade-search-price">{p ? `${s.currency === 'INR' ? '₹' : '$'}${p.price.toFixed(2)}` : '—'}</span>
                      {p && <span className={`trade-search-chg ${p.changePercent >= 0 ? 'pos' : 'neg'}`}>{p.changePercent >= 0 ? '+' : ''}{p.changePercent.toFixed(2)}%</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* AI Coach Modal */}
      <AICoachModal 
        isOpen={showCoach}
        onCancel={() => setShowCoach(false)}
        onConfirm={placeOrder}
        tradeData={{
          symbol,
          side,
          quantity,
          price: currentPrice,
          total: estTotal,
          cash: cash
        }}
      />
    </div>
  );
}
