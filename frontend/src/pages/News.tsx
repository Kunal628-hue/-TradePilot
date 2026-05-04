import { useState, useEffect, useMemo } from 'react';

import { marketAPI } from '../utils/api';
import { useSocket } from '../hooks/useSocket';
import { useMarketFilter } from '../context/MarketContext';
import MarketToggle from '../components/MarketToggle';
import { IconSparkle, IconVolume, IconRefresh, IconNewspaper, IconTrendUp, IconTrendDown, IconBuilding, IconBookmark, IconChart, IconStar } from '../components/Icons';
import './News.css';

interface NewsItem {
  id: string; symbol: string; title: string; sentiment: string;
  source: string; publishedAt: string; url: string;
}

export default function News() {
  const { allPrices } = useSocket();
  const { matchesRegion } = useMarketFilter();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [stocksMap, setStocksMap] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('For You');
  const [sentimentFilter, setSentimentFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');

  useEffect(() => {
    (async () => {
      try {
        const [nRes, sRes] = await Promise.allSettled([
          marketAPI.getNews(), marketAPI.getStocks(),
        ]);
        if (nRes.status === 'fulfilled') setNews(nRes.value.data);
        if (sRes.status === 'fulfilled') {
          const m: Record<string, any> = {};
          sRes.value.data.forEach((s: any) => { m[s.symbol] = s; });
          setStocksMap(m);
        }
      } finally { setLoading(false); }
    })();
  }, []);

  // Filter news
  const filtered = useMemo(() => {
    let list = [...news];
    // Market region
    list = list.filter(n => { const s = stocksMap[n.symbol]; return !s || matchesRegion(s.exchange); });
    // Category
    if (category === 'India') list = list.filter(n => stocksMap[n.symbol]?.exchange === 'NSE');
    if (category === 'Global') list = list.filter(n => ['LSE', 'TSE', 'HKEX'].includes(stocksMap[n.symbol]?.exchange));
    if (category === 'Crypto') list = list.filter(n => stocksMap[n.symbol]?.exchange === 'CRYPTO');
    if (category === 'Earnings') list = list.filter(n => n.title.toLowerCase().includes('earning'));
    // Sentiment
    if (sentimentFilter !== 'All') list = list.filter(n => n.sentiment === sentimentFilter.toLowerCase());
    // Source
    if (sourceFilter !== 'All') list = list.filter(n => n.source === sourceFilter);
    return list;
  }, [news, category, sentimentFilter, sourceFilter, matchesRegion, stocksMap]);

  // Trending tickers from live data
  const trending = useMemo(() => {
    return Object.entries(allPrices)
      .filter(([sym]) => stocksMap[sym] && matchesRegion(stocksMap[sym].exchange))
      .sort((a, b) => Math.abs(b[1].changePercent) - Math.abs(a[1].changePercent))
      .slice(0, 5)
      .map(([sym, data]) => ({ ...(data as any), symbol: sym }));
  }, [allPrices, stocksMap, matchesRegion]);

  // Format helpers
  const timeAgo = (iso: string) => {
    const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const readTime = (title: string) => `${Math.max(2, Math.min(6, Math.floor(title.length / 12)))} min read`;

  const sourceColors: Record<string, string> = {
    Bloomberg: '#d4a017', Reuters: '#eab308', CNBC: '#22c55e', MarketWatch: '#ef4444', WSJ: '#06b6d4',
  };

  // Morning brief (dynamic from real data)
  const brief = useMemo(() => {
    const bullish = news.filter(n => n.sentiment === 'bullish').length;
    const bearish = news.filter(n => n.sentiment === 'bearish').length;
    const topMover = trending[0];
    const items: { text: string; alert?: boolean }[] = [];

    // Use real price data for Nifty proxy and S&P proxy
    const niftyProxy = allPrices['RELIANCE'];
    const spProxy = allPrices['AAPL'];
    const btcLive = allPrices['BTC'];

    items.push({
      text: `<strong>Overnight Markets:</strong> ${bullish > bearish ? 'Markets rallied' : 'Markets pulled back'} with ${bullish} bullish and ${bearish} bearish signals across ${news.length} stories. ${topMover ? `${topMover.symbol} ${topMover.changePercent >= 0 ? 'led gains' : 'led declines'} at ${topMover.changePercent >= 0 ? '+' : ''}${topMover.changePercent.toFixed(2)}%.` : ''}`,
    });
    items.push({
      text: `<strong>Pre-open Indicators:</strong> ${niftyProxy ? `RELIANCE at ₹${niftyProxy.price.toFixed(2)} (${niftyProxy.changePercent >= 0 ? '+' : ''}${niftyProxy.changePercent.toFixed(2)}%)` : 'Indian markets digesting global cues'}. ${spProxy ? `AAPL at $${spProxy.price.toFixed(2)} (${spProxy.changePercent >= 0 ? '+' : ''}${spProxy.changePercent.toFixed(2)}%)` : ''}.`,
    });
    items.push({
      text: `<strong>Crypto:</strong> ${btcLive ? `Bitcoin at $${btcLive.price.toLocaleString()} (${btcLive.changePercent >= 0 ? '+' : ''}${btcLive.changePercent.toFixed(2)}%). 24h volume: ${(btcLive.volume / 1e6).toFixed(1)}M.` : 'Crypto markets steady.'}`,
    });

    const topSector = news[0] ? stocksMap[news[0].symbol]?.sector : null;
    if (topSector) {
      items.push({ text: `<strong style="color:#ef4444">Sector Alert:</strong> High activity in <strong>${topSector}</strong> sector — ${news.filter(n => stocksMap[n.symbol]?.sector === topSector).length} news articles in the last 48h.`, alert: true });
    }

    const totalVol = Object.values(allPrices).reduce((s, p) => s + (p.volume || 0), 0);
    items.push({
      text: `<strong>Market Activity:</strong> Total tracked volume: ${(totalVol / 1e9).toFixed(1)}B across ${Object.keys(allPrices).length} instruments. ${trending.length > 0 ? `Top movers: ${trending.slice(0, 3).map(t => `${t.symbol} (${t.changePercent >= 0 ? '+' : ''}${t.changePercent.toFixed(1)}%)`).join(', ')}.` : ''}`,
    });

    return items;
  }, [news, trending, stocksMap, allPrices]);

  // Earnings calendar (derived from real stock data)
  const earningsCalendar = useMemo(() => {
    const earningStocks = ['META', 'BAJFINANCE', 'TCS', 'GOOGL', 'AAPL'].filter(s => stocksMap[s]);
    return earningStocks.slice(0, 3).map(sym => {
      const stock = stocksMap[sym];
      const live = allPrices[sym];
      const price = live?.price || stock?.base || 0;
      const pe = stock?.pe || 25;
      const estEps = pe > 0 ? (price / pe).toFixed(2) : 'N/A';
      return {
        symbol: sym,
        name: stock?.name || sym,
        eps: `${stock?.currency === 'INR' ? '₹' : '$'}${estEps}`,
        timing: sym === 'META' ? 'Post-mkt' : sym === 'BAJFINANCE' ? 'During mkt' : 'Pre-mkt',
      };
    });
  }, [stocksMap, allPrices]);

  // Economic calendar
  const econCalendar = [
    { name: 'Q1 GDP Adv Est', flag: '🇺🇸', time: '18:00', impact: 3 },
    { name: 'RBI MPC Minutes', flag: '🇮🇳', time: '17:00', impact: 2 },
    { name: 'UK PMI Data', flag: '🇬🇧', time: '14:30', impact: 2 },
  ];

  // Mini sparkline SVG
  const Sparkline = ({ positive }: { positive: boolean }) => {
    const pts = Array.from({ length: 8 }, (_, i) => {
      const y = positive ? 14 - i * 1.2 + Math.random() * 3 : 6 + i * 1.2 + Math.random() * 3;
      return `${i * 8},${y}`;
    }).join(' ');
    return (
      <svg viewBox="0 0 56 20">
        <polyline points={pts} fill="none" stroke={positive ? '#22c55e' : '#ef4444'} strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  };

  if (loading) return <div className="news-loading"><div className="news-spinner" /></div>;

  const today = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="news-page">
      {/* Category Tabs */}
      <div className="news-cats">
        {['For You', 'India', 'Global', 'Crypto', 'Earnings', 'Macro'].map(c => (
          <button key={c} className={`news-cat ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}>{c}</button>
        ))}
        <div style={{ marginLeft: 'auto', paddingBottom: 8 }}>
          <MarketToggle />
        </div>
      </div>

      <div className="news-content">
        {/* LEFT MAIN */}
        <div>
          {/* Morning Brief */}
          <div className="news-brief">
            <div className="news-brief-header">
              <div className="news-brief-title">
                <IconSparkle size={18} color="#d4a017" /> Your Morning Brief <span className="news-brief-date">· {today}</span>
              </div>
              <div className="news-brief-actions">
                <button className="news-brief-btn"><IconVolume size={12} /> Listen</button>
                <button className="news-brief-btn"><IconRefresh size={12} /></button>
              </div>
            </div>
            <div className="news-brief-body">
              {brief.map((item, i) => (
                <div key={i} className="news-brief-item">
                  <span className={`news-brief-bullet ${item.alert ? 'news-brief-alert' : ''}`}>•</span>
                  <span dangerouslySetInnerHTML={{ __html: item.text }} />
                </div>
              ))}
            </div>
          </div>

          {/* Filters */}
          <div className="news-filters">
            <span className="news-filters-label">Filter By:</span>
            <select className="news-filter-select" value={sentimentFilter} onChange={e => setSentimentFilter(e.target.value)}>
              <option value="All">Sentiment</option>
              <option value="bullish">Bullish</option>
              <option value="bearish">Bearish</option>
              <option value="neutral">Neutral</option>
            </select>
            <select className="news-filter-select" value={sourceFilter} onChange={e => setSourceFilter(e.target.value)}>
              <option value="All">Source</option>
              {['Bloomberg', 'Reuters', 'CNBC', 'MarketWatch', 'WSJ'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* News Cards */}
          <div className="news-grid">
            {filtered.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#555860', gridColumn: '1/-1' }}>
                <div style={{ fontSize: 40, marginBottom: 10 }}><IconNewspaper size={40} color="#555860" /></div>
                <p>No news articles match your filters</p>
              </div>
            ) : filtered.map(n => (
              <div key={n.id} className="news-card" onClick={() => window.open(`/trade?symbol=${n.symbol}`, '_blank')} style={{ cursor: 'pointer' }}>
                <div className="news-card-img">
                  <div className={`news-card-gradient ${n.sentiment}`} />
                  <span className="news-card-img-placeholder">{n.sentiment === 'bullish' ? <IconTrendUp size={40} color="#22c55e" /> : n.sentiment === 'bearish' ? <IconTrendDown size={40} color="#ef4444" /> : <IconBuilding size={40} color="#555860" />}</span>
                  <span className={`news-sentiment-badge ${n.sentiment}`}>{n.sentiment.toUpperCase()}</span>
                </div>
                <div className="news-card-body">
                  <div className="news-card-source">
                    <span className="news-source-icon" style={{ background: sourceColors[n.source] || '#d4a017' }}>{n.source.charAt(0)}</span>
                    <span className="news-source-name">{n.source}</span>
                  </div>
                  <div className="news-card-title">{n.title}</div>
                  <span className="news-card-ticker">{n.symbol}</span>
                  <div className="news-card-footer">
                    <span className="news-card-meta">{timeAgo(n.publishedAt)} · {readTime(n.title)}</span>
                    <button className="news-card-bookmark" onClick={e => e.stopPropagation()}><IconBookmark size={14} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <div className="news-sidebar">
          {/* Trending Tickers */}
          <div className="news-sidebar-card">
            <div className="news-sidebar-header">Trending Tickers</div>
            {trending.map(t => (
              <div key={t.symbol} className="news-trend-item" onClick={() => window.open(`/trade?symbol=${t.symbol}`, '_blank')} style={{ cursor: 'pointer' }}>
                <span className="news-trend-ticker">{t.symbol}</span>
                <div className="news-trend-spark">
                  <Sparkline positive={t.changePercent >= 0} />
                </div>
                <span className={`news-trend-change ${t.changePercent >= 0 ? 'pos' : 'neg'}`}>
                  {t.changePercent >= 0 ? '+' : ''}{t.changePercent.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>

          {/* AI Earnings Call Summaries */}
          <div className="news-sidebar-card">
            <div className="news-sidebar-header" style={{ color: '#d4a017', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <IconSparkle size={14} color="#d4a017" /> AI Earnings Call Summary
            </div>
            <div style={{ fontSize: '12px', color: '#f0f2f5', marginBottom: '8px', fontWeight: 'bold' }}>TCS Q3 Earnings (TCS)</div>
            <div style={{ display: 'flex', gap: '4px', marginBottom: '10px' }}>
              <span style={{ fontSize: '10px', background: 'rgba(34, 197, 94, 0.15)', color: '#22c55e', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>SENTIMENT: BULLISH</span>
              <span style={{ fontSize: '10px', background: 'rgba(212, 160, 23, 0.15)', color: '#d4a017', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>IMPACT SCORE: 85/100</span>
            </div>
            <ul style={{ paddingLeft: '16px', margin: '0 0 12px 0', fontSize: '11px', color: '#8a8d93', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <li><strong>Record Margins:</strong> Operating margin expanded by 50 bps to 25%.</li>
              <li><strong>AI Deal Wins:</strong> Announced $1.5B in GenAI-driven TCV this quarter.</li>
              <li><strong>Headcount Growth:</strong> Reversing trend, net addition of 5,000 employees.</li>
            </ul>
            <div style={{ fontSize: '11px', color: '#8a8d93', fontStyle: 'italic', borderLeft: '2px solid #d4a017', paddingLeft: '8px' }}>
              "We are seeing a massive structural shift towards AI infrastructure modernization across our top 50 clients."
            </div>
          </div>

          {/* Earnings Calendar */}
          <div className="news-sidebar-card">
            <div className="news-sidebar-header">Earnings Calendar</div>
            {earningsCalendar.map(e => (
              <div key={e.symbol} className="news-cal-item">
                <div className="news-cal-left">
                  <span className="news-cal-icon"><IconChart size={16} color="#d4a017" /></span>
                  <div>
                    <div className="news-cal-name">{e.symbol}</div>
                    <div className="news-cal-sub">Est. EPS: {e.eps}</div>
                  </div>
                </div>
                <div className="news-cal-right">
                  <div className="news-cal-time">{e.timing}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Economic Calendar */}
          <div className="news-sidebar-card">
            <div className="news-sidebar-header">Economic Calendar</div>
            {econCalendar.map((e, i) => (
              <div key={i} className="news-cal-item">
                <div className="news-cal-left">
                  <span className="news-cal-icon">{e.flag}</span>
                  <div>
                    <div className="news-cal-name">{e.name}</div>
                    <div className="news-cal-impact">{Array.from({length: e.impact}, (_, i) => <IconStar key={i} size={10} color="#eab308" />)}</div>
                  </div>
                </div>
                <div className="news-cal-right">
                  <div className="news-cal-time">{e.time}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
