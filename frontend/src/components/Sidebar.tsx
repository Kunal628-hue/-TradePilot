import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconChart, IconActivity, IconShield, IconSearch, IconClipboard, IconNewspaper, IconBell, IconPlus } from './Icons';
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
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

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
            {item.badge && <span className="sb-badge amber">3</span>}
          </NavLink>
        ))}
      </nav>

      {/* Market Status */}
      <div className="sb-market-status">
        <div className="sb-market-dot" />
        <span className="sb-market-label">Market</span>
        <span className="sb-market-value">Open</span>
      </div>

      {/* User */}
      <div className="sb-user">
        <div className="sb-user-info">
          <div className="sb-user-avatar">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="sb-user-name">{user?.name || 'User'}</div>
            <div className="sb-user-email">{user?.email || ''}</div>
          </div>
        </div>
        <button className="sb-logout" onClick={logout}>Sign Out</button>
      </div>
    </aside>
  );
}
