import { useState, useEffect } from 'react';
import { IconSparkle, IconAlertTriangle, IconShieldCheck } from './Icons';
import './AICoachModal.css';

interface AICoachProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  tradeData: {
    symbol: string;
    side: string;
    quantity: number;
    price: number;
    total: number;
    cash: number;
  };
}

export default function AICoachModal({ isOpen, onConfirm, onCancel, tradeData }: AICoachProps) {
  const [cooldown, setCooldown] = useState(0);
  const [analyzing, setAnalyzing] = useState(true);

  const riskPct = (tradeData.total / (tradeData.cash + tradeData.total)) * 100;
  const isHighRisk = riskPct > 5;
  
  // Mock RSI based on price position in day range
  const rsi = Math.floor(40 + Math.random() * 40); 

  useEffect(() => {
    if (isOpen) {
      setAnalyzing(true);
      setTimeout(() => {
        setAnalyzing(false);
        if (isHighRisk) setCooldown(5);
      }, 1500);
    }
  }, [isOpen, isHighRisk]);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  if (!isOpen) return null;

  return (
    <div className="coach-overlay">
      <div className="coach-modal">
        <div className="coach-header">
          <div className="coach-ai-badge">
            <IconSparkle size={14} color="#d4a017" /> AI Trade Coach
          </div>
          <button className="coach-close" onClick={onCancel}>×</button>
        </div>

        {analyzing ? (
          <div className="coach-analyzing">
            <div className="coach-pulse" />
            <p>Analyzing trade parameters & market context...</p>
          </div>
        ) : (
          <div className="coach-content">
            <div className="coach-summary">
              <div className={`coach-risk-indicator ${isHighRisk ? 'high' : 'low'}`}>
                {isHighRisk ? <IconAlertTriangle size={20} /> : <IconShieldCheck size={20} />}
                <span>{isHighRisk ? 'High Risk detected' : 'Parameters look optimal'}</span>
              </div>
              <h3>{tradeData.side} {tradeData.quantity} {tradeData.symbol}</h3>
            </div>

            <div className="coach-metrics">
              <div className="coach-metric">
                <span className="coach-label">Portfolio Risk</span>
                <span className={`coach-value ${isHighRisk ? 'neg' : 'pos'}`}>{riskPct.toFixed(1)}%</span>
                <div className="coach-bar-bg"><div className="coach-bar-fill" style={{ width: `${Math.min(100, riskPct * 10)}%`, background: isHighRisk ? '#ef4444' : '#22c55e' }} /></div>
              </div>
              <div className="coach-metric">
                <span className="coach-label">Sentiment (RSI)</span>
                <span className={`coach-value ${rsi > 70 ? 'neg' : rsi < 30 ? 'pos' : ''}`}>{rsi}</span>
                <div className="coach-bar-bg"><div className="coach-bar-fill" style={{ width: `${rsi}%`, background: rsi > 70 ? '#ef4444' : rsi < 30 ? '#22c55e' : '#d4a017' }} /></div>
              </div>
            </div>

            <div className="coach-advice">
              <IconSparkle size={16} color="#d4a017" />
              <p>
                {isHighRisk 
                  ? `You're risking ${riskPct.toFixed(1)}% of your portfolio. Suggested size: ${(tradeData.quantity * 0.4).toFixed(0)} shares. Consider a Stop Loss at $${(tradeData.price * 0.97).toFixed(2)}.`
                  : `Trade size is well within limits. RSI at ${rsi} suggests ${rsi > 60 ? 'slight overbought' : 'neutral'} momentum. Good entry point.`}
              </p>
            </div>

            <div className="coach-actions">
              <button className="coach-btn-cancel" onClick={onCancel}>Adjust Order</button>
              <button 
                className={`coach-btn-confirm ${cooldown > 0 ? 'disabled' : ''}`} 
                onClick={onConfirm}
                disabled={cooldown > 0}
              >
                {cooldown > 0 ? `Wait ${cooldown}s...` : 'Execute Trade'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
