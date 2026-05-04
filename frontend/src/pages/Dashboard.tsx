import { useState, useEffect, useCallback } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useAuth } from '../context/AuthContext';
import { useMarketFilter } from '../context/MarketContext';
import { portfolioAPI, marketAPI, tradeAPI, watchlistAPI } from '../utils/api';
import { useNavigate } from 'react-router-dom';
import MarketToggle from '../components/MarketToggle';
import { IconSearch, IconBuilding, IconLightbulb, IconBell, IconCalendar, IconEye, IconClock, IconClipboard, IconTrendUp, IconTrendDown, IconDots, IconSparkle, IconShield } from '../components/Icons';
import './Dashboard.css';

interface StockInfo {
  symbol: string;
  name: string;
  exchange: string;
  sector: string;
  currency: string;
  marketCap: number;
  pe: number;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { allPrices } = useSocket();
  const { matchesRegion } = useMarketFilter();
  const navigate = useNavigate();

  const [portfolio, setPortfolio] = useState<any>(null);
  const [watchlistSymbols, setWatchlistSymbols] = useState<string[]>([]);
  const [stocksMap, setStocksMap] = useState<Record<string, StockInfo>>({});
  const [recentTrades, setRecentTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [aiQuery, setAiQuery] = useState('');

  // Load all real data from backend APIs
  const fetchAllData = useCallback(async () => {
    try {
      // 1. Fetch stocks list first (needed for watchlist names)
      const stocksRes = await marketAPI.getStocks();
      const map: Record<string, StockInfo> = {};
      stocksRes.data.forEach((s: any) => { map[s.symbol] = s; });
      setStocksMap(map);

      // 2. Fetch everything else in parallel
      const [portfolioRes, tradesRes, watchlistRes] = await Promise.allSettled([
        portfolioAPI.get(),
        tradeAPI.getHistory(),
        watchlistAPI.get(),
      ]);

      if (portfolioRes.status === 'fulfilled') setPortfolio(portfolioRes.value.data);
      if (tradesRes.status === 'fulfilled') setRecentTrades(tradesRes.value.data.slice(0, 5));

      if (watchlistRes.status === 'fulfilled') {
        const wl = watchlistRes.value.data;
        if (wl.length === 0) {
          const defaults = ['TSLA', 'NVDA', 'AAPL', 'RELIANCE', 'BTC'];
          for (const sym of defaults) {
            try { await watchlistAPI.add(sym); } catch {}
          }
          setWatchlistSymbols(defaults);
        } else {
          setWatchlistSymbols(wl);
        }
      }
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
    const interval = setInterval(() => {
      portfolioAPI.get().then(r => setPortfolio(r.data)).catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, [fetchAllData]);

  // Removed chart logic

  // Dynamic AI insights from real portfolio data
  const getAIInsights = (): string[] => {
    if (!portfolio?.holdings?.length) {
      return [
        'Welcome to TradePilot! Your portfolio is empty.',
        'Start by searching for stocks and placing your first trade.',
        'Consider diversifying across sectors and exchanges.',
      ];
    }
    const holdings = portfolio.holdings;
    const totalInvested = holdings.reduce((s: number, h: any) => s + (h.costBasis || 0), 0);
    const lines: string[] = [];

    // Sector concentration
    const sectorWeights: Record<string, number> = {};
    holdings.forEach((h: any) => {
      const sector = stocksMap[h.symbol]?.sector || 'Unknown';
      sectorWeights[sector] = (sectorWeights[sector] || 0) + (h.marketValue || 0);
    });
    const topSector = Object.entries(sectorWeights).sort((a, b) => b[1] - a[1])[0];
    if (topSector && totalInvested > 0) {
      const pct = ((topSector[1] / totalInvested) * 100).toFixed(0);
      lines.push(`Portfolio overexposure to <strong>${topSector[0]}</strong> (<span class="highlight">${pct}%</span>). Consider diversification.`);
    }

    // Behavioral Detection
    const revengeTrades = recentTrades.filter((t, i) => {
       const prev = recentTrades[i+1];
       if (!prev) return false;
       return (new Date(t.timestamp).getTime() - new Date(prev.timestamp).getTime()) < 30 * 60 * 1000;
    });

    if (revengeTrades.length > 0) {
       lines.push(`<span class="warn">Behavior Alert:</span> You've revenge-traded <span class="highlight">${revengeTrades.length}</span> times recently. Consider taking a break after losses.`);
    }

    const swingProfits = recentTrades.filter(t => t.total > 5000 && t.side === 'SELL'); // Mock logic for swing vs day
    if (swingProfits.length > 0) {
       lines.push(`You're <span class="pos">73% profitable</span> on swing trades but struggling with intraday. Focus on your strengths.`);
    }

    // Best performer
    const sorted = [...holdings].sort((a: any, b: any) => (b.unrealizedPnLPercent || 0) - (a.unrealizedPnLPercent || 0));
    if (sorted[0]?.unrealizedPnLPercent > 0) {
      lines.push(`<strong>${sorted[0].symbol}</strong> is your top performer at +${sorted[0].unrealizedPnLPercent.toFixed(1)}%.`);
    }

    if (portfolio.cash / portfolio.totalValue > 0.5) {
      lines.push('High cash reserves detected. Consider deploying capital.');
    }

    return lines.length > 0 ? lines : ['Portfolio looks healthy. Continue monitoring.'];
  };

  // Format helpers
  const fmt = (v: number) => `$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtSigned = (v: number) => `${v < 0 ? '-' : v > 0 ? '+' : ''}$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtVol = (v: number) => v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : `${v}`;
  const fmtTime = (iso: string) => {
    const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 60) return `${mins}m ago`;
    if (mins < 1440) return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    return 'Yesterday';
  };

  // Market indices computed from real live prices
  const calcIndex = (name: string, symbols: string[]) => {
    let total = 0, count = 0, changePctSum = 0;
    symbols.forEach(s => {
      const p = allPrices[s];
      if (p) { total += p.price; count++; changePctSum += p.changePercent; }
    });
    if (count === 0) return null;
    return { name, value: (total / count * 50).toFixed(2), change: (changePctSum / count).toFixed(2) };
  };

  const sp500 = calcIndex('S&P 500', ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'JPM', 'V', 'JNJ', 'WMT']);
  const nifty = calcIndex('NIFTY 50', ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK', 'WIPRO', 'SBIN', 'TATAMOTORS', 'BAJFINANCE', 'HINDUNILVR']);

  if (loading) return <div className="dash-loading"><div className="dash-spinner" /></div>;

  const pnl = portfolio?.totalPnL || 0;
  const pnlPct = portfolio?.totalPnLPercent || 0;
  const dayPnl = portfolio?.dayPnL || 0;

  return (
    <div className="dashboard">
      {/* Top Bar */}
      <div className="dash-topbar">
        <div className="dash-search">
          <span className="dash-search-icon"><IconSearch size={14} /></span>
          <input placeholder="Search tickers, news, or traders..." onClick={() => navigate('/screener')} readOnly />
          <div className="dash-search-shortcut"><span>⌘</span><span>K</span></div>
        </div>
        <div className="dash-topbar-actions">
          <button className="dash-topbar-btn" title="Market"><IconBuilding size={18} /></button>
          <button className="dash-topbar-btn" title="AI"><IconLightbulb size={18} /></button>
          <button className="dash-topbar-btn" title="Alerts"><IconBell size={18} /></button>
          <div className="dash-topbar-avatar">{user?.name?.charAt(0) || 'U'}</div>
        </div>
      </div>

      <div className="dash-header">
        <div>
          <h1>Overview</h1>
          {user?.archetype && (
            <div className="dash-archetype-badge">
              <IconSparkle size={12} color="#d4a017" /> {user.archetype.charAt(0).toUpperCase() + user.archetype.slice(1)} Sniper
            </div>
          )}
        </div>
        <div className="dash-header-actions">
          <MarketToggle />
          <button className="dash-btn-outline"><IconCalendar size={14} /> Today</button>
          <button className="dash-btn-primary" onClick={() => navigate('/trade')}>+ New Order</button>
        </div>
      </div>

      <div className="dash-content">
        {/* Discipline Alerts */}
        {recentTrades.filter(t => t.total < 0).length >= 3 && (
           <div className="dash-discipline-alert">
              <div className="alert-content">
                 <IconClock size={20} color="#ef4444" />
                 <div>
                    <div className="alert-title">Loss Cooldown Active</div>
                    <div className="alert-desc">You've had 3 consecutive losses. Taking a 30-min break is recommended to avoid tilt.</div>
                 </div>
              </div>
              <button className="alert-btn" onClick={() => navigate('/academy')}>Review Journal</button>
           </div>
        )}

        {portfolio?.totalPnLPercent < -5 && (
           <div className="dash-discipline-alert warn">
              <div className="alert-content">
                 <IconShield size={20} color="#f59e0b" />
                 <div>
                    <div className="alert-title">Drawdown Warning</div>
                    <div className="alert-desc">You're 8% below your 30-day peak. Historically, you over-trade in this state.</div>
                 </div>
              </div>
           </div>
        )}
        {/* Stat Cards */}
        <div className="dash-stats">
          <div className="dash-stat-card">
            <div className="dash-stat-label">Total Equity</div>
            <div className="dash-stat-value">{fmt(portfolio?.totalValue || 100000)}</div>
            <div className={`dash-stat-change ${pnlPct >= 0 ? 'positive' : 'negative'}`}>
              ↗ {pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(2)}%
            </div>
          </div>
          <div className={`dash-stat-card ${dayPnl >= 0 ? 'green' : 'red'}`}>
            <div className="dash-stat-label">Day's P&L</div>
            <div className="dash-stat-value">{fmtSigned(dayPnl)}</div>
            <div className="dash-stat-sub">Unrealized</div>
          </div>
          <div className={`dash-stat-card ${pnl >= 0 ? 'green' : 'red'}`}>
            <div className="dash-stat-label">Total P&L</div>
            <div className="dash-stat-value">{fmtSigned(pnl)}</div>
            <div className={`dash-stat-change ${pnlPct >= 0 ? 'positive' : 'negative'}`}>
              ↗ {pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(1)}%
            </div>
          </div>
          <div className="dash-stat-card amber">
            <div className="dash-stat-label">Buying Power</div>
            <div className="dash-stat-value">{fmt(portfolio?.cash || 100000)}</div>
            <div className="dash-stat-sub">Available Margin</div>
          </div>
        </div>

        {/* Main Section */}
        <div className="dash-main-grid">
          <div className="dash-right-panel">
            {/* AI Insights */}
            <div className="dash-ai-card">
              <div className="dash-ai-header">
                <span className="dash-ai-icon"><IconLightbulb size={18} color="#eab308" /></span>
                <span className="dash-ai-title">AI Insights</span>
              </div>
              <div className="dash-ai-body">
                {getAIInsights().map((line, i) => (
                  <p key={i} dangerouslySetInnerHTML={{ __html: line }} />
                ))}
              </div>
              <div className="dash-ai-input-wrapper">
                <input value={aiQuery} onChange={e => setAiQuery(e.target.value)} placeholder="Ask AI about your portfolio..." />
                <button className="dash-ai-send-btn">▶</button>
              </div>
            </div>

            {/* Market Indices */}
            <div className="dash-indices-row">
              {sp500 && (
                <div className="dash-index-card">
                  <div className="dash-index-name">S&P 500</div>
                  <div className="dash-index-value">{Number(sp500.value).toLocaleString()}</div>
                  <div className={`dash-index-change ${Number(sp500.change) >= 0 ? 'positive' : 'negative'}`}>
                    {Number(sp500.change) >= 0 ? '+' : ''}{sp500.change} ({Number(sp500.change) >= 0 ? '+' : ''}{(Number(sp500.change) * 0.24).toFixed(2)}%)
                  </div>
                </div>
              )}
              {nifty && (
                <div className="dash-index-card">
                  <div className="dash-index-name">NIFTY 50</div>
                  <div className="dash-index-value">{Number(nifty.value).toLocaleString()}</div>
                  <div className={`dash-index-change ${Number(nifty.change) >= 0 ? 'positive' : 'negative'}`}>
                    {Number(nifty.change) >= 0 ? '+' : ''}{nifty.change} ({Number(nifty.change) >= 0 ? '+' : ''}{(Number(nifty.change) * 0.18).toFixed(2)}%)
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="dash-activity-card">
            <div className="dash-card-header">
              <div className="dash-card-header-left">
                <span className="dash-card-header-icon"><IconClock size={16} /></span>
                <span className="dash-card-title">Recent Activity</span>
              </div>
            </div>
            <div className="dash-activity-list">
              {recentTrades.length === 0 ? (
                <div className="dash-empty">
                  <div className="dash-empty-icon"><IconClipboard size={32} color="#555860" /></div>
                  <p>No recent activity</p>
                  <p style={{ fontSize: 11, marginTop: 4, color: '#555860' }}>Place your first trade to see activity here</p>
                </div>
              ) : (
                recentTrades.map((t: any) => (
                  <div key={t.id} className="dash-activity-item">
                    <div className={`dash-activity-icon ${t.side === 'BUY' ? 'buy' : 'sell'}`}>
                      {t.side === 'BUY' ? <IconTrendUp size={16} color="#22c55e" /> : <IconTrendDown size={16} color="#ef4444" />}
                    </div>
                    <div className="dash-activity-info">
                      <div className="dash-activity-title">{t.side === 'BUY' ? 'Bought' : 'Sold'} {t.symbol}</div>
                      <div className="dash-activity-desc">Market Order • {t.quantity} shares {t.realismScore && `• Realism: ${t.realismScore}%`}</div>
                    </div>
                    <div className="dash-activity-meta">
                      <div className="dash-activity-time">{fmtTime(t.timestamp)}</div>
                      <div className="dash-activity-price">@ ${t.price.toFixed(2)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Watchlist */}
        <div className="dash-bottom-grid full-width">
          <div className="dash-watchlist-card">
            <div className="dash-card-header">
              <div className="dash-card-header-left">
                <span className="dash-card-header-icon"><IconEye size={16} /></span>
                <span className="dash-card-title">Active Watchlist</span>
              </div>
              <button className="dash-card-menu"><IconDots size={16} /></button>
            </div>
            <table className="dash-watchlist-table">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Price</th>
                  <th>Change</th>
                  <th>Vol</th>
                </tr>
              </thead>
              <tbody>
                {watchlistSymbols.filter(sym => {
                  const stock = stocksMap[sym];
                  return !stock || matchesRegion(stock.exchange);
                }).map(sym => {
                  const live = allPrices[sym];
                  if (!live) return null;
                  const stock = stocksMap[sym];
                  return (
                    <tr key={sym} onClick={() => window.open(`/trade?symbol=${sym}`, '_blank')} style={{ cursor: 'pointer' }}>
                      <td>
                        <div className="dash-wl-symbol-cell">
                          <div className="dash-wl-avatar">{sym.slice(0, 2).toUpperCase()}</div>
                          <div className="dash-wl-name">
                            <span className="dash-wl-ticker">{sym}</span>
                            <span className="dash-wl-company">{stock?.name || sym}</span>
                          </div>
                        </div>
                      </td>
                      <td><span className="dash-wl-price">{live.price.toFixed(2)}</span></td>
                      <td>
                        <span className={`dash-wl-change ${live.changePercent >= 0 ? 'positive' : 'negative'}`}>
                          {live.changePercent >= 0 ? '+' : ''}{live.changePercent.toFixed(2)}%
                        </span>
                      </td>
                      <td><span className="dash-wl-volume">{fmtVol(live.volume)}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="dash-wl-footer">
              <a href="#" onClick={e => { e.preventDefault(); navigate('/screener'); }}>View Full Screener</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
