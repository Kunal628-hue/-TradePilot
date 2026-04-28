import { useEffect, useRef } from 'react';
import { createChart, ColorType, CandlestickSeries } from 'lightweight-charts';
import { marketAPI } from '../utils/api';

interface Props {
  symbol: string;
  exchange?: string;
}

// Exchanges supported by TradingView's free embed
const TV_SUPPORTED = ['NASDAQ', 'NYSE', 'CRYPTO'];

function getTVSymbol(symbol: string, exchange?: string): string {
  if (!exchange) return symbol;
  const clean = symbol.replace(/\.T$/, '').replace(/\.L$/, '').replace(/\.HK$/, '');
  if (exchange === 'CRYPTO') return `BINANCE:${clean}USDT`;
  const map: Record<string, string> = { NASDAQ: 'NASDAQ', NYSE: 'NYSE' };
  return map[exchange] ? `${map[exchange]}:${clean}` : clean;
}

function TradingViewChart({ symbol, exchange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<any>(null);
  const useTV = TV_SUPPORTED.includes(exchange || '');

  // TradingView iframe for supported exchanges
  useEffect(() => {
    if (!containerRef.current || !useTV) return;

    const tvSymbol = getTVSymbol(symbol, exchange);
    const params = new URLSearchParams({
      symbol: tvSymbol,
      interval: '60',
      timezone: 'Asia/Kolkata',
      theme: 'dark',
      style: '1',
      locale: 'en',
      enable_publishing: 'false',
      hide_side_toolbar: 'false',
      allow_symbol_change: 'true',
      save_image: 'false',
    });

    const iframe = document.createElement('iframe');
    iframe.src = `https://s.tradingview.com/widgetembed/?frameElementId=tv_embed&${params.toString()}`;
    iframe.style.cssText = 'width:100%;height:100%;border:none;display:block;';
    iframe.setAttribute('allowtransparency', 'true');
    iframe.setAttribute('allowfullscreen', 'true');

    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(iframe);

    return () => { if (containerRef.current) containerRef.current.innerHTML = ''; };
  }, [symbol, exchange, useTV]);

  // Lightweight-charts fallback for Indian / Global / unsupported
  useEffect(() => {
    if (!containerRef.current || useTV) return;
    if (chartInstanceRef.current) { chartInstanceRef.current.remove(); chartInstanceRef.current = null; }

    const el = containerRef.current;
    const chart = createChart(el, {
      width: el.clientWidth,
      height: el.clientHeight || 500,
      layout: { background: { type: ColorType.Solid, color: '#0c0e12' }, textColor: '#555860', fontSize: 11 },
      grid: { vertLines: { color: '#141618' }, horzLines: { color: '#141618' } },
      crosshair: { mode: 0 },
      timeScale: { borderColor: '#1e2024', timeVisible: true },
      rightPriceScale: { borderColor: '#1e2024' },
    });
    chartInstanceRef.current = chart;

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e', downColor: '#ef4444',
      borderUpColor: '#22c55e', borderDownColor: '#ef4444',
      wickUpColor: '#22c55e', wickDownColor: '#ef4444',
    });

    marketAPI.getHistory(symbol).then(r => {
      series.setData(r.data);
      chart.timeScale().fitContent();
    }).catch(() => {});

    const onResize = () => chart.applyOptions({ width: el.clientWidth, height: el.clientHeight });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.remove();
      chartInstanceRef.current = null;
    };
  }, [symbol, exchange, useTV]);

  return (
    <div ref={containerRef} style={{ height: '100%', width: '100%', background: '#0c0e12', position: 'relative' }}>
      {/* Badge showing chart source */}
      {!useTV && (
        <div style={{
          position: 'absolute', top: 8, left: 12, zIndex: 5,
          padding: '4px 10px', borderRadius: 6, fontSize: 10, fontWeight: 700, letterSpacing: 0.5,
          background: 'rgba(212,160,23,0.12)', color: '#e6b422', border: '1px solid rgba(212,160,23,0.2)',
        }}>
          {exchange || 'LOCAL'} · Live Data
        </div>
      )}
    </div>
  );
}

export default TradingViewChart;
export { getTVSymbol };
