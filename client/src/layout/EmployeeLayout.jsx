import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Menu, X, Package, PlusCircle, Scissors, History } from 'lucide-react';
import './Layouts.css';

const NAV_ITEMS = [
  { to: '/employee', label: 'Inventory', icon: Package, end: true },
  { to: '/employee/receive', label: 'Add Stock', icon: PlusCircle },
  { to: '/employee/cut', label: 'Cut Stock', icon: Scissors },
  { to: '/employee/history', label: 'Stock History', icon: History },
];

export default function EmployeeLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="portal-shell">
      <Helmet>
        <title>Employee Portal | Motobond Industries</title>
        <meta name="description" content="Motobond Industries shop-floor inventory, stock receiving, roll cutting, and ledger history." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <header className="portal-header">
        <div className="portal-header-left">
          <button
            type="button"
            className="portal-menu-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link to="/" className="portal-brand">
            <span>Motobond Industries</span>
            <span className="portal-tag">Employee</span>
          </Link>
        </div>

        <nav className="emp-topnav" aria-label="Employee Portal">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `emp-nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="portal-header-actions portal-header-hide-mobile">
          <Link to="/" className="portal-header-link">
            Back to website
          </Link>
        </div>
      </header>

      {menuOpen && (
        <nav className="emp-mobile-menu" aria-label="Mobile Employee Navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `emp-nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
          <Link
            to="/"
            className="emp-nav-link"
            onClick={() => setMenuOpen(false)}
          >
            Back to website
          </Link>
        </nav>
      )}

      <main className="emp-main">
        <div className="emp-container">{children || <Outlet />}</div>
      </main>
    </div>
  );
}
