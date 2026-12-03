import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Disc,
  Ruler,
  IndianRupee,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { api } from '../../api';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
  StatCard,
  Table,
  useToast,
} from '../../components';

const TYPE_VARIANTS = {
  receipt: 'success',
  cut: 'primary',
  adjustment: 'warning',
  damage: 'danger',
};

const SEVERITY_VARIANTS = {
  out: 'danger',
  critical: 'danger',
  low: 'warning',
};

export default function AdminDashboard() {
  const toast = useToast();
  const [dashboard, setDashboard] = useState(null);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/api/dashboard'), api.get('/api/dashboard/trends')])
      .then(([dashRes, trendRes]) => {
        if (!active) return;
        setDashboard(dashRes);
        setTrends(trendRes.trends || []);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 'var(--space-2)' }}>
          <Skeleton height="100px" count={1} />
          <Skeleton height="100px" count={1} />
          <Skeleton height="100px" count={1} />
          <Skeleton height="100px" count={1} />
        </div>
        <Skeleton height="320px" count={1} />
      </div>
    );
  }

  if (!dashboard) {
    return (
      <EmptyState
        title="Dashboard unavailable"
        description="Could not load dashboard metrics from the server."
      />
    );
  }

  const lowStockCols = [
    {
      key: 'name',
      label: 'Product',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.name}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{r.sku}</div>
        </div>
      ),
    },
    {
      key: 'totalRemainingMetres',
      label: 'Remaining / Min',
      render: (r) => `${r.totalRemainingMetres} m / ${r.minStock} m`,
    },
    {
      key: 'severity',
      label: 'Severity',
      render: (r) => <Badge variant={SEVERITY_VARIANTS[r.severity] || 'warning'}>{r.severity}</Badge>,
    },
    {
      key: 'action',
      label: 'Action',
      render: (r) => (
        <Link to={`/admin/receive?productId=${r._id}`} className="ui-btn ui-btn-accent ui-btn-sm">
          Add Stock
        </Link>
      ),
    },
  ];

  const movementCols = [
    {
      key: 'createdAt',
      label: 'Time',
      render: (t) => new Date(t.createdAt).toLocaleString(),
    },
    {
      key: 'type',
      label: 'Type',
      render: (t) => <Badge variant={TYPE_VARIANTS[t.type] || 'default'}>{t.type}</Badge>,
    },
    {
      key: 'product',
      label: 'Product',
      render: (t) => t.product?.name || '—',
    },
    {
      key: 'roll',
      label: 'Roll ID',
      render: (t) => (
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
          {t.roll?.rollId || '—'}
        </span>
      ),
    },
    {
      key: 'length',
      label: 'Metres',
      render: (t) => `${t.length ?? 0} m`,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--color-primary)' }}>
          Admin Dashboard
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          Real-time tape stock KPIs, 30-day movement trends, and replenishment alerts.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: 'var(--space-2)',
        }}
      >
        <StatCard
          title="Active Products"
          value={dashboard.totalProducts}
          icon={<Package size={18} color="var(--color-primary)" />}
        />
        <StatCard
          title="Available Rolls"
          value={dashboard.totalAvailableRolls}
          icon={<Disc size={18} color="var(--color-primary)" />}
        />
        <StatCard
          title="Total Metres"
          value={`${Number(dashboard.totalMetres || 0).toLocaleString('en-IN')} m`}
          icon={<Ruler size={18} color="var(--color-primary)" />}
        />
        <StatCard
          title="Inventory Value"
          value={`₹${Number(dashboard.totalInventoryValue || 0).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          icon={<IndianRupee size={18} color="var(--color-accent)" />}
        />
        <StatCard
          title="Low-Stock Alerts"
          value={dashboard.lowStockCount}
          subtitle={
            <Link to="/admin/alerts" style={{ color: 'var(--color-accent)', fontWeight: 600 }}>
              Manage Alerts
            </Link>
          }
          icon={<AlertTriangle size={18} color="var(--color-danger)" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>30-Day Stock Movement Trends (Metres)</CardTitle>
        </CardHeader>
        <CardBody>
          <div style={{ width: '100%', height: 300, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={trends} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: 'var(--color-text-muted)', fontFamily: 'var(--font-family)' }}
                  tickFormatter={(val) => val.slice(5)}
                />
                <YAxis tick={{ fontSize: 12, fill: 'var(--color-text-muted)', fontFamily: 'var(--font-family)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-text)',
                    fontFamily: 'var(--font-family)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                />
                <Legend wrapperStyle={{ fontFamily: 'var(--font-family)', fontSize: '0.875rem', color: 'var(--color-text)' }} />
                <Bar
                  dataKey="receiptMetres"
                  name="Receipts (m)"
                  fill="var(--color-peach)"
                  stroke="var(--color-accent)"
                  strokeWidth={1}
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  type="monotone"
                  dataKey="cutMetres"
                  name="Cuts (m)"
                  stroke="var(--color-primary)"
                  strokeWidth={2.5}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardBody>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'var(--space-3)' }}>
        <Card>
          <CardHeader>
            <CardTitle>Low-Stock Products</CardTitle>
            <Link to="/admin/alerts" className="ui-btn ui-btn-ghost ui-btn-sm">
              View All ({dashboard.lowStockCount})
            </Link>
          </CardHeader>
          <CardBody>
            <Table
              columns={lowStockCols}
              data={(dashboard.lowStockProducts || []).slice(0, 8)}
              emptyMessage="All active products meet minimum stock thresholds."
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Stock Movements</CardTitle>
            <Link to="/admin/history" className="ui-btn ui-btn-ghost ui-btn-sm">
              Full Ledger
            </Link>
          </CardHeader>
          <CardBody>
            <Table
              columns={movementCols}
              data={dashboard.recentMovements || []}
              emptyMessage="No stock movements recorded yet."
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
