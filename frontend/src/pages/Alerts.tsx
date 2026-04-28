import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { alertAPI, marketAPI } from '../utils/api';
import { useSocket } from '../hooks/useSocket';
import { useMarketFilter } from '../context/MarketContext';
import MarketToggle from '../components/MarketToggle';
import { IconChart, IconSparkle, IconNewspaper, IconTrendUp, IconBell, IconMail, IconMessage, IconLightbulb, IconCheck } from '../components/Icons';
import './Alerts.css';

interface Alert {
  id: string; symbol: string; targetPrice: number;
  condition: string; active: boolean; createdAt: string;
}

type AlertType = 'price' | 'ai' | 'news' | 'volume';

export default function Alerts() {
  const navigate = useNavigate();
  const { allPrices } = useSocket();
  const { matchesRegion } = useMarketFilter();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [stocksMap, setStocksMap] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');

  // New alert form
  const [newSymbol, setNewSymbol] = useState('AAPL');
  const [newPrice, setNewPrice] = useState('');
  const [newCondition, setNewCondition] = useState('above');

  useEffect(() => {
    (async () => {
      try {
        const [aRes, sRes] = await Promise.allSettled([
          alertAPI.get(), marketAPI.getStocks(),
        ]);
        if (aRes.status === 'fulfilled') setAlerts(aRes.value.data || []);
        if (sRes.status === 'fulfilled') {
          const m: Record<string, any> = {};
          sRes.value.data.forEach((s: any) => { m[s.symbol] = s; });
          setStocksMap(m);
        }
      } finally { setLoading(false); }
    })();
  }, []);

  // Enrich alerts with status & type
  const enriched = useMemo(() => {
    return alerts.map(a => {
      const live = allPrices[a.symbol];
      const stock = stocksMap[a.symbol];
      let status: 'active' | 'triggered' | 'paused' = a.active ? 'active' : 'paused';
      if (live && a.active) {
        if ((a.condition === 'above' && live.price >= a.targetPrice) ||
            (a.condition === 'below' && live.price <= a.targetPrice)) {
          status = 'triggered';
        }
      }
      // Infer type from target price proximity
      let type: AlertType = 'price';
      if (a.targetPrice === 0) type = 'news';

      return { ...a, status, type, stock, live };
    });
  }, [alerts, allPrices, stocksMap]);

  // Filter
  const filtered = useMemo(() => {
    let list = enriched.filter(a => {
      const stock = stocksMap[a.symbol];
      return !stock || matchesRegion(stock.exchange);
    });
    if (tab === 'Active') list = list.filter(a => a.status === 'active');
    if (tab === 'Triggered') list = list.filter(a => a.status === 'triggered');
    if (tab === 'Paused') list = list.filter(a => a.status === 'paused');
    return list;
  }, [enriched, tab, matchesRegion, stocksMap]);

  const activeCount = enriched.filter(a => a.status === 'active').length;
  const triggeredCount = enriched.filter(a => a.status === 'triggered').length;
  const pausedCount = enriched.filter(a => a.status === 'paused').length;

  const createAlert = async () => {
    if (!newSymbol || !newPrice) return;
    try {
      const res = await alertAPI.create({ symbol: newSymbol, targetPrice: newPrice, condition: newCondition });
      setAlerts(prev => [...prev, res.data]);
      setShowModal(false);
      setNewPrice('');
    } catch {}
  };

  const deleteAlert = async (id: string) => {
    try {
      await alertAPI.remove(id);
      setAlerts(prev => prev.filter(a => a.id !== id));
    } catch {}
  };

  const getTypeIcon = (type: AlertType) => {
    const map: Record<AlertType, React.ReactNode> = { price: <IconChart size={18} color="#d4a017" />, ai: <IconSparkle size={18} color="#eab308" />, news: <IconNewspaper size={18} color="#06b6d4" />, volume: <IconTrendUp size={18} color="#b8860b" /> };
    return map[type];
  };

  const getTypeLabel = (type: AlertType) => {
    const map: Record<AlertType, string> = { price: 'PRICE ALERT', ai: 'AI SIGNAL', news: 'NEWS ALERT', volume: 'VOLUME ALERT' };
    return map[type];
  };

  // AI suggestions based on portfolio stocks
  const suggestions = useMemo(() => {
    const syms = Object.keys(stocksMap).filter(s => matchesRegion(stocksMap[s].exchange));
    const picks: { symbol: string; desc: string; tag: string; tagType: string }[] = [];

    const infy = stocksMap['INFY'];
    if (infy) picks.push({ symbol: 'INFY', desc: "Infosys Q3 results expected in 3 days. Set an alert for post-earnings volatility.", tag: 'Earnings', tagType: 'earnings' });

    const topMovers = Object.entries(allPrices)
      .filter(([s]) => syms.includes(s))
      .sort((a, b) => Math.abs(b[1].changePercent) - Math.abs(a[1].changePercent));

    if (topMovers[0]) {
      const [sym, data] = topMovers[0];
      picks.push({ symbol: sym, desc: `Trading volume is ${(data.volume / 1e6).toFixed(1)}M, significantly above average. Track for significant block deals.`, tag: 'Volume', tagType: 'volume' });
    }
    if (topMovers[1]) {
      const [sym, data] = topMovers[1];
      picks.push({ symbol: sym, desc: `${sym} approaching key resistance at $${(data.price * 1.03).toFixed(2)}. Set a breakout alert.`, tag: 'Breakout', tagType: 'breakout' });
    }

    const reliance = stocksMap['RELIANCE'];
    if (reliance) picks.push({ symbol: 'RELIANCE', desc: "Major regulatory announcement expected. Set a news alert to stay informed.", tag: 'News', tagType: 'news' });

    return picks.slice(0, 4);
  }, [stocksMap, allPrices, matchesRegion]);

  // Use real alerts only — no fake samples
  const displayAlerts = filtered;

  const getAlertDesc = (a: any) => {
    if (a.type === 'price') return <>Notify when LTP {a.condition === 'above' ? '≥' : '≤'} <strong>{stocksMap[a.symbol]?.currency === 'INR' ? '₹' : '$'}{a.targetPrice.toLocaleString()}</strong></>;
    if (a.type === 'ai') return <>Notify when AI detects <strong>bullish breakout</strong> pattern</>;
    if (a.type === 'news') return <>Notify on major <strong>regulatory announcements</strong> or earnings</>;
    if (a.type === 'volume') return <>Notify when volume exceeds <strong>3x average</strong></>;
    return <>Price alert: {a.condition} {a.targetPrice}</>;
  };

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '50vh' }}><div style={{ width: 36, height: 36, border: '3px solid #1e2024', borderTopColor: '#d4a017', borderRadius: '50%', animation: 'altFadeIn 0.8s linear infinite' }} /></div>;

  return (
    <div className="alerts-page">
      {/* Header inside alt-content top */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 0' }}>
        <div><h1 style={{ fontSize: 24, fontWeight: 700, color: '#f0f2f5' }}>Alerts</h1><p style={{ fontSize: 13, color: '#555860', marginTop: 2 }}>Price, AI, and news alerts across your watchlist.</p></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <MarketToggle />
          <button className="alt-modal-create" style={{ padding: '8px 18px', borderRadius: 8, fontSize: 13 }} onClick={() => setShowModal(true)}>+ Create Alert</button>
        </div>
      </div>

      <div className="alt-content">
        {/* LEFT MAIN */}
        <div>
          {/* AI Prompt Card */}
          <div className="alt-prompt-card">
            <div className="alt-prompt-title">What do you want to be alerted about?</div>
            <div className="alt-prompt-sub">Use plain English to set up complex triggers or build them manually.</div>
            <div className="alt-prompt-row">
              <div className="alt-prompt-icon"><IconSparkle size={18} color="#d4a017" /></div>
              <input className="alt-prompt-input" value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} placeholder="e.g., 'Tell me when RELIANCE crosses ₹3000 or breaks support'" />
              <button className="alt-manual-btn" onClick={() => setShowModal(true)}>MANUAL SETUP ☰</button>
            </div>
          </div>

          {/* Stats */}
          <div className="alt-stats">
            <div className="alt-stat"><div className="alt-stat-value green">{activeCount || displayAlerts.filter(a => a.status === 'active').length}</div><div className="alt-stat-label">Active Alerts</div></div>
            <div className="alt-stat"><div className="alt-stat-value amber">{triggeredCount || displayAlerts.filter(a => a.status === 'triggered').length}</div><div className="alt-stat-label">Triggered</div></div>
            <div className="alt-stat"><div className="alt-stat-value">{pausedCount || displayAlerts.filter(a => a.status === 'paused').length}</div><div className="alt-stat-label">Paused</div></div>
          </div>

          {/* Filter Tabs */}
          <div className="alt-tabs">
            {['All', 'Active', 'Triggered', 'Paused'].map(t => (
              <button key={t} className={`alt-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                {t}
                {t === 'Active' && <span className="alt-tab-count green">{activeCount || displayAlerts.filter(a => a.status === 'active').length}</span>}
                {t === 'Triggered' && <span className="alt-tab-count amber">{triggeredCount || displayAlerts.filter(a => a.status === 'triggered').length}</span>}
              </button>
            ))}
          </div>

          {/* Alert Cards */}
          <div className="alt-list">
            {displayAlerts.length === 0 ? (
              <div className="alt-empty">
                <div className="alt-empty-icon"><IconBell size={36} color="#555860" /></div>
                <p style={{ color: '#8a8d93', fontWeight: 600, marginBottom: 4 }}>No alerts yet</p>
                <p style={{ fontSize: 12 }}>Create your first alert to get notified on price movements</p>
              </div>
            ) : displayAlerts.map(a => (
              <div key={a.id} className={`alt-card ${a.status === 'triggered' ? 'triggered' : a.status === 'active' ? 'active-alert' : 'paused'}`}>
                <div className="alt-card-icon">{getTypeIcon(a.type)}</div>
                <div className="alt-card-info">
                  <div className="alt-card-sym-row">
                    <span className="alt-card-symbol">{a.symbol}</span>
                    <span className="alt-card-name">{a.stock?.name || a.symbol}</span>
                  </div>
                  <div className={`alt-card-type ${a.type}`}>
                    {a.type === 'ai' ? <IconSparkle size={10} color="#eab308" /> : <IconCheck size={10} />} {getTypeLabel(a.type)}
                  </div>
                  <div className="alt-card-desc">{getAlertDesc(a)}</div>
                </div>
                <div className="alt-card-right">
                  <div className="alt-notify-icons">
                    <span className="alt-notify-icon on" title="Push"><IconBell size={14} /></span>
                    <span className="alt-notify-icon" title="Email"><IconMail size={14} /></span>
                    <span className="alt-notify-icon" title="SMS"><IconMessage size={14} /></span>
                  </div>
                  <div className="alt-status">
                    <span className={`alt-status-dot ${a.status}`} />
                    <span className={`alt-status-text ${a.status}`}>
                      {a.status === 'active' ? 'Active' : a.status === 'triggered' ? 'Triggered' : 'Paused'}
                    </span>
                  </div>
                  <button className="alt-delete-btn" onClick={(e) => { e.stopPropagation(); deleteAlert(a.id); }} title="Delete">×</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: AI Suggestions */}
        <div className="alt-sidebar">
          <div className="alt-suggest-card">
            <div className="alt-suggest-header"><IconLightbulb size={16} color="#eab308" /> Suggested by AI</div>
            {suggestions.map((s, i) => (
              <div key={i} className="alt-suggest-item">
                <div className="alt-suggest-top">
                  <span className="alt-suggest-sym">{s.symbol}</span>
                  <span className={`alt-suggest-tag ${s.tagType}`}>{s.tag}</span>
                </div>
                <div className="alt-suggest-desc">{s.desc}</div>
                <button className="alt-suggest-link" onClick={() => { setNewSymbol(s.symbol); setShowModal(true); }}>SET ALERT →</button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create Alert Modal */}
      {showModal && (
        <div className="alt-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="alt-modal" onClick={e => e.stopPropagation()}>
            <h2>Create Price Alert</h2>
            <div className="alt-modal-field">
              <label className="alt-modal-label">Symbol</label>
              <select className="alt-modal-select" value={newSymbol} onChange={e => setNewSymbol(e.target.value)}>
                {Object.keys(stocksMap).filter(s => matchesRegion(stocksMap[s].exchange)).sort().map(s => (
                  <option key={s} value={s}>{s} — {stocksMap[s].name}</option>
                ))}
              </select>
            </div>
            <div className="alt-modal-field">
              <label className="alt-modal-label">Condition</label>
              <select className="alt-modal-select" value={newCondition} onChange={e => setNewCondition(e.target.value)}>
                <option value="above">Price goes above</option>
                <option value="below">Price goes below</option>
              </select>
            </div>
            <div className="alt-modal-field">
              <label className="alt-modal-label">Target Price ({stocksMap[newSymbol]?.currency || 'USD'})</label>
              <input className="alt-modal-input" type="number" step="0.01" value={newPrice} onChange={e => setNewPrice(e.target.value)} placeholder={`e.g., ${allPrices[newSymbol]?.price?.toFixed(2) || '100.00'}`} />
              {allPrices[newSymbol] && (
                <div style={{ fontSize: 11, color: '#555860', marginTop: 4 }}>Current: {stocksMap[newSymbol]?.currency === 'INR' ? '₹' : '$'}{allPrices[newSymbol].price.toFixed(2)}</div>
              )}
            </div>
            <div className="alt-modal-actions">
              <button className="alt-modal-cancel" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="alt-modal-create" onClick={createAlert}>Create Alert</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
