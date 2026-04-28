import { useMarketFilter } from '../context/MarketContext';
import './MarketToggle.css';

const REGIONS = [
  { id: 'All', label: 'All', flag: '⊕' },
  { id: 'Indian', label: 'IN', flag: 'NSE' },
  { id: 'US', label: 'US', flag: 'NYSE' },
  { id: 'Global', label: 'Global', flag: 'LSE' },
  { id: 'Crypto', label: 'Crypto', flag: 'BTC' },
] as const;

export default function MarketToggle() {
  const { region, setRegion } = useMarketFilter();

  return (
    <div className="market-toggle-bar">
      {REGIONS.map(r => (
        <button
          key={r.id}
          className={`market-toggle-btn ${region === r.id ? 'active' : ''}`}
          onClick={() => setRegion(r.id as any)}
        >
          <span className="market-toggle-flag">{r.flag}</span>
          {r.label}
        </button>
      ))}
    </div>
  );
}
