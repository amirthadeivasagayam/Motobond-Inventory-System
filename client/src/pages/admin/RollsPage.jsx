import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../../api';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  ProgressBar,
  Table,
  useToast,
} from '../../components';

const STATUS_BADGES = {
  available: 'success',
  damaged: 'danger',
  empty: 'default',
};

const TYPE_VARIANTS = {
  receipt: 'success',
  cut: 'primary',
  adjustment: 'warning',
  damage: 'danger',
};

export default function RollsPage() {
  const toast = useToast();
  const [rollQuery, setRollQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [rollData, setRollData] = useState(null);
  const [transactions, setTransactions] = useState([]);

  const [damageOpen, setDamageOpen] = useState(false);
  const [damageReason, setDamageReason] = useState('');
  const [damageBy, setDamageBy] = useState('');
  const [damageError, setDamageError] = useState('');
  const [damaging, setDamaging] = useState(false);

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustLength, setAdjustLength] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustBy, setAdjustBy] = useState('');
  const [adjustErrors, setAdjustErrors] = useState({});
  const [adjusting, setAdjusting] = useState(false);

  async function lookupRoll(idToFetch) {
    const cleaned = String(idToFetch || rollQuery).trim().toUpperCase();
    if (!cleaned) {
      setLookupError('Enter a Roll ID such as R-000001.');
      return;
    }
    setSearching(true);
    setLookupError('');
    try {
      const res = await api.get(`/api/rolls/lookup/${encodeURIComponent(cleaned)}`);
      setRollData(res.roll);
      setTransactions(res.transactions || []);
    } catch (err) {
      setRollData(null);
      setTransactions([]);
      setLookupError(err.message || 'Roll not found.');
    } finally {
      setSearching(false);
    }
  }

  async function handleDamageSubmit(e) {
    e.preventDefault();
    if (!damageReason.trim()) {
      setDamageError('Reason is required.');
      return;
    }
    setDamaging(true);
    setDamageError('');
    try {
      const res = await api.post(`/api/rolls/${rollData.rollId}/damage`, {
        reason: damageReason.trim(),
        performedBy: damageBy.trim() || undefined,
        portal: 'admin',
      });
      toast.success(res.message || 'Roll marked as damaged.');
      setDamageOpen(false);
      setDamageReason('');
      await lookupRoll(rollData.rollId);
      window.dispatchEvent(new Event('motobond:refresh-alerts'));
    } catch (err) {
      setDamageError(err.message || 'Failed to mark roll damaged.');
      toast.error(err.message || 'Failed to mark roll damaged.');
    } finally {
      setDamaging(false);
    }
  }

  async function handleAdjustSubmit(e) {
    e.preventDefault();
    const errs = {};
    const parsed = Number(adjustLength);
    if (adjustLength === '' || !Number.isFinite(parsed) || parsed < 0) {
      errs.newLength = 'Enter a length >= 0.';
    }
    if (!adjustReason.trim()) {
      errs.reason = 'Reason is required.';
    }
    if (Object.keys(errs).length > 0) {
      setAdjustErrors(errs);
      return;
    }

    setAdjusting(true);
    setAdjustErrors({});
    try {
      const res = await api.post(`/api/rolls/${rollData.rollId}/adjust`, {
        newLength: parsed,
        reason: adjustReason.trim(),
        performedBy: adjustBy.trim() || undefined,
        portal: 'admin',
      });
      toast.success(res.message || 'Roll adjusted.');
      setAdjustOpen(false);
      setAdjustReason('');
      await lookupRoll(rollData.rollId);
      window.dispatchEvent(new Event('motobond:refresh-alerts'));
    } catch (err) {
      setAdjustErrors(err.errors || {});
      toast.error(err.message || 'Failed to adjust roll.');
    } finally {
      setAdjusting(false);
    }
  }

  const historyCols = [
    {
      key: 'createdAt',
      label: 'Date',
      render: (t) => new Date(t.createdAt).toLocaleString(),
    },
    {
      key: 'type',
      label: 'Type',
      render: (t) => <Badge variant={TYPE_VARIANTS[t.type] || 'default'}>{t.type}</Badge>,
    },
    {
      key: 'length',
      label: 'Length',
      render: (t) => `${t.length ?? 0} m`,
    },
    {
      key: 'beforeAfter',
      label: 'Before → After',
      render: (t) =>
        t.lengthBefore != null
          ? `${t.lengthBefore} m → ${t.lengthAfter ?? t.balanceAfter ?? 0} m`
          : '—',
    },
    {
      key: 'performedBy',
      label: 'Performed By',
      render: (t) => [t.performedBy, t.portal].filter(Boolean).join(' · ') || '—',
    },
    { key: 'note', label: 'Note', render: (t) => t.note || '—' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--color-primary)' }}>
          Roll Management
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          Look up any roll by Roll ID to inspect history, adjust remaining length, or mark damaged.
        </p>
      </div>

      <Card>
        <CardBody>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookupRoll();
            }}
            style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-end', flexWrap: 'wrap' }}
          >
            <div style={{ flex: '1 1 240px' }}>
              <Input
                label="Roll ID"
                placeholder="e.g. R-000001"
                value={rollQuery}
                onChange={(e) => setRollQuery(e.target.value)}
                error={lookupError}
              />
            </div>
            <Button type="submit" variant="primary" loading={searching}>
              <Search size={16} aria-hidden="true" />
              Lookup Roll
            </Button>
          </form>
        </CardBody>
      </Card>

      {!rollData ? (
        <EmptyState
          icon={<Search size={36} />}
          title="Search for a roll"
          description="Enter a roll ID like R-000001 above to manage its status or view its audit trail."
        />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{rollData.rollId}</span> —{' '}
                {rollData.product?.name} ({rollData.product?.sku})
              </CardTitle>
              <Badge variant={STATUS_BADGES[rollData.status] || 'default'}>
                {rollData.status}
              </Badge>
            </CardHeader>
            <CardBody>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 'var(--space-2)' }}>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Vendor</div>
                    <strong>{rollData.vendor?.name || '—'}</strong>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Original Length</div>
                    <strong>{rollData.originalLength} m</strong>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Remaining Length</div>
                    <strong>{rollData.remainingLength} m</strong>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Unit Cost</div>
                    <strong>₹{rollData.unitCost ?? rollData.product?.purchasePrice ?? 0}/m</strong>
                  </div>
                </div>

                <ProgressBar
                  value={rollData.remainingLength}
                  max={rollData.originalLength}
                  label={`${rollData.remainingLength} m / ${rollData.originalLength} m`}
                />

                <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                  <Button
                    variant="primary"
                    disabled={rollData.status === 'damaged'}
                    onClick={() => {
                      setAdjustLength(String(rollData.remainingLength));
                      setAdjustReason('');
                      setAdjustErrors({});
                      setAdjustOpen(true);
                    }}
                  >
                    Adjust Length
                  </Button>
                  <Button
                    variant="danger"
                    disabled={rollData.status !== 'available'}
                    onClick={() => {
                      setDamageReason('');
                      setDamageError('');
                      setDamageOpen(true);
                    }}
                  >
                    Mark Damaged
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Roll Transaction History ({transactions.length})</CardTitle>
            </CardHeader>
            <CardBody>
              <Table columns={historyCols} data={transactions} emptyMessage="No history for this roll." />
            </CardBody>
          </Card>
        </>
      )}

      <Modal
        open={damageOpen}
        onClose={() => setDamageOpen(false)}
        title={`Mark ${rollData?.rollId} Damaged`}
      >
        <form onSubmit={handleDamageSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Damaged rolls are excluded from available inventory totals and cannot be cut.
          </p>
          <Input
            label="Damage Reason (Required)"
            placeholder="e.g. Water damage during transport"
            value={damageReason}
            onChange={(e) => setDamageReason(e.target.value)}
            error={damageError}
          />
          <Input
            label="Performed By (Optional)"
            placeholder="e.g. Admin Supervisor"
            value={damageBy}
            onChange={(e) => setDamageBy(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
            <Button variant="secondary" onClick={() => setDamageOpen(false)} disabled={damaging}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={damaging}>
              Confirm Damaged
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title={`Adjust Length for ${rollData?.rollId}`}
      >
        <form onSubmit={handleAdjustSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <Input
            label="New Remaining Length (m)"
            type="number"
            min="0"
            step="0.01"
            value={adjustLength}
            onChange={(e) => setAdjustLength(e.target.value)}
            error={adjustErrors.newLength}
            helpText="Setting length to 0 will automatically mark the roll empty."
          />
          <Input
            label="Adjustment Reason (Required)"
            placeholder="e.g. Physical audit count correction"
            value={adjustReason}
            onChange={(e) => setAdjustReason(e.target.value)}
            error={adjustErrors.reason}
          />
          <Input
            label="Performed By (Optional)"
            placeholder="e.g. Inventory Auditor"
            value={adjustBy}
            onChange={(e) => setAdjustBy(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
            <Button variant="secondary" onClick={() => setAdjustOpen(false)} disabled={adjusting}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" loading={adjusting}>
              Save Adjustment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
