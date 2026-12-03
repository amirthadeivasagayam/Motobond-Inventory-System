import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../../api';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Input,
  SearchSelect,
  Skeleton,
  useToast,
} from '../../components';

export default function ReceiveStockPage() {
  const toast = useToast();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isAdmin = location.pathname.startsWith('/admin');
  const portal = isAdmin ? 'admin' : 'employee';

  const [products, setProducts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loadingLists, setLoadingLists] = useState(true);

  const [productId, setProductId] = useState(searchParams.get('productId') || '');
  const [vendorId, setVendorId] = useState('');
  const [rollCount, setRollCount] = useState('1');
  const [lengthPerRoll, setLengthPerRoll] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [performedBy, setPerformedBy] = useState('');
  const [note, setNote] = useState('');

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/api/products?isActive=true&limit=500'),
      api.get('/api/vendors?limit=500'),
    ])
      .then(([prodRes, vendRes]) => {
        if (!active) return;
        const prodList = prodRes.products || [];
        setProducts(prodList);
        setVendors(vendRes.vendors || []);

        const preId = searchParams.get('productId');
        if (preId) {
          const found = prodList.find((p) => p._id === preId);
          if (found) {
            setLengthPerRoll(String(found.standardRollLength));
            setPurchasePrice(String(found.purchasePrice));
          }
        }
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load products or vendors.');
      })
      .finally(() => {
        if (active) setLoadingLists(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams, toast]);

  const productOptions = useMemo(
    () =>
      products.map((p) => ({
        value: p._id,
        label: `${p.name} (${p.sku})`,
        sublabel: `${p.category} · Std ${p.standardRollLength} m · ₹${p.purchasePrice}/m`,
        product: p,
      })),
    [products]
  );

  const vendorOptions = useMemo(
    () =>
      vendors.map((v) => ({
        value: v._id,
        label: v.name,
        sublabel: [v.contactPerson, v.phone].filter(Boolean).join(' · '),
      })),
    [vendors]
  );

  const totalMetres = useMemo(() => {
    const c = Number(rollCount);
    const l = Number(lengthPerRoll);
    if (!Number.isFinite(c) || !Number.isFinite(l) || c <= 0 || l <= 0) return 0;
    return Math.round(c * l * 100) / 100;
  }, [rollCount, lengthPerRoll]);

  const totalCost = useMemo(() => {
    const p = Number(purchasePrice);
    if (!Number.isFinite(p) || p < 0) return 0;
    return Math.round(totalMetres * p * 100) / 100;
  }, [totalMetres, purchasePrice]);

  function handleProductChange(id, option) {
    setProductId(id);
    setResult(null);
    if (option?.product) {
      setLengthPerRoll(String(option.product.standardRollLength));
      setPurchasePrice(String(option.product.purchasePrice));
    }
    setErrors((prev) => ({ ...prev, productId: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = {};
    if (!productId) nextErrors.productId = 'Select an active product.';
    if (!vendorId) nextErrors.vendorId = 'Select a vendor.';
    const c = Number(rollCount);
    if (!Number.isInteger(c) || c < 1) nextErrors.rollCount = 'Enter a whole number >= 1.';
    const l = Number(lengthPerRoll);
    if (!Number.isFinite(l) || l <= 0) nextErrors.lengthPerRoll = 'Enter a positive length.';
    const price = Number(purchasePrice);
    if (purchasePrice === '' || !Number.isFinite(price) || price < 0) {
      nextErrors.purchasePrice = 'Enter a non-negative price.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const res = await api.post('/api/stock/receive', {
        productId,
        vendorId,
        rollCount: c,
        lengthPerRoll: l,
        purchasePrice: price,
        referenceNumber: referenceNumber.trim() || undefined,
        performedBy: performedBy.trim() || undefined,
        note: note.trim() || undefined,
        portal,
      });
      setResult(res);
      toast.success(res.message || 'Stock received successfully.');
      window.dispatchEvent(new Event('motobond:refresh-alerts'));
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message || 'Failed to receive stock.');
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setResult(null);
    setRollCount('1');
    setReferenceNumber('');
    setNote('');
  }

  if (loadingLists) {
    return (
      <Card>
        <CardBody>
          <Skeleton count={6} height="40px" />
        </CardBody>
      </Card>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--color-primary)' }}>
          Add Stock (Receive Rolls)
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          Register incoming tape rolls from a vendor and log receipt ledger entries.
        </p>
      </div>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--color-success)' }}>
                <CheckCircle2 size={20} />
                {result.message}
              </span>
            </CardTitle>
          </CardHeader>
          <CardBody>
            <p style={{ marginTop: 0, color: 'var(--color-text-muted)' }}>
              Generated Roll IDs:
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: 'var(--space-3)' }}>
              {(result.rolls || []).map((r) => (
                <Badge key={r.rollId} variant="primary">
                  {r.rollId} ({r.originalLength} m)
                </Badge>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Button variant="accent" onClick={resetForm}>
                Receive Another Batch
              </Button>
              <Link to={isAdmin ? '/admin/inventory' : '/employee'} className="ui-btn ui-btn-secondary">
                Back to Inventory
              </Link>
            </div>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Receipt Details</CardTitle>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--space-3)' }}>
              <SearchSelect
                label="Product (Active Only)"
                placeholder="Search by product name or SKU..."
                options={productOptions}
                value={productId}
                onChange={handleProductChange}
                error={errors.productId}
              />
              <SearchSelect
                label="Vendor"
                placeholder="Search vendor..."
                options={vendorOptions}
                value={vendorId}
                onChange={(id) => {
                  setVendorId(id);
                  setErrors((prev) => ({ ...prev, vendorId: undefined }));
                }}
                error={errors.vendorId}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-3)' }}>
              <Input
                label="Rolls Count"
                type="number"
                min="1"
                step="1"
                value={rollCount}
                onChange={(e) => setRollCount(e.target.value)}
                error={errors.rollCount}
              />
              <Input
                label="Length per Roll (m)"
                type="number"
                min="0.01"
                step="0.01"
                value={lengthPerRoll}
                onChange={(e) => setLengthPerRoll(e.target.value)}
                error={errors.lengthPerRoll}
              />
              <Input
                label="Purchase Price (INR / m)"
                type="number"
                min="0"
                step="0.01"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                error={errors.purchasePrice}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-3)' }}>
              <Input
                label="Invoice Number"
                placeholder="e.g. INV-2026-041"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
              />
              <Input
                label="Performed By (Employee Name)"
                placeholder="e.g. Ramesh Kumar"
                value={performedBy}
                onChange={(e) => setPerformedBy(e.target.value)}
              />
              <Input
                label="Note (Optional)"
                placeholder="Batch or rack note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div
              style={{
                padding: 'var(--space-3)',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-primary-light)',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 'var(--space-2)',
              }}
            >
              <div>
                <span style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>Total Metres: </span>
                <strong style={{ color: 'var(--color-primary)', fontSize: '1.125rem' }}>
                  {totalMetres} m
                </strong>
              </div>
              <div>
                <span style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>Total Receipt Cost: </span>
                <strong style={{ color: 'var(--color-primary)', fontSize: '1.125rem' }}>
                  ₹{totalCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </strong>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" variant="accent" size="lg" loading={submitting}>
                Receive Stock
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
