import React, { useId } from 'react';
import './components.css';

export function Input({
  label,
  error,
  helpText,
  id: providedId,
  className = '',
  ...rest
}) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <div className={`ui-field ${className}`}>
      {label && (
        <label className="ui-label" htmlFor={id}>
          {label}
        </label>
      )}
      <input
        id={id}
        className={`ui-control ${error ? 'ui-control-error' : ''}`}
        aria-invalid={Boolean(error)}
        {...rest}
      />
      {error && <span className="ui-error-text">{error}</span>}
      {!error && helpText && <span className="ui-help-text">{helpText}</span>}
    </div>
  );
}

export default Input;
