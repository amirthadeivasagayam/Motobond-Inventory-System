import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

export default function NotFoundPage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-4)',
        textAlign: 'center',
        backgroundColor: 'var(--color-bg)',
      }}
    >
      <Helmet>
        <title>Page Not Found | Motobond Industries</title>
        <meta name="description" content="The requested page could not be found on Motobond Industries." />
        <meta name="robots" content="noindex" />
      </Helmet>
      <span
        style={{
          fontSize: '0.875rem',
          fontWeight: 700,
          color: 'var(--color-accent)',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
        }}
      >
        404 — Not Found
      </span>
      <h1 style={{ margin: '8px 0', fontSize: '2rem', color: 'var(--color-primary)' }}>
        Page not found
      </h1>
      <p style={{ margin: '0 0 24px', color: 'var(--color-text-muted)', maxWidth: '440px' }}>
        The URL you entered does not match an active page on Motobond Industries.
      </p>
      <Link to="/" className="ui-btn ui-btn-primary">
        Return to Home
      </Link>
    </main>
  );
}
