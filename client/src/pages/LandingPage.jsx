import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Menu,
  X,
  Layers,
  Car,
  Scissors,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { api } from '../api';
import { Badge, Button, Input, Skeleton, useToast } from '../components';
import './LandingPage.css';

const CURRENT_YEAR = new Date().getFullYear();

const CATEGORY_NOTES = {
  'Double-Sided Tape': 'High-tack acrylic and tissue transfer tapes for emblem, trim, and panel bonding.',
  'Masking Tape': 'Clean-removal crepe paper masking engineered for automotive paint booths and baking cycles.',
  'Foam Tape': 'Closed-cell PE and PU foam tapes for vibration damping, gap filling, and NVH sealing.',
  'VHB Tape': 'Structural viscoelastic bonding replacing mechanical rivets on exterior and interior trim.',
  'PET Tape': 'Thin high-tensile polyester film tapes for splicing, insulation, and thermal resistance.',
  'BOPP Tape': 'High-clarity and heavy-duty carton sealing tapes for Tier-1 logistics and dispatch.',
  'Electrical Tape': 'Flame-retardant PVC and harness tapes built for automotive wire loom bundling.',
  'Aluminium Foil Tape': 'Thermal shielding and conductive HVAC ducting tapes with aggressive acrylic adhesive.',
  'Cloth Tape': 'Abrasion-resistant woven harness and duct tapes for under-hood and cabin routing.',
  'Anti-Slip Tape': 'Silicon-carbide grit safety treads for plant floors, steps, and loading bays.',
};

export default function LandingPage() {
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [catsLoading, setCatsLoading] = useState(true);

  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    message: '',
    website: '', // honeypot
  });
  const [formErrors, setFormErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sentMessage, setSentMessage] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/api/products/categories')
      .then((res) => {
        if (active) setCategories(res.categories || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalActiveSkus = useMemo(
    () => categories.reduce((sum, c) => sum + (c.count || 0), 0),
    [categories]
  );

  async function handleEnquirySubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (form.message.trim().length < 5) {
      errs.message = 'Please enter at least 5 characters.';
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSending(true);
    setFormErrors({});
    setSentMessage('');
    try {
      const res = await api.post('/api/enquiries', form);
      setSentMessage(res.message || 'Thank you. Your enquiry has been received.');
      setForm({ name: '', company: '', email: '', phone: '', message: '', website: '' });
      toast.success('Enquiry submitted.');
    } catch (err) {
      setFormErrors(err.errors || {});
      toast.error(err.message || 'Could not submit enquiry.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="lp-page">
      <Helmet>
        <title>Motobond Industries | Industrial Adhesive Tapes & OEM Conversion</title>
        <meta
          name="description"
          content="Motobond Industries supplies precision-slit VHB, double-sided, masking, foam, and harness adhesive tapes for Automotive Tier 1 and Tier 2 manufacturers."
        />
      </Helmet>

      <header className="lp-nav">
        <div className="lp-nav-inner">
          <a href="#top" className="lp-brand">
            <span className="lp-brand-mark" aria-hidden="true">M</span>
            <span>Motobond Industries</span>
          </a>

          <nav className="lp-links" aria-label="Primary Navigation">
            <a href="#overview" className="lp-link">Overview</a>
            <a href="#categories" className="lp-link">Categories</a>
            <a href="#industries" className="lp-link">Industries</a>
            <a href="#capabilities" className="lp-link">Capabilities</a>
            <a href="#contact" className="lp-link">Contact</a>
          </nav>

          <div className="lp-nav-right">
            <Link to="/portals" className="lp-staff-link lp-staff-link-desktop">
              Staff login
            </Link>
            <button
              type="button"
              className="lp-mobile-toggle"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle site menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="lp-mobile-drawer" aria-label="Mobile Navigation">
            <a href="#overview" className="lp-link" onClick={() => setMenuOpen(false)}>Overview</a>
            <a href="#categories" className="lp-link" onClick={() => setMenuOpen(false)}>Categories</a>
            <a href="#industries" className="lp-link" onClick={() => setMenuOpen(false)}>Industries</a>
            <a href="#capabilities" className="lp-link" onClick={() => setMenuOpen(false)}>Capabilities</a>
            <a href="#contact" className="lp-link" onClick={() => setMenuOpen(false)}>Contact</a>
            <Link to="/portals" className="lp-link" onClick={() => setMenuOpen(false)}>Staff login</Link>
          </nav>
        )}
      </header>

      <section id="top" className="lp-hero">
        <div className="lp-container">
          <span className="lp-eyebrow">Industrial Tape Conversion & OEM Supply</span>
          <h1>Precision Adhesive Solutions Engineered for Automotive Manufacturing</h1>
          <p>
            Motobond Industries partners with Tier 1 and Tier 2 automotive suppliers for
            high-bond branding, trim mounting, wire-harnessing, and custom roll slitting with
            full roll-level batch traceability.
          </p>
          <div className="lp-hero-actions">
            <a href="#categories" className="ui-btn ui-btn-accent ui-btn-lg">
              Explore Product Categories
              <ArrowRight size={18} aria-hidden="true" />
            </a>
            <a href="#contact" className="ui-btn ui-btn-secondary ui-btn-lg">
              Request OEM Quote
            </a>
          </div>
        </div>
      </section>

      <section id="overview" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-header">
            <h2>Built for Continuous Plant Operations</h2>
            <p>
              From raw jumbo roll intake to custom width slitting and die-cut stickering,
              Motobond Industries maintains strict length reconciliation and quality control.
            </p>
          </div>
          <div className="lp-grid-4">
            <div className="lp-stat">
              <div className="lp-stat-num">{catsLoading ? '...' : totalActiveSkus}</div>
              <div className="lp-stat-label">Active Industrial Tape SKUs</div>
            </div>
            <div className="lp-stat">
              <div className="lp-stat-num">{catsLoading ? '...' : categories.length}</div>
              <div className="lp-stat-label">Specialized Tape Categories</div>
            </div>
            <div className="lp-stat">
              <div className="lp-stat-num">9 mm – 100 mm</div>
              <div className="lp-stat-label">Precision Slitting Widths</div>
            </div>
            <div className="lp-stat">
              <div className="lp-stat-num">100%</div>
              <div className="lp-stat-label">Roll-Level Ledger Traceability</div>
            </div>
          </div>
        </div>
      </section>

      <section id="categories" className="lp-section lp-section-muted">
        <div className="lp-container">
          <div className="lp-section-header">
            <h2>Product Categories</h2>
            <p>Live catalog categories currently stocked and converted by Motobond Industries.</p>
          </div>

          {catsLoading ? (
            <div className="lp-grid-3">
              <Skeleton height="130px" />
              <Skeleton height="130px" />
              <Skeleton height="130px" />
            </div>
          ) : (
            <div className="lp-grid-3">
              {categories.map((cat) => (
                <article key={cat.name} className="lp-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <Layers size={20} color="var(--color-accent)" aria-hidden="true" />
                    <Badge variant="primary">{cat.count} SKUs</Badge>
                  </div>
                  <h3>{cat.name}</h3>
                  <p>
                    {CATEGORY_NOTES[cat.name] ||
                      'Precision industrial tape series engineered for OEM assembly and conversion.'}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="industries" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-header">
            <h2>Industries Served</h2>
            <p>
              Trusted by Automotive Tier 1 and Tier 2 OEM plants for high-reliability branding,
              stickering, and structural bonding.
            </p>
          </div>
          <div className="lp-grid-3">
            <article className="lp-card">
              <Car size={22} color="var(--color-primary)" aria-hidden="true" />
              <h3>Automotive Tier 1 & Tier 2 Branding</h3>
              <p>
                Die-cut VHB and double-sided acrylic carrier tapes for exterior emblems, body side
                moldings, badges, and interior decorative bezels.
              </p>
            </article>
            <article className="lp-card">
              <ShieldCheck size={22} color="var(--color-primary)" aria-hidden="true" />
              <h3>Stickering, NVH & Harnessing</h3>
              <p>
                Clean-edge masking, foam damping strips, and flame-retardant cloth/PVC tapes for
                wire harnesses, rattle elimination, and paint-shop masking.
              </p>
            </article>
            <article className="lp-card">
              <Scissors size={22} color="var(--color-primary)" aria-hidden="true" />
              <h3>EV Battery, HVAC & Industrial Packaging</h3>
              <p>
                Thermally stable PET and aluminium foil tapes alongside high-tensile BOPP cartons
                sealing lines for just-in-time OEM dispatch.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section id="capabilities" className="lp-section lp-section-muted">
        <div className="lp-container">
          <div className="lp-section-header">
            <h2>Converting & Quality Capabilities</h2>
            <p>End-to-end roll conversion backed by strict inventory accounting.</p>
          </div>
          <div className="lp-grid-4">
            <div className="lp-card">
              <h3>Custom Slitting</h3>
              <p>Tight-tolerance slitting from jumbo masters down to 9 mm–100 mm production rolls.</p>
            </div>
            <div className="lp-card">
              <h3>Roll ID Traceability</h3>
              <p>Every received roll carries a unique ID tracking cuts, adjustments, and vendor lot.</p>
            </div>
            <div className="lp-card">
              <h3>Vendor QA Intake</h3>
              <p>Consistent thickness, backing liner, and unit-cost verification on every receipt.</p>
            </div>
            <div className="lp-card">
              <h3>Just-in-Time Stocking</h3>
              <p>Automated min-stock thresholds prevent production line stoppages on critical SKUs.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="contact" className="lp-section">
        <div className="lp-container" style={{ maxWidth: '720px' }}>
          <div className="lp-section-header">
            <h2>Request Samples or Technical Specs</h2>
            <p>Send your tape width, thickness, or Tier-1/Tier-2 application requirements.</p>
          </div>

          {sentMessage && (
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-success-bg)',
                color: 'var(--color-success)',
                marginBottom: 'var(--space-3)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={18} />
              <span>{sentMessage}</span>
            </div>
          )}

          <form
            onSubmit={handleEnquirySubmit}
            className="lp-card"
            style={{ position: 'relative' }}
            noValidate
          >
            <div className="lp-honeypot" aria-hidden="true">
              <label htmlFor="lp-website">Website</label>
              <input
                id="lp-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-2)' }}>
              <Input
                label="Full Name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                error={formErrors.name}
              />
              <Input
                label="Company (Optional)"
                value={form.company}
                onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
              />
              <Input
                label="Work Email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                error={formErrors.email}
              />
              <Input
                label="Phone (Optional)"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>

            <div className="ui-field">
              <label className="ui-label" htmlFor="lp-message">
                Requirements
              </label>
              <textarea
                id="lp-message"
                rows={4}
                className={`ui-control ${formErrors.message ? 'ui-control-error' : ''}`}
                placeholder="Tell us about tape category, width, thickness, or monthly volume..."
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              />
              {formErrors.message && <span className="ui-error-text">{formErrors.message}</span>}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" variant="accent" size="lg" loading={sending}>
                Submit Enquiry
              </Button>
            </div>
          </form>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div>
            <strong>Motobond Industries</strong>
            <div style={{ fontSize: '0.85rem', opacity: 0.85 }}>
              Industrial Adhesive Tapes & Roll Conversion · © {CURRENT_YEAR} Motobond Industries
            </div>
          </div>
          <section className="lp-footer-portals" aria-label="Staff Portals">
            <h3 className="lp-footer-heading">Staff Portals</h3>
            <div className="lp-portal-links">
              <Link to="/employee">Employee Portal</Link>
              <Link to="/admin">Admin Portal</Link>
              <Link to="/portals">Portal Directory</Link>
            </div>
          </section>
        </div>
      </footer>
    </div>
  );
}
