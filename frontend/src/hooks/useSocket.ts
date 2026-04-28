import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5001';

interface PriceData {
  symbol: string;
  price: number;
  bid: number;
  ask: number;
  change: number;
  changePercent: number;
  volume: number;
  dayHigh: number;
  dayLow: number;
  prevClose: number;
  timestamp: number;
}

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [allPrices, setAllPrices] = useState<Record<string, PriceData>>({});

  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('all_prices', (prices: Record<string, PriceData>) => {
      setAllPrices(prices);
    });

    return () => { socket.disconnect(); };
  }, []);

  const subscribe = useCallback((symbols: string[]) => {
    socketRef.current?.emit('subscribe', symbols);
  }, []);

  const unsubscribe = useCallback((symbols: string[]) => {
    socketRef.current?.emit('unsubscribe', symbols);
  }, []);

  return { connected, allPrices, subscribe, unsubscribe, socket: socketRef.current };
}
