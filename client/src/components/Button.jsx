import React from 'react';
import './components.css';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
  className = '',
  onClick,
  ...rest
}) {
  const classes = [
    'ui-btn',
    `ui-btn-${variant}`,
    size !== 'md' ? `ui-btn-${size}` : '',
    disabled || loading ? 'ui-btn-disabled' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      onClick={onClick}
      {...rest}
    >
      {loading ? 'Working...' : children}
    </button>
  );
}

export default Button;
