import React from 'react';
import './components.css';

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="ui-empty">
      {icon && <div style={{ color: 'var(--color-text-muted)' }}>{icon}</div>}
      <h3 className="ui-empty-title">{title}</h3>
      {description && <p className="ui-empty-desc">{description}</p>}
      {action && <div>{action}</div>}
    </div>
  );
}

export default EmptyState;
