import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { createChart, ColorType, CandlestickSeries, LineSeries } from 'lightweight-charts';
import { marketAPI } from '../utils/api';
import anime from 'animejs';
import './Auth.css';

const MailIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>;
const LockIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
const EyeIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>;
const EyeOffIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>;
const ShieldIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>;
const ChartIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/></svg>;

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const cardRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const lwChartRef = useRef<HTMLDivElement>(null);
  const chartInstRef = useRef<any>(null);
  const ticker1Ref = useRef<HTMLDivElement>(null);
  const ticker2Ref = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  // Real lightweight-charts candlestick
  useEffect(() => {
    if (!lwChartRef.current) return;
    if (chartInstRef.current) { chartInstRef.current.remove(); chartInstRef.current = null; }

    const el = lwChartRef.current;
    const chart = createChart(el, {
      width: el.clientWidth,
      height: el.clientHeight || 350,
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#3a4060', fontSize: 10 },
      grid: { vertLines: { color: 'rgba(212,160,23,0.05)' }, horzLines: { color: 'rgba(212,160,23,0.05)' } },
      crosshair: { mode: 0 },
      timeScale: { borderColor: 'rgba(212,160,23,0.08)', timeVisible: true },
      rightPriceScale: { borderColor: 'rgba(212,160,23,0.08)' },
    });
    chartInstRef.current = chart;

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e', downColor: '#ef4444',
      borderUpColor: '#22c55e', borderDownColor: '#ef4444',
      wickUpColor: '#22c55e', wickDownColor: '#ef4444',
    });

    const maSeries = chart.addSeries(LineSeries, {
      color: 'rgba(184,134,11,0.6)', lineWidth: 2, crosshairMarkerVisible: false,
    });

    marketAPI.getHistory('RELIANCE').then(r => {
      const data = r.data;
      candleSeries.setData(data);
      const maData = data.map((d: any, i: number) => {
        if (i < 7) return null;
        const avg = data.slice(i - 7, i).reduce((s: number, c: any) => s + c.close, 0) / 7;
        return { time: d.time, value: avg };
      }).filter(Boolean);
      maSeries.setData(maData);
      chart.timeScale().fitContent();
    }).catch(() => {});

    const onResize = () => chart.applyOptions({ width: el.clientWidth });
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); chart.remove(); chartInstRef.current = null; };
  }, []);

  // Anime.js animations
  useEffect(() => {
    if (headlineRef.current) {
      const lines = headlineRef.current.querySelectorAll('.auth-headline-line');
      anime({ targets: lines, translateY: [40, 0], opacity: [0, 1], delay: anime.stagger(150, { start: 200 }), easing: 'easeOutExpo', duration: 1000 });
    }
    if (chartRef.current) anime({ targets: chartRef.current, opacity: [0, 1], translateY: [30, 0], easing: 'easeOutExpo', duration: 1200, delay: 600 });
    if (ticker1Ref.current) anime({ targets: ticker1Ref.current, opacity: [0, 1], translateY: [20, 0], easing: 'easeOutExpo', duration: 800, delay: 1000 });
    if (ticker2Ref.current) anime({ targets: ticker2Ref.current, opacity: [0, 1], translateY: [20, 0], easing: 'easeOutExpo', duration: 800, delay: 1200 });
    if (cardRef.current) anime({ targets: cardRef.current, opacity: [0, 1], translateX: [30, 0], easing: 'easeOutExpo', duration: 1000, delay: 300 });
  }, []);

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-content">
          <div className="auth-logo">
            <div className="auth-logo-icon"><ChartIcon /></div>
            <span className="auth-logo-text">TradePilot</span>
          </div>
          <div ref={headlineRef} className="auth-headline">
            <div className="auth-headline-line" style={{ opacity: 0 }}>Trade smarter.</div>
            <div className="auth-headline-line highlight" style={{ opacity: 0 }}>Risk nothing.</div>
            <div className="auth-headline-line" style={{ opacity: 0 }}>Learn everything.</div>
          </div>
        </div>

        {/* Real Candlestick Chart */}
        <div className="auth-chart-container" ref={chartRef}>
          <div ref={lwChartRef} style={{ width: '100%', height: '100%' }} />
        </div>

        {/* Floating tickers */}
        <div ref={ticker1Ref} className="auth-ticker-card" style={{ bottom: 280, left: '55%' }}>
          <span className="auth-ticker-sym">TCS</span>
          <span className="auth-ticker-price">₹4,128.50</span>
          <span className="auth-ticker-chg neg">-0.42%</span>
        </div>
        <div ref={ticker2Ref} className="auth-ticker-card" style={{ bottom: 180, left: '25%' }}>
          <span className="auth-ticker-sym">RELIANCE</span>
          <span className="auth-ticker-price">₹2,912.30</span>
          <span className="auth-ticker-chg pos">+1.85%</span>
        </div>

        <div className="auth-footer">
          <span>Paper trading platform</span>
          <span className="auth-footer-dot" />
          <span>Real market data</span>
          <span className="auth-footer-dot" />
          <span>Indian & Global markets</span>
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card" ref={cardRef}>
          <div className="auth-card-title">Welcome back</div>
          <div className="auth-card-subtitle">Sign in to your TradePilot account</div>

          {error && <div className="auth-error">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-input-group">
              <span className="auth-input-icon"><MailIcon /></span>
              <input className="auth-input" type="email" placeholder="Email or Phone" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="auth-input-group">
              <span className="auth-input-icon"><LockIcon /></span>
              <input className="auth-input" type={showPw ? 'text' : 'password'} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
              <button type="button" className="auth-eye-btn" onClick={() => setShowPw(!showPw)}>
                {showPw ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>

            <div className="auth-options">
              <label className="auth-remember"><input type="checkbox" /> Remember me</label>
              <button type="button" className="auth-forgot">Forgot password?</button>
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="auth-divider"><span>Or continue with</span></div>

          <div className="auth-socials">
            <button className="auth-social-btn">
              <svg width="16" height="16" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
              Google
            </button>
            <button className="auth-social-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
              iOS
            </button>
            <button className="auth-social-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
              API
            </button>
          </div>

          <div className="auth-switch">
            Don't have an account? <Link to="/register">Sign up</Link>
          </div>

          <div className="auth-security">
            <ShieldIcon /> Bank-grade encryption · 2FA enabled
          </div>
        </div>
      </div>
    </div>
  );
}
