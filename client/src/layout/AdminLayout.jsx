import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Menu,
  X,
  LayoutDashboard,
  AlertTriangle,
  Tags,
  Truck,
  Disc,
  Package,
  PlusCircle,
  Scissors,
  History,
} from 'lucide-react';
import { api } from '../api';
import { Badge } from '../components';
import './Layouts.css';

export default function AdminLayout({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lowStockCount, setLowStockCount] = useState(0);
  const location = useLocation();

  useEffect(() => {
    let active = true;
    async function loadCount() {
      try {
        const data = await api.get('/api/dashboard');
        if (active) setLowStockCount(data.lowStockCount || 0);
      } catch {
        // Non-fatal in layout header
      }
    }
    loadCount();
    const handler = () => loadCount();
    window.addEventListener('motobond:refresh-alerts', handler);
    return () => {
      active = false;
      window.removeEventListener('motobond:refresh-alerts', handler);
    };
  }, [location.pathname]);

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <div className="portal-shell">
      <Helmet>
        <title>Admin Portal | Motobond Industries</title>
        <meta name="description" content="Motobond Industries administrative inventory dashboard, products, vendors, alerts, and roll management." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <header className="portal-header">
        <div className="portal-header-left">
          <button
            type="button"
            className="portal-menu-btn"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label="Toggle admin sidebar"
            aria-expanded={drawerOpen}
          >
            {drawerOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link to="/" className="portal-brand">
            <span>Motobond Industries</span>
            <span className="portal-tag">Admin</span>
          </Link>
        </div>

        <div className="portal-header-actions">
          <Link to="/" className="portal-header-link">
            Back to website
          </Link>
        </div>
      </header>

      <div className="admin-body">
        <div
          className={`admin-backdrop ${drawerOpen ? 'open' : ''}`}
          onClick={closeDrawer}
          aria-hidden="true"
        />

        <aside className={`admin-sidebar ${drawerOpen ? 'open' : ''}`} aria-label="Admin Sidebar">
          <div className="admin-sidebar-section" style={{ marginTop: 0 }}>
            Administration
          </div>
          <NavLink
            to="/admin"
            end
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeDrawer}
          >
            <span className="admin-nav-label">
              <LayoutDashboard size={18} aria-hidden="true" />
              <span>Dashboard</span>
            </span>
          </NavLink>

          <NavLink
            to="/admin/alerts"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeDrawer}
          >
            <span className="admin-nav-label">
              <AlertTriangle size={18} aria-hidden="true" />
              <span>Low-Stock Alerts</span>
            </span>
            {lowStockCount > 0 && (
              <Badge variant="danger">{lowStockCount}</Badge>
            )}
          </NavLink>

          <NavLink
            to="/admin/products"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeDrawer}
          >
            <span className="admin-nav-label">
              <Tags size={18} aria-hidden="true" />
              <span>Products</span>
            </span>
          </NavLink>

          <NavLink
            to="/admin/vendors"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeDrawer}
          >
            <span className="admin-nav-label">
              <Truck size={18} aria-hidden="true" />
              <span>Vendors</span>
            </span>
          </NavLink>

          <NavLink
            to="/admin/rolls"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeDrawer}
          >
            <span className="admin-nav-label">
              <Disc size={18} aria-hidden="true" />
              <span>Roll Management</span>
            </span>
          </NavLink>

          <div className="admin-sidebar-section">Stock Operations</div>

          <NavLink
            to="/admin/inventory"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeDrawer}
          >
            <span className="admin-nav-label">
              <Package size={18} aria-hidden="true" />
              <span>Inventory</span>
            </span>
          </NavLink>

          <NavLink
            to="/admin/receive"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeDrawer}
          >
            <span className="admin-nav-label">
              <PlusCircle size={18} aria-hidden="true" />
              <span>Add Stock</span>
            </span>
          </NavLink>

          <NavLink
            to="/admin/cut"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeDrawer}
          >
            <span className="admin-nav-label">
              <Scissors size={18} aria-hidden="true" />
              <span>Cut Stock</span>
            </span>
          </NavLink>

          <NavLink
            to="/admin/history"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeDrawer}
          >
            <span className="admin-nav-label">
              <History size={18} aria-hidden="true" />
              <span>Stock History</span>
            </span>
          </NavLink>
        </aside>

        <main className="admin-main">
          <div className="admin-container">{children || <Outlet />}</div>
        </main>
      </div>
    </div>
  );
}
