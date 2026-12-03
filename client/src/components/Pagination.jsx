import React from 'react';
import { Button } from './Button';
import './components.css';

export function Pagination({ page = 1, totalPages = 1, total = 0, onPageChange }) {
  if (totalPages <= 1 && total === 0) return null;

  return (
    <div className="ui-pagination">
      <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
        Page {page} of {Math.max(totalPages, 1)} ({total} total)
      </span>
      <div className="ui-pagination-controls">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export default Pagination;
