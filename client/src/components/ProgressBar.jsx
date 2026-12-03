import React from 'react';
import './components.css';

export function ProgressBar({ value = 0, max = 100, label }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0;
  const tone = pct === 0 ? 'empty' : pct <= 25 ? 'low' : 'ok';

  return (
    <div className="ui-progress-wrap">
      {label && (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem' }}>
          <span>{label}</span>
          <span style={{ color: 'var(--color-text-muted)' }}>{pct}%</span>
        </div>
      )}
      <div
        className="ui-progress-track"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div className={`ui-progress-fill ui-progress-${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default ProgressBar;
