import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

type MarketRegion = 'All' | 'Indian' | 'US' | 'Global' | 'Crypto';

interface MarketFilterCtx {
  region: MarketRegion;
  setRegion: (r: MarketRegion) => void;
  exchangesFor: (r: MarketRegion) => string[];
  matchesRegion: (exchange: string) => boolean;
}

const EXCHANGE_MAP: Record<MarketRegion, string[]> = {
  All: [],
  Indian: ['NSE', 'BSE'],
  US: ['NASDAQ', 'NYSE'],
  Global: ['LSE', 'TSE', 'HKEX'],
  Crypto: ['CRYPTO'],
};

const MarketContext = createContext<MarketFilterCtx | null>(null);

export function MarketProvider({ children }: { children: ReactNode }) {
  const [region, setRegion] = useState<MarketRegion>('All');

  const exchangesFor = (r: MarketRegion) => EXCHANGE_MAP[r];

  const matchesRegion = (exchange: string): boolean => {
    if (region === 'All') return true;
    return EXCHANGE_MAP[region].includes(exchange);
  };

  return (
    <MarketContext.Provider value={{ region, setRegion, exchangesFor, matchesRegion }}>
      {children}
    </MarketContext.Provider>
  );
}

export function useMarketFilter() {
  const ctx = useContext(MarketContext);
  if (!ctx) throw new Error('useMarketFilter must be inside MarketProvider');
  return ctx;
}
