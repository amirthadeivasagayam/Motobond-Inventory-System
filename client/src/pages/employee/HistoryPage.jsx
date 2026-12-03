import React, { useEffect, useMemo, useState } from 'react';
import { Download, History } from 'lucide-react';
import { api } from '../../api';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  Input,
  Pagination,
  SearchSelect,
  Select,
  Skeleton,
  Table,
  useToast,
} from '../../components';

const TYPE_VARIANTS = {
  receipt: 'success',
  cut: 'primary',
  adjustment: 'warning',
  damage: 'danger',
};

function csvEscape(val) {
  const s = val == null ? '' : String(val);
  return `"${s.replace(/"/g, '""')}"`;
}

export default function HistoryPage() {
  const toast = useToast();
  const [transactions, setTransactions] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loadedKey, setLoadedKey] = useState('');
  const [exporting, setExporting] = useState(false);

  const [products, setProducts] = useState([]);
  const [vendors, setVendors] = useState([]);

  const [type, setType] = useState('');
  const [product, setProduct] = useState('');
  const [vendor, setVendor] = useState('');
  const [rollId, setRollId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/api/products?limit=500'),
      api.get('/api/vendors?limit=500'),
    ])
      .then(([pRes, vRes]) => {
        if (!active) return;
        setProducts(pRes.products || []);
        setVendors(vRes.vendors || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (type) params.set('type', type);
    if (product) params.set('product', product);
    if (vendor) params.set('vendor', vendor);
    if (rollId.trim()) params.set('rollId', rollId.trim());
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    return params;
  }, [type, product, vendor, rollId, startDate, endDate]);

  const pagedKey = useMemo(() => {
    const params = new URLSearchParams(queryString);
    params.set('page', String(page));
    params.set('limit', '25');
    return params.toString();
  }, [queryString, page]);

  const loading = loadedKey !== pagedKey;

  useEffect(() => {
    let active = true;
    api
      .get(`/api/transactions?${pagedKey}`)
      .then((res) => {
        if (!active) return;
        setTransactions(res.transactions || []);
        setMeta(res.meta || { page: 1, limit: 25, total: 0, totalPages: 1 });
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load stock history.');
      })
      .finally(() => {
        if (active) setLoadedKey(pagedKey);
      });

    return () => {
      active = false;
    };
  }, [pagedKey, toast]);

  async function handleExportCsv() {
    setExporting(true);
    try {
      const params = new URLSearchParams(queryString);
      params.set('page', '1');
      params.set('limit', '500');
      const res = await api.get(`/api/transactions?${params.toString()}`);
      const rows = res.transactions || [];
      const headers = [
        'Date',
        'Type',
        'Product',
        'SKU',
        'Roll ID',
        'Vendor',
        'Length (m)',
        'Before (m)',
        'After (m)',
        'Performed By',
        'Reference',
        'Portal',
        'Note',
      ];
      const csvLines = [
        headers.map(csvEscape).join(','),
        ...rows.map((t) =>
          [
            new Date(t.createdAt).toISOString(),
            t.type,
            t.product?.name || '',
            t.product?.sku || '',
            t.roll?.rollId || '',
            t.vendor?.name || '',
            t.length ?? '',
            t.lengthBefore ?? '',
            t.lengthAfter ?? t.balanceAfter ?? '',
            t.performedBy || '',
            t.referenceNumber || '',
            t.portal || '',
            t.note || '',
          ]
            .map(csvEscape)
            .join(',')
        ),
      ];
      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `motobond-stock-history-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${rows.length} ledger rows.`);
    } catch (err) {
      toast.error(err.message || 'Export failed.');
    } finally {
      setExporting(false);
    }
  }

  const columns = [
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
      key: 'product',
      label: 'Product',
      render: (t) => (
        <div>
          <div style={{ fontWeight: 600 }}>{t.product?.name || '—'}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            {t.product?.sku || ''}
          </div>
        </div>
      ),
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
      key: 'vendor',
      label: 'Vendor',
      render: (t) => t.vendor?.name || '—',
    },
    {
      key: 'length',
      label: 'Metres',
      render: (t) => (
        <span>
          <strong>{t.length ?? 0} m</strong>
          {t.lengthBefore != null && (t.lengthAfter != null || t.balanceAfter != null) && (
            <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
              {t.lengthBefore} → {t.lengthAfter ?? t.balanceAfter} m
            </div>
          )}
        </span>
      ),
    },
    {
      key: 'referenceNumber',
      label: 'Ref / By',
      render: (t) => (
        <div style={{ fontSize: '0.85rem' }}>
          <div>{t.referenceNumber || '—'}</div>
          <div style={{ color: 'var(--color-text-muted)' }}>
            {[t.performedBy, t.portal].filter(Boolean).join(' · ') || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'note',
      label: 'Note',
      render: (t) => t.note || '—',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--color-primary)' }}>
            Stock History (Ledger)
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Immutable audit trail of all receipts, cuts, adjustments, and damage events.
          </p>
        </div>
        <Button variant="secondary" onClick={handleExportCsv} loading={exporting}>
          <Download size={16} aria-hidden="true" />
          Export CSV
        </Button>
      </div>

      <Card>
        <CardBody>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 'var(--space-2)' }}>
            <Select
              label="Type"
              placeholder="All Types"
              value={type}
              options={[
                { value: 'receipt', label: 'Receipt' },
                { value: 'cut', label: 'Cut' },
                { value: 'adjustment', label: 'Adjustment' },
                { value: 'damage', label: 'Damage' },
              ]}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
              }}
            />
            <SearchSelect
              label="Product"
              placeholder="All Products"
              options={products.map((p) => ({ value: p._id, label: `${p.name} (${p.sku})` }))}
              value={product}
              onChange={(val) => {
                setProduct(val);
                setPage(1);
              }}
            />
            <SearchSelect
              label="Vendor"
              placeholder="All Vendors"
              options={vendors.map((v) => ({ value: v._id, label: v.name }))}
              value={vendor}
              onChange={(val) => {
                setVendor(val);
                setPage(1);
              }}
            />
            <Input
              label="Roll ID"
              placeholder="e.g. R-000001"
              value={rollId}
              onChange={(e) => {
                setRollId(e.target.value);
                setPage(1);
              }}
            />
            <Input
              label="From Date"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
            />
            <Input
              label="To Date"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <Card>
          <CardBody>
            <Skeleton count={6} height="36px" />
          </CardBody>
        </Card>
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={<History size={36} />}
          title="No transactions match"
          description="Try broadening your filters or date range."
        />
      ) : (
        <>
          <Table columns={columns} data={transactions} />
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
