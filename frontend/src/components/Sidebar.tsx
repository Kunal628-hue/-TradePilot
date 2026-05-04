import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import { IconChart, IconActivity, IconShield, IconSearch, IconClipboard, IconNewspaper, IconBell, IconPlus, IconSparkle } from './Icons';
import './Sidebar.css';

const navItems = [
  { to: '/', label: 'Dashboard', icon: <IconChart size={18} /> },
  { to: '/trade', label: 'Trade', icon: <IconActivity size={18} /> },
  { to: '/portfolio', label: 'Portfolio', icon: <IconShield size={18} /> },
  { to: '/screener', label: 'Screener', icon: <IconSearch size={18} /> },
];

const navItems2 = [
  { to: '/orders', label: 'Orders', icon: <IconClipboard size={18} /> },
  { to: '/news', label: 'News', icon: <IconNewspaper size={18} /> },
  { to: '/alerts', label: 'Alerts', icon: <IconBell size={18} />, badge: true },
  { to: '/academy', label: 'Academy', icon: <IconSparkle size={18} />, badge: true },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { allPrices } = useSocket();
  const navigate = useNavigate();

  // Simple mock pulse logic based on socket updates
  const isVolatile = Object.values(allPrices).some((p: any) => Math.abs(p.changePercent) > 3);
  const pulseState = isVolatile ? 'Volatile' : 'Active';
  const pulseClass = isVolatile ? 'volatile' : 'active';

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sb-logo">
        <div className="sb-logo-mark">TP</div>
        <div className="sb-logo-text">
          <span className="sb-logo-name">TradePilot</span>
          <span className="sb-logo-tag">Terminal v1.0</span>
        </div>
      </div>

      {/* CTA */}
      <button className="sb-cta" onClick={() => navigate('/trade')}>
        <IconPlus size={16} /> New Trade
      </button>

      {/* Nav - Trading */}
      <nav className="sb-nav">
        <span className="sb-section-label">Trading</span>
        {navItems.map((item) => (
          <NavLink
            key={item.to} to={item.to} end={item.to === '/'}
            className={({ isActive }) => `sb-link ${isActive ? 'active' : ''}`}
          >
            <span className="sb-link-icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}

        <div className="sb-divider" />
        <span className="sb-section-label">Insights</span>

        {navItems2.map((item) => (
          <NavLink
            key={item.to} to={item.to}
            className={({ isActive }) => `sb-link ${isActive ? 'active' : ''}`}
          >
            <span className="sb-link-icon">{item.icon}</span>
            {item.label}
            {item.badge && item.label === 'Alerts' && <span className="sb-badge amber">3</span>}
            {item.badge && item.label === 'Academy' && <span className="sb-badge gold">New</span>}
          </NavLink>
        ))}
      </nav>

      {/* Market Status & Pulse */}
      <div className="sb-market-status">
        <div className="sb-market-dot" />
        <span className="sb-market-label">Market</span>
        <span className="sb-market-value">Open</span>
      </div>
      <div className={`sb-pulse-widget ${pulseClass}`}>
        <div className="sb-pulse-ring">
          <div className="sb-pulse-core" />
        </div>
        <div className="sb-pulse-info">
          <span className="sb-pulse-label">Pulse</span>
          <span className="sb-pulse-state">{pulseState}</span>
        </div>
      </div>

      {/* User */}
      <div className="sb-user">
        <div className="sb-user-info">
          <div className="sb-user-avatar">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="sb-user-name">{user?.name || 'User'}</div>
            <div className="sb-xp-wrap">
               <div className="sb-xp-bar"><div className="sb-xp-fill" style={{ width: `${((user?.xp || 0) % 1000) / 10}%` }} /></div>
               <span className="sb-xp-text">Lv.{user?.level || 1} • {user?.xp || 0} XP</span>
            </div>
          </div>
        </div>
        <button className="sb-logout" onClick={logout}>Sign Out</button>
      </div>
    </aside>
  );
}
