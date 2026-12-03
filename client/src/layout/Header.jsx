import React from 'react';
import './Header.css';

export default function Header({ onMenuToggle }) {
  return (
    <header className="header">
      <button className="menu-btn" onClick={onMenuToggle} aria-label="Toggle navigation">
        ☰
      </button>
      <h1 className="logo">Motobond Industries</h1>
    </header>
  );
}
