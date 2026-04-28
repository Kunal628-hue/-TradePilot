import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { marketAPI } from '../utils/api';
import { useSocket } from '../hooks/useSocket';
import { useMarketFilter } from '../context/MarketContext';
import MarketToggle from '../components/MarketToggle';
import { IconGear, IconSparkle, IconDownload } from '../components/Icons';
import './Screener.css';

export default function Screener() {
  const navigate = useNavigate();
  const { allPrices } = useSocket();
  const [stocks, setStocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { region, matchesRegion } = useMarketFilter();

  // Filters
  const [sector, setSector] = useState('All');
  const [maxPE, setMaxPE] = useState(100);
  const [minMcap, setMinMcap] = useState(0);
  const [above50dma, setAbove50dma] = useState(false);
  const [volumeSurge, setVolumeSurge] = useState(false);
  const [patterns, setPatterns] = useState<string[]>([]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [activePreset, setActivePreset] = useState('');

  // Sort & Pagination
  const [sortKey, setSortKey] = useState('marketCap');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const perPage = 15;

  useEffect(() => {
    marketAPI.getStocks().then(r => { setStocks(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const exchangeMap: Record<string, string[]> = {
    US: ['NASDAQ', 'NYSE'], India: ['NSE'], UK: ['LSE'], Japan: ['TSE'], Crypto: ['CRYPTO'],
  };

  const allSectors = useMemo(() => {
    const set = new Set(stocks.map(s => s.sector).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [stocks]);

  // Apply filters
  const filtered = useMemo(() => {
    let list = stocks.map(s => {
      const live = allPrices[s.symbol];
      return { ...s, price: live?.price || s.price || s.base, change: live?.change || 0, changePercent: live?.changePercent || 0, volume: live?.volume || 0, dayHigh: live?.dayHigh || 0, dayLow: live?.dayLow || 0 };
    });

    // Market filter from global context
    list = list.filter(s => matchesRegion(s.exchange));

    // Sector filter
    if (sector !== 'All') list = list.filter(s => s.sector === sector);

    // P/E filter
    if (maxPE < 100) list = list.filter(s => s.pe > 0 && s.pe <= maxPE);

    // Market cap filter (in $B)
    if (minMcap > 0) list = list.filter(s => s.marketCap >= minMcap);

    // Volume surge (above 30M)
    if (volumeSurge) list = list.filter(s => s.volume > 30000000);

    // Above 50 DMA (simulated: positive change)
    if (above50dma) list = list.filter(s => s.changePercent > 0);

    // AI presets
    if (activePreset === 'value') list = list.filter(s => s.pe > 0 && s.pe < 20);
    if (activePreset === 'momentum') list = list.filter(s => s.changePercent > 1);
    if (activePreset === 'oversold') list = list.filter(s => s.changePercent < -1);

    return list;
  }, [stocks, allPrices, region, sector, maxPE, minMcap, above50dma, volumeSurge, activePreset]);

  // Sort
  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let av = a[sortKey], bv = b[sortKey];
      if (typeof av === 'string') av = av.toLowerCase();
      if (typeof bv === 'string') bv = bv.toLowerCase();
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  // Paginate
  const totalPages = Math.ceil(sorted.length / perPage);
  const paged = sorted.slice((page - 1) * perPage, page * perPage);

  const handleSort = (key: string) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
    setPage(1);
  };

  const toggleMarket = (_m: string) => {
    // handled by global MarketToggle
  };

  const togglePattern = (p: string) => {
    setPatterns(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]);
  };

  const getSignal = (s: any) => {
    if (s.changePercent > 2) return 'BULLISH';
    if (s.changePercent < -2) return 'BEARISH';
    return 'NEUTRAL';
  };

  const fmtVol = (v: number) => v >= 1e6 ? `${(v / 1e6).toFixed(1)}` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}K` : `${v}`;

  const handlePreset = (id: string) => {
    setActivePreset(prev => prev === id ? '' : id);
    setPage(1);
  };

  const handleReset = () => { setSector('All'); setMaxPE(100); setMinMcap(0); setAbove50dma(false); setVolumeSurge(false); setPatterns([]); setActivePreset(''); setPage(1); };

  const thArrow = (key: string) => sortKey === key ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '';

  if (loading) return <div className="scr-loading"><div className="scr-spinner" /></div>;

  return (
    <div className="screener-page">
      {/* LEFT: Filter Panel */}
      <div className="scr-filters">
        <div className="scr-filters-header">
          <span className="scr-filters-title"><IconGear size={14} /> Screener Filters</span>
          <button className="scr-reset-btn" onClick={handleReset}>Reset</button>
        </div>

        {/* Markets */}
        <div className="scr-filter-section">
          <div className="scr-filter-label">Markets</div>
          <MarketToggle />
        </div>

        {/* Sectors */}
        <div className="scr-filter-section">
          <div className="scr-filter-label">Sector</div>
          <select className="scr-select" value={sector} onChange={e => { setSector(e.target.value); setPage(1); }}>
            {allSectors.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {/* Market Cap */}
        <div className="scr-filter-section">
          <div className="scr-filter-label">Market Cap ($B)</div>
          <div className="scr-range-row">
            <span className="scr-range-value">{minMcap}B</span>
            <span className="scr-range-value">100B+</span>
          </div>
          <input type="range" className="scr-range" min={0} max={500} value={minMcap} onChange={e => { setMinMcap(Number(e.target.value)); setPage(1); }} />
        </div>

        {/* Fundamentals */}
        <div className="scr-filter-section">
          <div className="scr-filter-label">Fundamentals</div>
          <div className="scr-range-row">
            <span className="scr-toggle-text">P/E Ratio</span>
            <span className="scr-range-value">{'<'} {maxPE === 100 ? '∞' : maxPE}</span>
          </div>
          <input type="range" className="scr-range" min={1} max={100} value={maxPE} onChange={e => { setMaxPE(Number(e.target.value)); setPage(1); }} />
        </div>

        {/* Technicals */}
        <div className="scr-filter-section">
          <div className="scr-filter-label">Technicals</div>
          <div className="scr-toggle-row">
            <span className="scr-toggle-text">Price {'>'} 50 DMA</span>
            <button className={`scr-toggle ${above50dma ? 'on' : ''}`} onClick={() => { setAbove50dma(v => !v); setPage(1); }} />
          </div>
          <div className="scr-toggle-row">
            <span className="scr-toggle-text">Volume Surge (3x)</span>
            <button className={`scr-toggle ${volumeSurge ? 'on' : ''}`} onClick={() => { setVolumeSurge(v => !v); setPage(1); }} />
          </div>
        </div>

        {/* AI Patterns */}
        <div className="scr-filter-section">
          <div className="scr-filter-label">AI Pattern Detection</div>
          <div className="scr-pattern-tags">
            {['Breakout', 'Cup & Handle', 'Golden Cross', 'Head & Shoulders'].map(p => (
              <button key={p} className={`scr-pattern-tag ${patterns.includes(p) ? 'active' : ''}`} onClick={() => togglePattern(p)}>
                <IconSparkle size={10} /> {p}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="scr-filter-actions">
          <button className="scr-save-btn">Save Screen</button>
          <button className="scr-apply-btn">Apply Filters</button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="scr-main">
        {/* AI Prompt */}
        <div className="scr-ai-prompt">
          <span className="scr-ai-prompt-icon"><IconSparkle size={18} color="#d4a017" /></span>
          <input value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} placeholder="e.g., 'Show me mid-cap tech stocks with P/E under 20 and a recent breakout'" />
          <button className="scr-generate-btn">Generate</button>
        </div>

        {/* Presets */}
        <div className="scr-presets">
          <span className="scr-presets-label">AI Presets:</span>
          {[
            { id: 'value', label: 'Value Picks' },
            { id: 'momentum', label: 'High Momentum' },
            { id: 'dividend', label: 'Dividend Aristocrats' },
            { id: 'oversold', label: 'Oversold Tech' },
          ].map(p => (
            <button key={p.id} className={`scr-preset-btn ${activePreset === p.id ? 'active' : ''}`} onClick={() => handlePreset(p.id)}>{p.label}</button>
          ))}
        </div>

        {/* Results Header */}
        <div className="scr-results-header">
          <span className="scr-results-title">
            Screener Results <span className="scr-results-badge">{filtered.length} MATCHES</span>
          </span>
          <div className="scr-results-right">
            <select className="scr-sort-select" value={sortKey} onChange={e => { setSortKey(e.target.value); setPage(1); }}>
              <option value="marketCap">Market Cap</option>
              <option value="changePercent">Change %</option>
              <option value="volume">Volume</option>
              <option value="pe">P/E Ratio</option>
              <option value="price">Price</option>
            </select>
            <div className="scr-view-btns">
              <button className={`scr-view-btn ${viewMode === 'table' ? 'active' : ''}`} onClick={() => setViewMode('table')}>☰</button>
              <button className={`scr-view-btn ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')}>⊞</button>
            </div>
            <button className="scr-export-btn"><IconDownload size={12} /> Export</button>
          </div>
        </div>

        {/* Results Table */}
        <div className="scr-table-wrap">
          <table className="scr-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('symbol')} className={sortKey === 'symbol' ? 'sorted' : ''}>Ticker / Company{thArrow('symbol')}</th>
                <th>Exchange</th>
                <th onClick={() => handleSort('price')} className={sortKey === 'price' ? 'sorted' : ''}>Price{thArrow('price')}</th>
                <th onClick={() => handleSort('changePercent')} className={sortKey === 'changePercent' ? 'sorted' : ''}>Change %{thArrow('changePercent')}</th>
                <th onClick={() => handleSort('volume')} className={sortKey === 'volume' ? 'sorted' : ''}>Volume (M){thArrow('volume')}</th>
                <th onClick={() => handleSort('marketCap')} className={sortKey === 'marketCap' ? 'sorted' : ''}>Mkt Cap ($B){thArrow('marketCap')}</th>
                <th onClick={() => handleSort('pe')} className={sortKey === 'pe' ? 'sorted' : ''}>P/E{thArrow('pe')}</th>
                <th>AI Signal</th>
              </tr>
            </thead>
            <tbody>
              {paged.map(s => {
                const signal = getSignal(s);
                return (
                  <tr key={s.symbol} onClick={() => window.open(`/trade?symbol=${s.symbol}`, '_blank')} style={{ cursor: 'pointer' }}>
                    <td>
                      <div className="scr-stock-cell">
                        <div className="scr-stock-avatar">{s.symbol.slice(0, 2)}</div>
                        <div className="scr-stock-info">
                          <span className="scr-stock-ticker">{s.symbol}</span>
                          <span className="scr-stock-name">{s.name}</span>
                        </div>
                      </div>
                    </td>
                    <td><span className="scr-mono" style={{ fontSize: 11, color: '#555860' }}>{s.exchange}</span></td>
                    <td><span className="scr-mono">{s.price.toFixed(2)}</span></td>
                    <td>
                      <span className={`scr-change ${s.changePercent >= 0 ? 'pos' : 'neg'}`}>
                        {s.changePercent >= 0 ? '+' : ''}{s.changePercent.toFixed(2)}%
                      </span>
                    </td>
                    <td><span className="scr-mono" style={{ color: '#8a8d93' }}>{fmtVol(s.volume)}</span></td>
                    <td><span className="scr-mono">{s.marketCap.toLocaleString()}</span></td>
                    <td><span className="scr-mono" style={{ color: s.pe < 0 ? '#ef4444' : '#f0f2f5' }}>{s.pe > 0 ? s.pe.toFixed(1) : 'N/A'}</span></td>
                    <td><span className={`scr-signal ${signal.toLowerCase()}`}>{signal}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="scr-pagination">
          <span className="scr-pagination-info">Showing {(page - 1) * perPage + 1} to {Math.min(page * perPage, filtered.length)} of {filtered.length} entries</span>
          <div className="scr-pagination-btns">
            <button className="scr-page-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = page <= 3 ? i + 1 : page + i - 2;
              if (p < 1 || p > totalPages) return null;
              return <button key={p} className={`scr-page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>;
            })}
            {totalPages > 5 && <span style={{ color: '#555860', padding: '0 4px' }}>…</span>}
            {totalPages > 5 && <button className={`scr-page-btn ${page === totalPages ? 'active' : ''}`} onClick={() => setPage(totalPages)}>{totalPages}</button>}
            <button className="scr-page-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>›</button>
          </div>
        </div>
      </div>
    </div>
  );
}
