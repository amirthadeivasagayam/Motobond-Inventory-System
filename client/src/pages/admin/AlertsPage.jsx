import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { api } from '../../api';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  Input,
  Select,
  Skeleton,
  Table,
  useToast,
} from '../../components';

const SEVERITY_BADGES = {
  out: { variant: 'danger', label: 'Out of Stock' },
  critical: { variant: 'danger', label: 'Critical (<50%)' },
  low: { variant: 'warning', label: 'Low Stock' },
};

export default function AlertsPage() {
  const toast = useToast();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [minStockVal, setMinStockVal] = useState('');
  const [savingId, setSavingId] = useState(null);

  async function loadAlerts() {
    try {
      const res = await api.get('/api/dashboard');
      setAlerts(res.lowStockProducts || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load low-stock alerts.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    api
      .get('/api/dashboard')
      .then((res) => {
        if (active) setAlerts(res.lowStockProducts || []);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load low-stock alerts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const filtered = useMemo(() => {
    if (!severityFilter) return alerts;
    return alerts.filter((a) => a.severity === severityFilter);
  }, [alerts, severityFilter]);

  async function saveMinStock(productId) {
    const val = Number(minStockVal);
    if (minStockVal === '' || !Number.isFinite(val) || val < 0) {
      toast.error('minStock must be a non-negative number.');
      return;
    }
    setSavingId(productId);
    try {
      await api.put(`/api/products/${productId}`, { minStock: val });
      toast.success('Minimum stock threshold updated.');
      setEditingId(null);
      await loadAlerts();
      window.dispatchEvent(new Event('motobond:refresh-alerts'));
    } catch (err) {
      toast.error(err.message || 'Failed to update minStock.');
    } finally {
      setSavingId(null);
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Product',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--color-primary)' }}>{r.name}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            {r.sku} · {r.category}
          </div>
        </div>
      ),
    },
    {
      key: 'availableRollCount',
      label: 'Rolls',
      render: (r) => r.availableRollCount,
    },
    {
      key: 'totalRemainingMetres',
      label: 'Remaining',
      render: (r) => <strong>{r.totalRemainingMetres} m</strong>,
    },
    {
      key: 'minStock',
      label: 'Min Stock (m)',
      render: (r) =>
        editingId === r._id ? (
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <Input
              type="number"
              min="0"
              step="1"
              aria-label={`Edit minStock for ${r.sku}`}
              value={minStockVal}
              onChange={(e) => setMinStockVal(e.target.value)}
            />
            <Button
              size="sm"
              variant="primary"
              loading={savingId === r._id}
              onClick={() => saveMinStock(r._id)}
            >
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
              Cancel
            </Button>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span>{r.minStock} m</span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setEditingId(r._id);
                setMinStockVal(String(r.minStock));
              }}
            >
              Edit
            </Button>
          </div>
        ),
    },
    {
      key: 'severity',
      label: 'Severity',
      render: (r) => {
        const meta = SEVERITY_BADGES[r.severity] || SEVERITY_BADGES.low;
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'action',
      label: 'Replenish',
      render: (r) => (
        <Link to={`/admin/receive?productId=${r._id}`} className="ui-btn ui-btn-accent ui-btn-sm">
          Add Stock
        </Link>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--color-primary)' }}>
            Low-Stock Alerts
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Products below minimum threshold, grouped by severity with inline min-stock editing.
          </p>
        </div>
        <div style={{ minWidth: '200px' }}>
          <Select
            label="Filter Severity"
            placeholder="All Severities"
            value={severityFilter}
            options={[
              { value: 'out', label: 'Out of Stock' },
              { value: 'critical', label: 'Critical (<50% of min)' },
              { value: 'low', label: 'Low Stock' },
            ]}
            onChange={(e) => setSeverityFilter(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <Card>
          <CardBody>
            <Skeleton count={5} height="36px" />
          </CardBody>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<AlertTriangle size={36} />}
          title="No low-stock alerts"
          description="All matching products meet their minimum stock requirements."
        />
      ) : (
        <Table columns={columns} data={filtered} />
      )}
    </div>
  );
}
