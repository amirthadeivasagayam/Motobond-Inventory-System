import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, ArrowRight, ClipboardList, Shield } from 'lucide-react';
import './LandingPage.css';

export default function PortalsPage() {
  return (
    <div className="lp-page">
      <Helmet>
        <title>Staff Portals | Motobond Industries</title>
        <meta
          name="description"
          content="Internal staff access to Motobond Industries Employee and Admin inventory portals."
        />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <header className="lp-nav">
        <div className="lp-nav-inner">
          <Link to="/" className="lp-brand">
            <span className="lp-brand-mark" aria-hidden="true">M</span>
            <span>Motobond Industries</span>
          </Link>

          <Link to="/" className="lp-staff-link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to website</span>
          </Link>
        </div>
      </header>

      <main className="lp-section lp-section-muted" style={{ flex: 1 }}>
        <div className="lp-container" style={{ maxWidth: '920px' }}>
          <div className="lp-section-header">
            <span
              style={{
                display: 'inline-block',
                fontSize: '0.8125rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--color-accent)',
                marginBottom: '8px',
              }}
            >
              Internal Operations
            </span>
            <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(1.6rem, 3.5vw, 2.25rem)', color: 'var(--color-primary)' }}>
              Motobond Staff Portals
            </h1>
            <p>
              Select an operations portal below. No sign-in required for shop-floor or admin access.
            </p>
          </div>

          <div className="lp-portals-grid">
            <article className="lp-card lp-portal-card">
              <div className="lp-portal-card-head">
                <ClipboardList size={24} color="var(--color-accent)" aria-hidden="true" />
                <h2>Employee Portal</h2>
              </div>
              <p>Shop-floor roll handling and stock movement operations.</p>
              <ul className="lp-portal-features">
                <li>View stock</li>
                <li>Add stock</li>
                <li>Cut stock</li>
                <li>History</li>
              </ul>
              <div style={{ marginTop: 'auto', paddingTop: '8px' }}>
                <Link to="/employee" className="ui-btn ui-btn-accent" style={{ width: '100%' }}>
                  Open Employee Portal
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>

            <article className="lp-card lp-portal-card">
              <div className="lp-portal-card-head">
                <Shield size={24} color="var(--color-primary)" aria-hidden="true" />
                <h2>Admin Portal</h2>
              </div>
              <p>Inventory analytics, catalog control, vendor procurement, and roll audits.</p>
              <ul className="lp-portal-features">
                <li>Dashboard</li>
                <li>Products</li>
                <li>Vendors</li>
                <li>Alerts</li>
                <li>Rolls</li>
              </ul>
              <div style={{ marginTop: 'auto', paddingTop: '8px' }}>
                <Link to="/admin" className="ui-btn ui-btn-primary" style={{ width: '100%' }}>
                  Open Admin Portal
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </main>
    </div>
  );
}
