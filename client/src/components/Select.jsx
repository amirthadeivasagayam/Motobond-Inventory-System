import React, { useId } from 'react';
import './components.css';

export function Select({
  label,
  options = [],
  placeholder,
  error,
  helpText,
  id: providedId,
  className = '',
  children,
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
      <select
        id={id}
        className={`ui-control ${error ? 'ui-control-error' : ''}`}
        aria-invalid={Boolean(error)}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
      {error && <span className="ui-error-text">{error}</span>}
      {!error && helpText && <span className="ui-help-text">{helpText}</span>}
    </div>
  );
}

export default Select;
