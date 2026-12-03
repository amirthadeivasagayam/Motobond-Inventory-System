import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import './components.css';

export function SearchSelect({
  label,
  options = [],
  value,
  onChange,
  placeholder = 'Search...',
  error,
  disabled = false,
}) {
  const id = useId();
  const wrapRef = useRef(null);
  const selected = useMemo(
    () => options.find((o) => String(o.value) === String(value)) || null,
    [options, value]
  );

  const [searchText, setSearchText] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setSearchText('');
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const displayValue = open ? searchText : selected ? selected.label : '';

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) {
      return options.slice(0, 50);
    }
    return options
      .filter(
        (o) =>
          o.label.toLowerCase().includes(q) ||
          (o.sublabel && o.sublabel.toLowerCase().includes(q))
      )
      .slice(0, 50);
  }, [options, searchText]);

  return (
    <div className="ui-field ui-searchselect" ref={wrapRef}>
      {label && (
        <label className="ui-label" htmlFor={id}>
          {label}
        </label>
      )}
      <div style={{ display: 'flex', gap: '4px' }}>
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          className={`ui-control ${error ? 'ui-control-error' : ''}`}
          placeholder={placeholder}
          value={displayValue}
          disabled={disabled}
          onFocus={() => {
            setSearchText('');
            setOpen(true);
          }}
          onChange={(e) => {
            setSearchText(e.target.value);
            setOpen(true);
            if (!e.target.value && value) {
              onChange('');
            }
          }}
        />
        {value && !disabled && (
          <button
            type="button"
            className="ui-btn ui-btn-secondary"
            aria-label={`Clear ${label || 'selection'}`}
            onClick={() => {
              setSearchText('');
              onChange('');
              setOpen(true);
            }}
          >
            Clear
          </button>
        )}
      </div>

      {open && !disabled && (
        <div className="ui-searchselect-dropdown" role="listbox">
          {filtered.length === 0 ? (
            <div style={{ padding: '12px', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
              No matching options
            </div>
          ) : (
            filtered.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={String(opt.value) === String(value)}
                className={`ui-searchselect-option ${
                  String(opt.value) === String(value) ? 'ui-searchselect-option-selected' : ''
                }`}
                onClick={() => {
                  onChange(opt.value, opt);
                  setSearchText('');
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {opt.sublabel && <span className="ui-searchselect-sub">{opt.sublabel}</span>}
              </button>
            ))
          )}
        </div>
      )}
      {error && <span className="ui-error-text">{error}</span>}
    </div>
  );
}

export default SearchSelect;
