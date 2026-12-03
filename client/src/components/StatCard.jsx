import React from 'react';
import './components.css';

export function StatCard({ title, value, subtitle, icon, className = '' }) {
  return (
    <div className={`ui-stat-card ${className}`}>
      <div className="ui-stat-top">
        <span>{title}</span>
        {icon && <span aria-hidden="true">{icon}</span>}
      </div>
      <div className="ui-stat-value">{value}</div>
      {subtitle && <div className="ui-stat-sub">{subtitle}</div>}
    </div>
  );
}

export default StatCard;
