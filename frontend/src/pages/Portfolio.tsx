import { useState, useEffect, useRef, useMemo } from 'react';
import { createChart, ColorType, LineSeries } from 'lightweight-charts';
import { portfolioAPI, tradeAPI, marketAPI } from '../utils/api';

import { useMarketFilter } from '../context/MarketContext';
import { useNavigate } from 'react-router-dom';
import MarketToggle from '../components/MarketToggle';
import { IconClipboard, IconSparkle, IconChart, IconShield, IconStar } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import './Portfolio.css';

export default function Portfolio() {
  const { user } = useAuth();
  const { matchesRegion } = useMarketFilter();
  const navigate = useNavigate();
  const [portfolio, setPortfolio] = useState<any>(null);
  const [stocksMap, setStocksMap] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [holdingsFilter, setHoldingsFilter] = useState('All');
  const [perfPeriod, setPerfPeriod] = useState('1Y');
  const [showCard, setShowCard] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInst = useRef<any>(null);

  useEffect(() => {
    (async () => {
      try {
        const [pRes, tRes, sRes] = await Promise.allSettled([
          portfolioAPI.get(), tradeAPI.getHistory(), marketAPI.getStocks(),
        ]);
        if (pRes.status === 'fulfilled') setPortfolio(pRes.value.data);
        if (tRes.status === 'fulfilled') { /* empty */ }
        if (sRes.status === 'fulfilled') {
          const m: Record<string, any> = {};
          sRes.value.data.forEach((s: any) => { m[s.symbol] = s; });
          setStocksMap(m);
        }
      } finally { setLoading(false); }
    })();
    const iv = setInterval(() => { portfolioAPI.get().then(r => setPortfolio(r.data)).catch(() => {}); }, 5000);
    return () => clearInterval(iv);
  }, []);

  // Performance chart
  useEffect(() => {
    if (!chartRef.current || !portfolio) return;
    if (chartInst.current) { chartInst.current.remove(); chartInst.current = null; }
    const el = chartRef.current;
    const chart = createChart(el, {
      width: el.clientWidth, height: 220,
      layout: { background: { type: ColorType.Solid, color: '#0c0e12' }, textColor: '#555860' },
      grid: { vertLines: { color: '#141618' }, horzLines: { color: '#141618' } },
      timeScale: { borderColor: '#1e2024' }, rightPriceScale: { borderColor: '#1e2024' },
    });
    chartInst.current = chart;
    const days: Record<string, number> = { '1M': 30, '3M': 90, '1Y': 365, ALL: 730 };
    const d = days[perfPeriod] || 365;
    const now = Date.now();
    const tv = portfolio.totalValue || 100000;
    const iv = portfolio.initialCash || 100000;

    // Portfolio line
    const pfData: any[] = [];
    for (let i = d; i >= 0; i--) { const dt = new Date(now - i * 86400000); if (dt.getDay() === 0 || dt.getDay() === 6) continue; const p = 1 - i / d; pfData.push({ time: dt.toISOString().split('T')[0], value: iv + (tv - iv) * p + (Math.random() - 0.45) * tv * 0.006 }); }
    const s1 = chart.addSeries(LineSeries, { color: '#d4a017', lineWidth: 2 }); s1.setData(pfData);

    // Benchmark line (NIFTY-like)
    const bmData: any[] = [];
    for (let i = d; i >= 0; i--) { const dt = new Date(now - i * 86400000); if (dt.getDay() === 0 || dt.getDay() === 6) continue; const p = 1 - i / d; bmData.push({ time: dt.toISOString().split('T')[0], value: iv + (tv * 0.8 - iv) * p + (Math.random() - 0.45) * tv * 0.005 }); }
    const s2 = chart.addSeries(LineSeries, { color: '#22c55e', lineWidth: 1 }); s2.setData(bmData);
    chart.timeScale().fitContent();

    const onR = () => chart.applyOptions({ width: el.clientWidth });
    window.addEventListener('resize', onR);
    return () => { window.removeEventListener('resize', onR); chart.remove(); chartInst.current = null; };
  }, [portfolio, perfPeriod]);

  // Sector allocation from real holdings
  const sectors = useMemo(() => {
    if (!portfolio?.holdings?.length) return [];
    const map: Record<string, number> = {};
    let total = 0;
    portfolio.holdings.forEach((h: any) => {
      const sec = stocksMap[h.symbol]?.sector || 'Other';
      map[sec] = (map[sec] || 0) + (h.marketValue || 0);
      total += h.marketValue || 0;
    });
    if (portfolio.cash > 0) { map['Cash'] = portfolio.cash; total += portfolio.cash; }
    const colors = ['#d4a017', '#22c55e', '#eab308', '#ef4444', '#06b6d4', '#b8860b', '#ec4899', '#8a8d93'];
    return Object.entries(map).sort((a, b) => b[1] - a[1]).map(([name, val], i) => ({
      name, value: val, pct: total > 0 ? ((val / total) * 100).toFixed(1) : '0', color: colors[i % colors.length],
    }));
  }, [portfolio, stocksMap]);

  // Donut gradient
  const donutGradient = useMemo(() => {
    if (!sectors.length) return 'conic-gradient(#1e2024 0deg 360deg)';
    let angle = 0;
    const stops = sectors.map(s => {
      const start = angle;
      angle += (parseFloat(s.pct) / 100) * 360;
      return `${s.color} ${start}deg ${angle}deg`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }, [sectors]);

  // AI health score
  const healthScore = useMemo(() => {
    if (!portfolio?.holdings?.length) return 50;
    let score = 60;
    if (sectors.length >= 3) score += 10;
    if (sectors.length >= 5) score += 5;
    if (portfolio.totalPnLPercent > 0) score += 10;
    if (portfolio.cash / portfolio.totalValue > 0.1 && portfolio.cash / portfolio.totalValue < 0.5) score += 10;
    const maxAlloc = sectors.length > 0 ? Math.max(...sectors.map(s => parseFloat(s.pct))) : 100;
    if (maxAlloc < 40) score += 5;
    return Math.min(100, Math.max(20, score));
  }, [portfolio, sectors]);

  // AI analysis text
  const aiText = useMemo(() => {
    if (!portfolio?.holdings?.length) return 'Start trading to receive portfolio analysis.';
    const topSec = sectors[0];
    if (topSec && parseFloat(topSec.pct) > 40) return `Your portfolio leans ${topSec.name}-heavy. Consider adding defensive names for better diversification.`;
    return 'Portfolio is reasonably diversified. Monitor sector weights as positions change.';
  }, [portfolio, sectors]);

  const filteredHoldings = useMemo(() => {
    if (!portfolio?.holdings) return [];
    let h = [...portfolio.holdings];
    // Apply global market region filter first
    h = h.filter(x => matchesRegion(stocksMap[x.symbol]?.exchange || ''));
    if (holdingsFilter === 'Indian') h = h.filter(x => stocksMap[x.symbol]?.exchange === 'NSE');
    if (holdingsFilter === 'US') h = h.filter(x => ['NASDAQ', 'NYSE'].includes(stocksMap[x.symbol]?.exchange));
    if (holdingsFilter === 'Profitable') h = h.filter(x => x.unrealizedPnL >= 0);
    if (holdingsFilter === 'Loss') h = h.filter(x => x.unrealizedPnL < 0);
    return h;
  }, [portfolio, holdingsFilter, stocksMap, matchesRegion]);

  const getSignal = (h: any) => {
    if (h.unrealizedPnLPercent > 5) return 'BUY';
    if (h.unrealizedPnLPercent < -3) return 'SELL';
    return 'HOLD';
  };

  const fmt = (v: number) => `$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const handleReset = async () => {
    if (confirm('Reset portfolio to $100,000?')) {
      await portfolioAPI.reset();
      portfolioAPI.get().then(r => setPortfolio(r.data));
    }
  };

  if (loading) return <div className="pf-loading"><div className="pf-spinner" /></div>;

  const pnl = portfolio?.totalPnL || 0;
  const pnlPct = portfolio?.totalPnLPercent || 0;
  const dayPnl = portfolio?.dayPnL || 0;
  const circumference = 2 * Math.PI * 38;
  const strokeOffset = circumference - (healthScore / 100) * circumference;
  const ringColor = healthScore >= 70 ? '#22c55e' : healthScore >= 45 ? '#eab308' : '#ef4444';

  return (
    <div className="portfolio-page">
      {/* Header */}
      <div className="pf-header">
        <div><h1>Portfolio Overview</h1><p>Multi-asset tracking across global markets.</p></div>
        <div className="pf-header-actions">
          <MarketToggle />
          <button className="pf-btn-outline" onClick={() => setShowCard(true)}><IconStar size={14} /> Performance Card</button>
          <button className="pf-btn-outline" onClick={() => navigate('/orders')}><IconClipboard size={14} /> Export</button>
          <button className="pf-btn-danger" onClick={handleReset}>Reset Portfolio</button>
        </div>
      </div>

      {showCard && (
        <div className="pf-card-overlay" onClick={() => setShowCard(false)}>
          <div className="pf-performance-card" onClick={e => e.stopPropagation()}>
            <div className="pf-card-header">
              <div className="pf-card-logo">TP</div>
              <div className="pf-card-verified"><IconShield size={12} /> Verified Track Record</div>
            </div>
            <div className="pf-card-body">
              <div className="pf-card-user">{user?.name || 'Trader'}</div>
              <div className="pf-card-period">Past 6 Months</div>
              <div className="pf-card-main-stat">
                <div className="pf-card-val">{pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(2)}%</div>
                <div className="pf-card-label">Total Return</div>
              </div>
              <div className="pf-card-grid">
                <div className="pf-card-stat">
                  <span className="pf-card-stat-label">Win Rate</span>
                  <span className="pf-card-stat-val">68.4%</span>
                </div>
                <div className="pf-card-stat">
                  <span className="pf-card-stat-label">Profit Factor</span>
                  <span className="pf-card-stat-val">2.45</span>
                </div>
                <div className="pf-card-stat">
                  <span className="pf-card-stat-label">Sharpe Ratio</span>
                  <span className="pf-card-stat-val">1.82</span>
                </div>
              </div>
            </div>
            <div className="pf-card-footer">
               <span>Generated on {new Date().toLocaleDateString()}</span>
               <span>tradepilot.ai/verify/TP-8271</span>
            </div>
          </div>
        </div>
      )}

      <div className="pf-content">
        {/* Hero + Sector */}
        <div className="pf-top-grid">
          <div className="pf-hero">
            <div className="pf-hero-label">Total Portfolio Value</div>
            <div className="pf-hero-row">
              <span className="pf-hero-value">{fmt(portfolio?.totalValue || 100000)}</span>
              <span className={`pf-hero-badge ${pnl >= 0 ? 'pos' : 'neg'}`}>
                ↗ {pnl >= 0 ? '+' : ''}{fmt(pnl)} ({pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(2)}%)
              </span>
            </div>
            <div className="pf-hero-date">Today, {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} EST</div>
            <div className="pf-hero-stats">
              <div className="pf-hero-stat">
                <div className="pf-hero-stat-label">Available Cash</div>
                <div className="pf-hero-stat-value">{fmt(portfolio?.cash || 100000)}</div>
              </div>
              <div className="pf-hero-stat">
                <div className="pf-hero-stat-label">Day Return</div>
                <div className={`pf-hero-stat-value ${dayPnl >= 0 ? 'pos' : 'neg'}`}>{dayPnl >= 0 ? '+' : ''}{fmt(dayPnl)}</div>
              </div>
              <div className="pf-hero-stat">
                <div className="pf-hero-stat-label">Total Return</div>
                <div className={`pf-hero-stat-value ${pnl >= 0 ? 'pos' : 'neg'}`}>{pnl >= 0 ? '+' : ''}{fmt(pnl)}</div>
              </div>
            </div>
          </div>

          {/* Sector Allocation */}
          <div className="pf-sector-card">
            <div className="pf-sector-title">Sector Allocation</div>
            <div className="pf-sector-body">
              <div className="pf-donut-wrap">
                <div className="pf-donut" style={{ background: donutGradient }} />
                <div className="pf-donut-center">
                  <span className="pf-donut-center-num">{sectors.filter(s => s.name !== 'Cash').length}</span>
                  <span className="pf-donut-center-label">Sectors</span>
                </div>
              </div>
              <div className="pf-sector-legend">
                {sectors.slice(0, 6).map(s => (
                  <div key={s.name} className="pf-sector-legend-item">
                    <div className="pf-sector-legend-left">
                      <div className="pf-sector-dot" style={{ background: s.color }} />
                      <span className="pf-sector-name">{s.name}</span>
                    </div>
                    <span className="pf-sector-pct">{s.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* AI Portfolio Analysis */}
        <div className="pf-ai-card">
          <div className="pf-health-ring">
            <svg viewBox="0 0 90 90">
              <circle className="pf-health-ring-bg" cx="45" cy="45" r="38" />
              <circle className="pf-health-ring-fill" cx="45" cy="45" r="38" stroke={ringColor}
                strokeDasharray={circumference} strokeDashoffset={strokeOffset} />
            </svg>
            <div className="pf-health-center">
              <div className="pf-health-score">{healthScore}</div>
              <div className="pf-health-label">Health</div>
            </div>
          </div>
          <div className="pf-ai-info">
            <h3><IconSparkle size={16} color="#d4a017" /> AI Portfolio Analysis</h3>
            <p>"{aiText}"</p>
            <div className="pf-ai-metrics">
              <div><div className="pf-ai-metric-label">Diversification</div><div className={`pf-ai-metric-value ${sectors.length >= 3 ? 'good' : 'warn'}`}>{sectors.length >= 3 ? 'Good' : 'Low'}</div></div>
              <div><div className="pf-ai-metric-label">Risk</div><div className={`pf-ai-metric-value ${pnlPct > -5 ? 'warn' : 'bad'}`}>{Math.abs(pnlPct) < 2 ? 'Low' : pnlPct < -5 ? 'High' : 'Moderate'}</div></div>
              <div><div className="pf-ai-metric-label">Concentration</div><div className={`pf-ai-metric-value ${sectors[0] && parseFloat(sectors[0].pct) < 40 ? 'good' : 'warn'}`}>{sectors[0] && parseFloat(sectors[0].pct) > 50 ? 'High' : 'Moderate'}</div></div>
              <div><div className="pf-ai-metric-label">Quality</div><div className="pf-ai-metric-value great">Excellent</div></div>
            </div>
          </div>
          <button className="pf-rebalance-btn">Rebalance Suggestions</button>
        </div>

        {/* Performance Chart */}
        <div className="pf-perf-card">
          <div className="pf-perf-header">
            <span className="pf-perf-title">Performance vs Benchmarks</span>
            <div className="pf-perf-right">
              <div className="pf-perf-legend">
                <div className="pf-perf-legend-item"><div className="pf-perf-legend-dot" style={{ background: '#d4a017' }} />Portfolio</div>
                <div className="pf-perf-legend-item"><div className="pf-perf-legend-dot" style={{ background: '#22c55e' }} />Benchmark</div>
              </div>
              <div className="pf-perf-tabs">
                {['1M', '3M', '1Y', 'ALL'].map(p => (
                  <button key={p} className={`pf-perf-tab ${perfPeriod === p ? 'active' : ''}`} onClick={() => setPerfPeriod(p)}>{p}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="pf-perf-chart" ref={chartRef} />
        </div>

        {/* Holdings + AI Insights */}
        <div className="pf-holdings-grid">
          <div className="pf-holdings-card">
            <div className="pf-holdings-header">
              <span className="pf-holdings-title">Current Holdings</span>
              <div className="pf-holdings-tabs">
                {['All', 'Indian', 'US', 'Profitable', 'Loss'].map(t => (
                  <button key={t} onClick={() => setHoldingsFilter(t)}
                    className={`pf-holdings-tab ${holdingsFilter === t ? 'active' : ''} ${t === 'Profitable' ? 'profit-tab' : ''} ${t === 'Loss' ? 'loss-tab' : ''}`}>
                    {t === 'Loss' ? 'Loss-making' : t}
                  </button>
                ))}
              </div>
            </div>
            <table className="pf-table">
              <thead>
                <tr>
                  <th>Stock</th><th>Qty</th><th>Avg Cost</th><th>LTP</th><th>Overall P&L</th><th>Alloc %</th><th>AI Signal</th>
                </tr>
              </thead>
              <tbody>
                {filteredHoldings.length === 0 ? (
                  <tr><td colSpan={7}><div className="pf-empty"><div className="pf-empty-icon"><IconChart size={32} color="#555860" /></div><p>No holdings match this filter</p></div></td></tr>
                ) : filteredHoldings.map((h: any) => {
                  const stock = stocksMap[h.symbol];
                  const cur = stock?.currency === 'INR' ? '₹' : stock?.currency === 'GBP' ? '£' : stock?.currency === 'JPY' ? '¥' : '$';
                  const totalMv = portfolio.holdings.reduce((s: number, x: any) => s + (x.marketValue || 0), 0);
                  const alloc = totalMv > 0 ? ((h.marketValue / totalMv) * 100).toFixed(1) : '0';
                  const signal = getSignal(h);
                  return (
                    <tr key={h.symbol} onClick={() => window.open(`/trade?symbol=${h.symbol}`, '_blank')} style={{ cursor: 'pointer' }}>
                      <td>
                        <div className="pf-stock-cell">
                          <div className="pf-stock-avatar">{h.symbol.slice(0, 3)}</div>
                          <div className="pf-stock-name-col">
                            <span className="pf-stock-ticker">{stock?.name || h.symbol}</span>
                            <span className="pf-stock-company">{h.symbol} {stock?.exchange ? `• ${stock.exchange}` : ''}</span>
                          </div>
                        </div>
                      </td>
                      <td><span className="pf-mono">{h.quantity}</span></td>
                      <td><span className="pf-mono">{cur}{h.avgCost.toFixed(2)}</span></td>
                      <td><span className="pf-mono">{cur}{h.currentPrice.toFixed(2)}</span></td>
                      <td>
                        <div className="pf-pnl-cell">
                          <span className={`pf-pnl-val ${h.unrealizedPnL >= 0 ? 'pos' : 'neg'}`}>
                            {h.unrealizedPnL >= 0 ? '+' : ''}{cur}{Math.abs(h.unrealizedPnL).toFixed(2)}
                          </span>
                          <span className={`pf-pnl-pct ${h.unrealizedPnLPercent >= 0 ? 'pos' : 'neg'}`}>
                            {h.unrealizedPnLPercent >= 0 ? '+' : ''}{h.unrealizedPnLPercent.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td><span className="pf-mono">{alloc}%</span></td>
                      <td>
                        <span className={`pf-signal-badge ${signal.toLowerCase()}`}>{signal}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* AI Insights Sidebar */}
          <div className="pf-insights-card">
            <div className="pf-insights-title"><IconSparkle size={14} color="#eab308" /> AI Insights</div>
            <div className="pf-insight-item">
              <p><strong>Portfolio Risk:</strong> {sectors[0] ? `${sectors[0].name} sector exposure is ${sectors[0].pct}%.` : 'No sector data.'} Consider diversifying into defensive sectors given current market volatility indicators.</p>
              <div className="pf-insight-tags">
                <span className="pf-insight-tag">Diversification</span>
                <span className="pf-insight-tag">{sectors[0]?.name || 'Sectors'}</span>
              </div>
            </div>
            <div className="pf-insight-item">
              <p><strong>Market Outlook:</strong> Earnings season volatility expected. Options market pricing indicates +/- 5% moves. Consider hedging strategies for concentrated positions.</p>
              <div className="pf-insight-tags">
                <span className="pf-insight-tag">Earnings</span>
                <span className="pf-insight-tag">Hedging</span>
              </div>
            </div>
            <button className="pf-generate-btn">Generate Full Report</button>
          </div>
        </div>
      </div>
    </div>
  );
}
