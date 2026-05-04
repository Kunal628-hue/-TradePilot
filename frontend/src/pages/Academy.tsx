import { useState, useEffect, useRef } from 'react';
import { createChart, ColorType, LineSeries } from 'lightweight-charts';
import { useAuth } from '../context/AuthContext';
import { portfolioAPI } from '../utils/api';
import { IconSparkle, IconTarget, IconCheck, IconShield, IconActivity, IconChart } from '../components/Icons';
import './Academy.css';

export default function Academy() {
  const { user } = useAuth();

  const missions = user?.missions || [];
  const unlocked = user?.unlockedFeatures || [];

  const [portfolio, setPortfolio] = useState<any>(null);
  const [chartPeriod, setChartPeriod] = useState('1M');
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<any>(null);

  useEffect(() => {
    portfolioAPI.get().then(res => setPortfolio(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!chartRef.current || !portfolio) return;
    if (chartInstance.current) { chartInstance.current.remove(); chartInstance.current = null; }

    const chart = createChart(chartRef.current, {
      width: chartRef.current.clientWidth,
      height: 240,
      layout: { background: { type: ColorType.Solid, color: '#0c0e12' }, textColor: '#555860' },
      grid: { vertLines: { color: '#141618' }, horzLines: { color: '#141618' } },
      crosshair: { mode: 0 },
      timeScale: { borderColor: '#1e2024', timeVisible: false },
      rightPriceScale: { borderColor: '#1e2024' },
    });
    chartInstance.current = chart;

    const series = chart.addSeries(LineSeries, {
      color: '#d4a017',
      lineWidth: 2,
      crosshairMarkerVisible: true,
      crosshairMarkerRadius: 4,
      crosshairMarkerBackgroundColor: '#d4a017',
    });

    const periodDays: Record<string, number> = { '1D': 1, '1W': 7, '1M': 30, '3M': 90, '1Y': 365, ALL: 730 };
    const days = periodDays[chartPeriod] || 30;
    const dataPoints: { time: string; value: number }[] = [];
    const totalValue = portfolio.totalValue || 100000;
    const initialVal = portfolio.initialCash || 100000;
    const now = Date.now();

    for (let i = days; i >= 0; i--) {
      const date = new Date(now - i * 86400000);
      if (date.getDay() === 0 || date.getDay() === 6) continue;
      const progress = 1 - (i / days);
      const noise = (Math.random() - 0.45) * totalValue * 0.008;
      const value = initialVal + (totalValue - initialVal) * progress + noise;
      dataPoints.push({ time: date.toISOString().split('T')[0], value: Math.max(value, initialVal * 0.9) });
    }

    series.setData(dataPoints);
    chart.timeScale().fitContent();

    const handleResize = () => chart.applyOptions({ width: chartRef.current!.clientWidth });
    window.addEventListener('resize', handleResize);
    return () => { window.removeEventListener('resize', handleResize); chart.remove(); chartInstance.current = null; };
  }, [portfolio, chartPeriod]);

  return (
    <div className="academy-page">
      <div className="academy-header">
        <div>
          <h1>Trading Academy</h1>
          <p>Level up your skills and unlock advanced instruments.</p>
        </div>
        <div className="academy-stats">
          <div className="acad-stat">
            <span className="acad-stat-label">Current XP</span>
            <span className="acad-stat-value">{user?.xp || 0}</span>
          </div>
          <div className="acad-stat">
            <span className="acad-stat-label">Level</span>
            <span className="acad-stat-value">{user?.level || 1}</span>
          </div>
        </div>
      </div>

      <div className="academy-chart-section">
        <div className="dash-chart-header">
          <span className="section-title" style={{ marginBottom: 0 }}><IconChart size={18} color="#d4a017" /> Performance Growth</span>
          <div className="dash-time-tabs">
            {['1D', '1W', '1M', '3M', '1Y', 'ALL'].map(p => (
              <button key={p} className={`dash-time-tab ${chartPeriod === p ? 'active' : ''}`} onClick={() => setChartPeriod(p)}>{p}</button>
            ))}
          </div>
        </div>
        <div className="dash-chart-container" ref={chartRef} style={{ marginTop: 16, borderRadius: 12, overflow: 'hidden', border: '1px solid #1e2024' }} />
      </div>

      <div className="academy-grid">
        {/* Missions Section */}
        <div className="academy-section">
          <h2 className="section-title"><IconTarget size={18} color="#d4a017" /> Active Missions</h2>
          <div className="missions-list">
            {missions.map((m: any) => (
              <div key={m.id} className={`mission-card ${m.status.toLowerCase()}`}>
                <div className="mission-info">
                  <div className="mission-title">{m.title}</div>
                  <p className="mission-desc">{m.desc}</p>
                  <div className="mission-progress-wrap">
                    <div className="mission-bar">
                      <div className="mission-fill" style={{ width: `${(m.progress / m.target) * 100}%` }} />
                    </div>
                    <span className="mission-pct">{m.progress}/{m.target}</span>
                  </div>
                </div>
                <div className="mission-reward">
                  <IconSparkle size={14} color="#d4a017" />
                  <span>+{m.reward} XP</span>
                </div>
                {m.status === 'COMPLETED' && <div className="mission-check"><IconCheck size={16} /></div>}
              </div>
            ))}
          </div>
        </div>

        {/* Feature Unlock / Skill Tree */}
        <div className="academy-section">
          <h2 className="section-title"><IconShield size={18} color="#d4a017" /> Instrument Unlocks</h2>
          <div className="skill-tree">
            <div className={`skill-node ${unlocked.includes('STOCKS') ? 'unlocked' : ''}`}>
              <div className="node-icon"><IconActivity size={20} /></div>
              <div className="node-label">Stocks & ETFs</div>
              <div className="node-status">Always Unlocked</div>
            </div>
            <div className="skill-connector active" />
            <div className={`skill-node ${unlocked.includes('OPTIONS') ? 'unlocked' : 'locked'}`}>
              <div className="node-icon"><IconTarget size={20} /></div>
              <div className="node-label">Options & Futures</div>
              <div className="node-status">{unlocked.includes('OPTIONS') ? 'Unlocked' : 'Locked (Complete SL Mission)'}</div>
            </div>
            <div className="skill-connector" />
            <div className="skill-node locked">
              <div className="node-icon"><IconSparkle size={20} /></div>
              <div className="node-label">Advanced Crypto</div>
              <div className="node-status">Locked (Level 5)</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
