import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { tradeAPI, marketAPI } from '../utils/api';
import { useMarketFilter } from '../context/MarketContext';
import MarketToggle from '../components/MarketToggle';
import { IconHourglass, IconCalendar, IconClipboard, IconSparkle } from '../components/Icons';
import './Orders.css';

export default function Orders() {
  const navigate = useNavigate();
  const { matchesRegion } = useMarketFilter();
  const [orders, setOrders] = useState<any[]>([]);
  const [stocksMap, setStocksMap] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [sideFilter, setSideFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  useEffect(() => {
    (async () => {
      try {
        const [oRes, sRes] = await Promise.allSettled([
          tradeAPI.getHistory(),
          marketAPI.getStocks(),
        ]);
        if (oRes.status === 'fulfilled') setOrders(oRes.value.data);
        if (sRes.status === 'fulfilled') {
          const m: Record<string, any> = {};
          sRes.value.data.forEach((s: any) => { m[s.symbol] = s; });
          setStocksMap(m);
        }
      } finally { setLoading(false); }
    })();
  }, []);

  // Filtered orders
  const filtered = useMemo(() => {
    let list = [...orders];

    // Market region filter
    list = list.filter(o => {
      const stock = stocksMap[o.symbol];
      return !stock || matchesRegion(stock.exchange);
    });

    // Tab filter
    if (activeTab === 'Executed') list = list.filter(o => o.status === 'FILLED');
    if (activeTab === 'Pending') list = list.filter(o => o.status === 'PENDING' || o.status === 'PARTIAL');
    if (activeTab === 'Cancelled') list = list.filter(o => o.status === 'CANCELLED');
    if (activeTab === 'Rejected') list = list.filter(o => o.status === 'REJECTED');

    // Side filter
    if (sideFilter === 'BUY') list = list.filter(o => o.side === 'BUY');
    if (sideFilter === 'SELL') list = list.filter(o => o.side === 'SELL');

    // Search
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(o => o.symbol.toLowerCase().includes(q));
    }

    return list;
  }, [orders, activeTab, sideFilter, search, matchesRegion, stocksMap]);

  // Stats
  const totalOrders = orders.length;
  const filledCount = orders.filter(o => o.status === 'FILLED').length;
  const pendingCount = orders.filter(o => o.status === 'PENDING' || o.status === 'PARTIAL').length;
  const rejectedCount = orders.filter(o => o.status === 'REJECTED').length;

  const fmtTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  };

  const getTypeLabel = (type: string) => {
    const map: Record<string, string> = { MARKET: 'MKT', LIMIT: 'LMT', STOP: 'SL-M', STOP_LIMIT: 'SL-L' };
    return map[type] || type;
  };

  const getAIAnalysis = (order: any) => {
    if (!order) return '';
    if (order.side === 'BUY' && order.status === 'FILLED') {
      return `You bought ${order.symbol} at $${order.price?.toFixed(2)}. ${order.type === 'MARKET' ? 'Consider limit orders during volatile opens for better fills.' : 'Good use of limit order for controlled entry.'} Monitor for support at $${(order.price * 0.965).toFixed(2)}.`;
    }
    if (order.side === 'SELL' && order.status === 'FILLED') {
      return `Sold ${order.symbol} at $${order.price?.toFixed(2)}. ${order.quantity > 50 ? 'Large position exit — consider scaling out in tranches next time.' : 'Clean exit executed.'} Review P&L impact in portfolio.`;
    }
    if (order.status === 'PENDING') {
      return `Order pending execution. Current market conditions may delay fill. Consider adjusting price if market moves away from your limit.`;
    }
    return `Order ${order.status.toLowerCase()}. Review order parameters and market conditions before resubmitting.`;
  };

  const getTimeline = (order: any) => {
    if (!order) return [];
    const base = new Date(order.timestamp);
    const items = [
      { text: 'Placed', time: fmtTime(order.timestamp), status: 'done' },
      { text: 'Validated', time: fmtTime(new Date(base.getTime() + 1000).toISOString()), status: 'done' },
    ];
    if (order.status === 'FILLED') {
      items.push({ text: 'Sent to Exchange', time: fmtTime(new Date(base.getTime() + 2000).toISOString()), status: 'done' });
      items.push({ text: 'Filled', time: fmtTime(new Date(base.getTime() + 3000).toISOString()), status: 'done' });
    } else if (order.status === 'PENDING') {
      items.push({ text: 'Sent to Exchange', time: fmtTime(new Date(base.getTime() + 2000).toISOString()), status: 'done' });
      items.push({ text: 'Awaiting Fill', time: '—', status: 'pending' });
    } else if (order.status === 'REJECTED') {
      items.push({ text: 'Rejected', time: fmtTime(new Date(base.getTime() + 2000).toISOString()), status: 'error' });
    } else {
      items.push({ text: 'Cancelled', time: fmtTime(new Date(base.getTime() + 2000).toISOString()), status: 'error' });
    }
    return items;
  };

  if (loading) return <div className="ord-empty"><div style={{ width: 36, height: 36, border: '3px solid #1e2024', borderTopColor: '#d4a017', borderRadius: '50%', animation: 'ordFadeIn 0.8s linear infinite', margin: '100px auto' }} /></div>;

  return (
    <div className="orders-page">
      {/* Header */}
      <div className="ord-header">
        <div><h1>Order History</h1><p>Track all your paper trading orders and executions.</p></div>
        <div className="ord-header-actions">
          <MarketToggle />
          <button style={{ padding: '8px 16px', background: '#d4a017', border: 'none', borderRadius: 8, color: 'white', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }} onClick={() => navigate('/trade')}>+ New Trade</button>
        </div>
      </div>

      <div className="ord-content">
        {/* Alert Banner */}
        {pendingCount > 0 && (
          <div className="ord-alert">
            <span className="ord-alert-icon"><IconHourglass size={16} color="#eab308" /></span>
            {pendingCount} order{pendingCount > 1 ? 's' : ''} pending execution. Markets update every second.
          </div>
        )}

        {/* Stat Cards */}
        <div className="ord-stats">
          <div className="ord-stat">
            <div className="ord-stat-label">Today's Orders</div>
            <div className="ord-stat-value">{totalOrders}</div>
          </div>
          <div className="ord-stat">
            <div className="ord-stat-label">Filled</div>
            <div className="ord-stat-value green">{filledCount}</div>
          </div>
          <div className="ord-stat">
            <div className="ord-stat-label">Pending</div>
            <div className="ord-stat-value amber">{pendingCount}</div>
          </div>
          <div className="ord-stat">
            <div className="ord-stat-label">Rejected</div>
            <div className="ord-stat-value red">{rejectedCount}</div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="ord-tabs">
          {['All', 'Executed', 'Pending', 'Cancelled', 'Rejected'].map(t => (
            <button key={t} className={`ord-tab ${activeTab === t ? 'active' : ''}`} onClick={() => { setActiveTab(t); setSelectedOrder(null); }}>
              {t}
              {t === 'Executed' && filledCount > 0 && <span className="ord-tab-count green">{filledCount}</span>}
              {t === 'Pending' && pendingCount > 0 && <span className="ord-tab-count amber">{pendingCount}</span>}
              {t === 'Rejected' && rejectedCount > 0 && <span className="ord-tab-count red">{rejectedCount}</span>}
            </button>
          ))}
        </div>

        {/* Sub Filters */}
        <div className="ord-subfilters">
          <div className="ord-subfilters-left">
            <button className="ord-filter-chip active"><IconCalendar size={12} /> Today</button>
            {['All', 'BUY', 'SELL'].map(s => (
              <button key={s} className={`ord-filter-chip ${sideFilter === s ? 'active' : ''}`} onClick={() => setSideFilter(s)}>
                {s === 'All' ? 'All Sides' : s}
              </button>
            ))}
          </div>
          <input className="ord-search" placeholder="Filter ticker..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {/* Main Layout */}
        <div className={`ord-layout ${selectedOrder ? '' : 'no-detail'}`}>
          {/* Table */}
          <div className="ord-table-card">
            <table className="ord-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Ticker</th>
                  <th>Side</th>
                  <th>Type</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8}>
                    <div className="ord-empty">
                      <div className="ord-empty-icon"><IconClipboard size={36} color="#555860" /></div>
                      <p style={{ color: '#8a8d93', fontWeight: 600 }}>No orders found</p>
                      <p style={{ fontSize: 12, marginTop: 4 }}>Place a trade to see your order history here</p>
                    </div>
                  </td></tr>
                ) : filtered.map((o, i) => {
                  const stock = stocksMap[o.symbol];
                  const cur = stock?.currency === 'INR' ? '₹' : stock?.currency === 'GBP' ? '£' : stock?.currency === 'JPY' ? '¥' : '$';
                  return (
                    <tr key={o.id || i} className={selectedOrder?.id === o.id ? 'selected' : ''} onClick={() => setSelectedOrder(o)}>
                      <td><span className="ord-time">{fmtTime(o.timestamp)}</span></td>
                      <td>
                        <div className="ord-ticker-cell">
                          <span className="ord-ticker">{o.symbol}</span>
                          <span className="ord-exch-badge">{stock?.exchange || '—'}</span>
                        </div>
                      </td>
                      <td><span className={`ord-side-badge ${o.side.toLowerCase()}`}>{o.side}</span></td>
                      <td><span className="ord-type">{getTypeLabel(o.type)}</span></td>
                      <td><span className="ord-mono">{o.quantity}</span></td>
                      <td><span className="ord-mono">{cur}{o.price?.toFixed(2) || '—'}</span></td>
                      <td><span className={`ord-status ${o.status.toLowerCase()}`}>{o.status}</span></td>
                      <td><span className="ord-mono">{cur}{((o.price || 0) * o.quantity).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Detail Panel */}
          {selectedOrder && (
            <div className="ord-detail">
              <div className="ord-detail-header">
                <div>
                  <div className="ord-detail-title">Order Details</div>
                  <div className="ord-detail-id">#TP-{selectedOrder.id?.slice(0, 5).toUpperCase() || '00000'}</div>
                </div>
                <button className="ord-detail-close" onClick={() => setSelectedOrder(null)}>×</button>
              </div>

              {/* Info Grid */}
              <div className="ord-detail-grid">
                <div>
                  <div className="ord-detail-item-label">Ticker</div>
                  <div className="ord-detail-item-value">{selectedOrder.symbol} ({stocksMap[selectedOrder.symbol]?.exchange || '—'})</div>
                </div>
                <div>
                  <div className="ord-detail-item-label">Action</div>
                  <div className={`ord-detail-item-value ${selectedOrder.side === 'BUY' ? 'buy-text' : 'sell-text'}`}>{selectedOrder.side} ({getTypeLabel(selectedOrder.type)})</div>
                </div>
                <div>
                  <div className="ord-detail-item-label">Qty Filled</div>
                  <div className="ord-detail-item-value">{selectedOrder.quantity}/{selectedOrder.quantity}</div>
                </div>
                <div>
                  <div className="ord-detail-item-label">Avg Price</div>
                  <div className="ord-detail-item-value">${selectedOrder.price?.toFixed(2) || '—'}</div>
                </div>
              </div>

              {/* AI Analysis */}
              <div className="ord-ai-analysis">
                <div className="ord-ai-analysis-title"><IconSparkle size={12} color="#eab308" /> AI Post-Trade Analysis</div>
                <p>{getAIAnalysis(selectedOrder)}</p>
                {selectedOrder.aiNote && (
                  <div className="ord-ai-journal">
                    <div className="ord-ai-journal-label">AI Trade Journal (Auto-log)</div>
                    <p>"{selectedOrder.aiNote}"</p>
                  </div>
                )}
                <div className="ord-ai-autopsy">
                   <div className="ord-ai-autopsy-title">Autopsy Report</div>
                   <div className="ord-ai-autopsy-grid">
                      <div className="autopsy-stat">
                        <span className="autopsy-label">Entry Timing</span>
                        <span className="autopsy-value good">Optimal</span>
                      </div>
                      <div className="autopsy-stat">
                        <span className="autopsy-label">Exit Timing</span>
                        <span className="autopsy-value warn">Early (+2%)</span>
                      </div>
                      <div className="autopsy-stat">
                        <span className="autopsy-label">Efficiency</span>
                        <span className="autopsy-value">84%</span>
                      </div>
                   </div>
                </div>
              </div>

              {/* Timeline */}
              <div className="ord-timeline">
                <div className="ord-timeline-title">Timeline</div>
                {getTimeline(selectedOrder).map((item, i) => (
                  <div key={i} className="ord-timeline-item">
                    <div className={`ord-timeline-dot ${item.status}`} />
                    <div className="ord-timeline-info">
                      <span className="ord-timeline-text">{item.text}</span>
                      <span className="ord-timeline-time">{item.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
