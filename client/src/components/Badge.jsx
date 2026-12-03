import React from 'react';
import './components.css';

export function Badge({ children, variant = 'default', className = '' }) {
  return (
    <span className={`ui-badge ui-badge-${variant} ${className}`}>
      {children}
    </span>
  );
}

export default Badge;
