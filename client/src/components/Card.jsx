import React from 'react';
import './components.css';

export function Card({ children, className = '' }) {
  return <section className={`ui-card ${className}`}>{children}</section>;
}

export function CardHeader({ children, className = '' }) {
  return <div className={`ui-card-header ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = '' }) {
  return <h3 className={`ui-card-title ${className}`}>{children}</h3>;
}

export function CardBody({ children, className = '' }) {
  return <div className={`ui-card-body ${className}`}>{children}</div>;
}

export default Card;
