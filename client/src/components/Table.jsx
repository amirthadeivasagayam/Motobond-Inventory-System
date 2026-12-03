import React from 'react';
import './components.css';

export function Table({
  columns = [],
  data = [],
  keyField = '_id',
  onRowClick,
  emptyMessage = 'No records found.',
}) {
  if (!data || data.length === 0) {
    return (
      <div className="ui-empty">
        <p className="ui-empty-desc" style={{ margin: 0 }}>
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="ui-table-wrap ui-table-desktop">
        <table className="ui-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} style={col.thStyle}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => (
              <tr
                key={row[keyField] ?? idx}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                style={onRowClick ? { cursor: 'pointer' } : undefined}
              >
                {columns.map((col) => (
                  <td key={col.key} style={col.tdStyle}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ui-table-cards">
        {data.map((row, idx) => (
          <div
            key={row[keyField] ?? idx}
            className="ui-table-card"
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            style={onRowClick ? { cursor: 'pointer' } : undefined}
          >
            {columns.map((col) => (
              <div key={col.key} className="ui-table-card-row">
                <span className="ui-table-card-label">{col.label}</span>
                <span style={{ textAlign: 'right' }}>
                  {col.render ? col.render(row) : row[col.key]}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

export default Table;
