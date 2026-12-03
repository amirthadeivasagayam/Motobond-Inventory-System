import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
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
  ProgressBar,
  SearchSelect,
  Select,
  Skeleton,
  useToast,
} from '../../components';

export default function CutStockPage() {
  const toast = useToast();
  const location = useLocation();
  const portal = location.pathname.startsWith('/admin') ? 'admin' : 'employee';

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [productId, setProductId] = useState('');
  const [rolls, setRolls] = useState([]);
  const [loadingRolls, setLoadingRolls] = useState(false);

  const [rollId, setRollId] = useState('');
  const [length, setLength] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [performedBy, setPerformedBy] = useState('');
  const [note, setNote] = useState('');

  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastCut, setLastCut] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/api/products?isActive=true&limit=500')
      .then((res) => {
        if (active) setProducts(res.products || []);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load products.');
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  async function loadRollsForProduct(prodId) {
    if (!prodId) {
      setRolls([]);
      setRollId('');
      return;
    }
    setLoadingRolls(true);
    try {
      const res = await api.get(`/api/rolls?productId=${prodId}&status=available&limit=200`);
      const list = res.rolls || [];
      setRolls(list);
      setRollId(list.length > 0 ? list[0].rollId : '');
    } catch (err) {
      toast.error(err.message || 'Failed to load rolls.');
    } finally {
      setLoadingRolls(false);
    }
  }

  const productOptions = useMemo(
    () =>
      products.map((p) => ({
        value: p._id,
        label: `${p.name} (${p.sku})`,
        sublabel: p.category,
      })),
    [products]
  );

  const selectedRoll = useMemo(
    () => rolls.find((r) => r.rollId === rollId) || null,
    [rolls, rollId]
  );

  const parsedCut = Number(length);
  const currentRemaining = selectedRoll ? selectedRoll.remainingLength : 0;
  const afterCut = useMemo(() => {
    if (!selectedRoll || length === '' || !Number.isFinite(parsedCut)) return null;
    return Math.round((currentRemaining - parsedCut) * 1000) / 1000;
  }, [selectedRoll, length, parsedCut, currentRemaining]);

  const clientValidationError = useMemo(() => {
    if (!selectedRoll || length === '') return '';
    if (!Number.isFinite(parsedCut) || parsedCut <= 0) {
      return 'Cut length must be greater than 0.';
    }
    if (parsedCut > currentRemaining) {
      return `Cannot cut ${parsedCut} m: only ${currentRemaining} m remaining on ${selectedRoll.rollId}.`;
    }
    return '';
  }, [selectedRoll, length, parsedCut, currentRemaining]);

  const canSubmit =
    Boolean(productId) &&
    Boolean(selectedRoll) &&
    length !== '' &&
    !clientValidationError &&
    !submitting;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setServerError('');
    setLastCut(null);
    try {
      const res = await api.post('/api/stock/cut', {
        rollId: selectedRoll.rollId,
        length: parsedCut,
        referenceNumber: referenceNumber.trim() || undefined,
        performedBy: performedBy.trim() || undefined,
        note: note.trim() || undefined,
        portal,
      });
      setLastCut(res);
      setLength('');
      toast.success(res.message || 'Cut recorded.');
      window.dispatchEvent(new Event('motobond:refresh-alerts'));
      await loadRollsForProduct(productId);
    } catch (err) {
      setServerError(err.message || 'Cut failed.');
      toast.error(err.message || 'Cut failed.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingProducts) {
    return (
      <Card>
        <CardBody>
          <Skeleton count={5} height="40px" />
        </CardBody>
      </Card>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--color-primary)' }}>
          Cut Stock
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          Select a product and available roll, then deduct cut metres atomically.
        </p>
      </div>

      {lastCut && (
        <Card>
          <CardBody>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <CheckCircle2 size={20} color="var(--color-success)" />
              <strong>{lastCut.message}</strong>
              <Badge variant={lastCut.roll?.status === 'empty' ? 'warning' : 'success'}>
                Remaining: {lastCut.roll?.remainingLength} m ({lastCut.roll?.status})
              </Badge>
            </div>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Cut Operation</CardTitle>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--space-3)' }}>
              <SearchSelect
                label="1. Select Product"
                placeholder="Search product name or SKU..."
                options={productOptions}
                value={productId}
                onChange={(id) => {
                  setProductId(id);
                  setServerError('');
                  setLastCut(null);
                  loadRollsForProduct(id);
                }}
              />

              <Select
                label="2. Select Available Roll"
                placeholder={
                  !productId
                    ? 'Select a product first'
                    : loadingRolls
                    ? 'Loading rolls...'
                    : rolls.length === 0
                    ? 'No available rolls'
                    : 'Choose roll'
                }
                value={rollId}
                disabled={!productId || loadingRolls || rolls.length === 0}
                options={rolls.map((r) => ({
                  value: r.rollId,
                  label: `${r.rollId} — ${r.remainingLength} m / ${r.originalLength} m`,
                }))}
                onChange={(e) => {
                  setRollId(e.target.value);
                  setServerError('');
                }}
              />
            </div>

            {selectedRoll && (
              <div
                style={{
                  padding: 'var(--space-3)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--color-primary-light)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <span>
                    Selected Roll: <strong>{selectedRoll.rollId}</strong>
                  </span>
                  <span>
                    Remaining: <strong>{currentRemaining} m</strong>
                    {afterCut !== null && afterCut >= 0 && (
                      <>
                        {' '}
                        → After Cut: <strong>{afterCut} m</strong>
                        {afterCut === 0 && ' (will become empty)'}
                      </>
                    )}
                  </span>
                </div>
                <ProgressBar
                  value={afterCut !== null && afterCut >= 0 ? afterCut : currentRemaining}
                  max={selectedRoll.originalLength}
                />
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-3)' }}>
              <Input
                label="3. Cut Length (m)"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="e.g. 35"
                value={length}
                disabled={!selectedRoll}
                onChange={(e) => {
                  setLength(e.target.value);
                  setServerError('');
                }}
                error={clientValidationError || serverError}
              />
              <Input
                label="Job Number (Optional)"
                placeholder="e.g. JOB-2026-118"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
              />
              <Input
                label="Employee Name (Optional)"
                placeholder="e.g. Suresh"
                value={performedBy}
                onChange={(e) => setPerformedBy(e.target.value)}
              />
            </div>

            <Input
              label="Note (Optional)"
              placeholder="Optional cutting note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" variant="accent" size="lg" disabled={!canSubmit} loading={submitting}>
                Confirm Cut
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
