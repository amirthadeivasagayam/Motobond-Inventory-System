import React from 'react';
import './components.css';

export function Skeleton({ width = '100%', height = '16px', count = 1, gap = '8px' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ui-skeleton" style={{ width, height }} aria-hidden="true" />
      ))}
    </div>
  );
}

export default Skeleton;
