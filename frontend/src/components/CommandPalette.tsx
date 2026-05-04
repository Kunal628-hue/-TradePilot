import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconSearch, IconActivity, IconShield, IconSparkle, IconClipboard, IconNewspaper, IconBell } from './Icons';
import './CommandPalette.css';

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const actions = [
    { id: 'dash', title: 'Dashboard', icon: <IconActivity size={16} />, action: () => navigate('/') },
    { id: 'trade_aapl', title: 'Trade AAPL', icon: <IconSparkle size={16} />, action: () => navigate('/trade?symbol=AAPL') },
    { id: 'trade_reliance', title: 'Trade RELIANCE', icon: <IconSparkle size={16} />, action: () => navigate('/trade?symbol=RELIANCE') },
    { id: 'port', title: 'Portfolio & Tax P&L', icon: <IconShield size={16} />, action: () => navigate('/portfolio') },
    { id: 'acad', title: 'Trading Academy', icon: <IconSparkle size={16} />, action: () => navigate('/academy') },
    { id: 'news', title: 'News & Earnings Summaries', icon: <IconNewspaper size={16} />, action: () => navigate('/news') },
    { id: 'orders', title: 'Orders & History', icon: <IconClipboard size={16} />, action: () => navigate('/orders') },
    { id: 'alerts', title: 'Alerts', icon: <IconBell size={16} />, action: () => navigate('/alerts') },
  ];

  const filtered = actions.filter(a => a.title.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsOpen((open) => !open);
      }
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setActiveIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => Math.min(prev + 1, filtered.length - 1));
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => Math.max(prev - 1, 0));
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[activeIndex]) {
        filtered[activeIndex].action();
        setIsOpen(false);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="cmd-overlay" onClick={() => setIsOpen(false)}>
      <div className="cmd-palette" onClick={e => e.stopPropagation()}>
        <div className="cmd-header">
          <IconSearch size={18} color="#8a8d93" />
          <input 
            ref={inputRef}
            placeholder="Search commands, stocks, or pages..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <div className="cmd-esc">ESC</div>
        </div>
        <div className="cmd-list">
          {filtered.length === 0 ? (
            <div className="cmd-empty">No results found.</div>
          ) : (
            filtered.map((item, i) => (
              <div 
                key={item.id} 
                className={`cmd-item ${i === activeIndex ? 'active' : ''}`}
                onClick={() => { item.action(); setIsOpen(false); }}
                onMouseEnter={() => setActiveIndex(i)}
              >
                <div className="cmd-item-icon">{item.icon}</div>
                <div className="cmd-item-title">{item.title}</div>
                <div className="cmd-item-arrow">↵</div>
              </div>
            ))
          )}
        </div>
        <div className="cmd-footer">
          <span><span className="cmd-key">↑</span><span className="cmd-key">↓</span> to navigate</span>
          <span><span className="cmd-key">↵</span> to select</span>
        </div>
      </div>
    </div>
  );
}
