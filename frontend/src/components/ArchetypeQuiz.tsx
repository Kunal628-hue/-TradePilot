import { useState } from 'react';
import { IconTrendUp, IconTarget, IconHourglass, IconArrowRight, IconSparkle } from './Icons';
import './ArchetypeQuiz.css';

const archetypes = [
  {
    id: 'momentum',
    name: 'Momentum Hunter',
    icon: <IconTrendUp size={24} />,
    desc: 'You thrive on speed and ride the waves of fast-moving trends.',
    traits: ['Aggressive', 'High Volume', 'Trend-following'],
  },
  {
    id: 'value',
    name: 'Value Patient',
    icon: <IconHourglass size={24} />,
    desc: 'You seek undervalued gems and have the patience to wait for them to shine.',
    traits: ['Fundamental', 'Long-term', 'Disciplined'],
  },
  {
    id: 'sniper',
    name: 'Breakout Sniper',
    icon: <IconTarget size={24} />,
    desc: 'You wait for the perfect technical setup and strike with precision.',
    traits: ['Technical', 'Precise', 'Selective'],
  },
];

const questions = [
  {
    text: "When a stock jumps 5% in 10 minutes, what's your first instinct?",
    options: [
      { text: "Buy immediately, it's taking off!", archetype: 'momentum' },
      { text: "Wait for a pullback to a key level.", archetype: 'sniper' },
      { text: "Check if it's overvalued now.", archetype: 'value' },
    ],
  },
  {
    text: "How long do you typically plan to hold a position?",
    options: [
      { text: "A few hours to a day.", archetype: 'momentum' },
      { text: "A few days to weeks.", archetype: 'sniper' },
      { text: "Months or until the thesis changes.", archetype: 'value' },
    ],
  },
  {
    text: "What matters most to you in a trade?",
    options: [
      { text: "Price action and volume.", archetype: 'momentum' },
      { text: "Support/Resistance and chart patterns.", archetype: 'sniper' },
      { text: "Revenue growth and PE ratios.", archetype: 'value' },
    ],
  },
];

export default function ArchetypeQuiz({ onComplete }: { onComplete: (archetype: string) => void }) {
  const [step, setStep] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>({ momentum: 0, value: 0, sniper: 0 });
  const [result, setResult] = useState<any>(null);

  const handleOption = (archetype: string) => {
    const newScores = { ...scores, [archetype]: scores[archetype] + 1 };
    setScores(newScores);

    if (step < questions.length - 1) {
      setStep(step + 1);
    } else {
      // Calculate winner
      const winnerId = Object.keys(newScores).reduce((a, b) => newScores[a] > newScores[b] ? a : b);
      const arch = archetypes.find(a => a.id === winnerId);
      setResult(arch);
    }
  };

  if (result) {
    return (
      <div className="quiz-result-card">
        <div className="quiz-result-icon">{result.icon}</div>
        <div className="quiz-result-sparkle"><IconSparkle size={16} color="#d4a017" /> Your Archetype</div>
        <h2>{result.name}</h2>
        <p>{result.desc}</p>
        <div className="quiz-traits">
          {result.traits.map((t: string) => <span key={t} className="quiz-trait-tag">{t}</span>)}
        </div>
        <button className="quiz-finish-btn" onClick={() => onComplete(result.id)}>
          Enter Terminal <IconArrowRight size={16} />
        </button>
      </div>
    );
  }

  const q = questions[step];
  const progress = ((step + 1) / questions.length) * 100;

  return (
    <div className="quiz-card">
      <div className="quiz-progress-bar">
        <div className="quiz-progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <div className="quiz-step">Step {step + 1} of {questions.length}</div>
      <h3 className="quiz-question">{q.text}</h3>
      <div className="quiz-options">
        {q.options.map((opt, i) => (
          <button key={i} className="quiz-option-btn" onClick={() => handleOption(opt.archetype)}>
            {opt.text}
          </button>
        ))}
      </div>
    </div>
  );
}
