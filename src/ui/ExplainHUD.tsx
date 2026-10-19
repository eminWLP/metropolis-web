import { useState, useEffect } from 'preact/hooks';
import type { JSX } from 'preact';
import './Explain.css';

const METRIC_FACTORS: Record<string, string[]> = {
  'speed': ['Speed level', 'Current velocity', 'Set speed via SET_SPEED command'],
  'road': ['Road type (sokak/cadde)', 'Length in cells', 'Ghost cost and reason'],
  'zone': ['Zone type (fill/marquee/paint)', 'Area in cells', 'Eligibility for building'],
};

const ExplainHUD = (): JSX.Element => {
  const [showExplain, setShowExplain] = useState(false);
  const [activeMetric, setActiveMetric] = useState<string>('');

  const toggleExplain = (metric: string) => {
    setActiveMetric(metric);
    setShowExplain(true);
  };

  useEffect(() => {
    if (!showExplain) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.explain-panel')) {
        setShowExplain(false);
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [showExplain]);

  return (
    <div className="hud-container">
      <div className="hud-metrics">
        <div onClick={() => toggleExplain('speed')}>Speed</div>
        <div onClick={() => toggleExplain('road')}>Road</div>
        <div onClick={() => toggleExplain('zone')}>Zone</div>
      </div>

      {showExplain && (
        <div className="explain-panel" role="status">
          <strong>{activeMetric}</strong>
          <ul>{(METRIC_FACTORS[activeMetric] ?? []).map((factor) => <li key={factor}>{factor}</li>)}</ul>
        </div>
      )}
    </div>
  );
};

export default ExplainHUD;
