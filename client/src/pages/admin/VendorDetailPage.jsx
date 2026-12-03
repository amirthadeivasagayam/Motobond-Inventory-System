import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, IndianRupee, Receipt, Ruler } from 'lucide-react';
import { api } from '../../api';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  EmptyState,
  Pagination,
  Skeleton,
  StatCard,
  Table,
  useToast,
} from '../../components';

export default function VendorDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [loadedKey, setLoadedKey] = useState('');
  const requestKey = `${id}:${page}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    api
      .get(`/api/vendors/${id}/purchases?page=${page}&limit=25`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load vendor purchases.');
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [id, page, requestKey, toast]);

  if (loading && !data) {
    return (
      <Card>
        <CardBody>
          <Skeleton count={6} height="36px" />
        </CardBody>
      </Card>
    );
  }

  if (!data?.vendor) {
    return (
      <EmptyState
        title="Vendor not found"
        description="Return to the vendor directory to pick a valid vendor."
        action={
          <Link to="/admin/vendors" className="ui-btn ui-btn-primary">
            Back to Vendors
          </Link>
        }
      />
    );
  }

  const { vendor, totals, purchases = [], meta } = data;

  const columns = [
    {
      key: 'createdAt',
      label: 'Date',
      render: (tx) => new Date(tx.createdAt).toLocaleString(),
    },
    {
      key: 'product',
      label: 'Product',
      render: (tx) => (
        <div>
          <div style={{ fontWeight: 600 }}>{tx.product?.name || '—'}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            {tx.product?.sku || ''}
          </div>
        </div>
      ),
    },
    {
      key: 'roll',
      label: 'Roll ID',
      render: (tx) => (
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
          {tx.roll?.rollId || '—'}
        </span>
      ),
    },
    {
      key: 'length',
      label: 'Received (m)',
      render: (tx) => `${tx.length ?? 0} m`,
    },
    {
      key: 'cost',
      label: 'Unit / Line Cost',
      render: (tx) => {
        const unit = tx.roll?.unitCost ?? tx.product?.purchasePrice ?? 0;
        const line = Math.round((tx.length || 0) * unit * 100) / 100;
        return `₹${unit}/m (₹${line.toLocaleString('en-IN')})`;
      },
    },
    {
      key: 'referenceNumber',
      label: 'Invoice / Status',
      render: (tx) => (
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span>{tx.referenceNumber || '—'}</span>
          {tx.roll?.status && (
            <Badge variant={tx.roll.status === 'available' ? 'success' : 'default'}>
              {tx.roll.status}
            </Badge>
          )}
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div>
        <Link to="/admin/vendors" className="ui-btn ui-btn-ghost ui-btn-sm" style={{ marginBottom: '8px' }}>
          <ArrowLeft size={16} aria-hidden="true" />
          All Vendors
        </Link>
        <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--color-primary)' }}>
          {vendor.name}
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          {[vendor.contactPerson, vendor.email, vendor.phone, vendor.address].filter(Boolean).join(' · ') || 'No contact details on file'}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-2)' }}>
        <StatCard
          title="Total Receipts"
          value={totals?.totalReceipts ?? 0}
          icon={<Receipt size={18} color="var(--color-primary)" />}
        />
        <StatCard
          title="Total Metres Supplied"
          value={`${Number(totals?.totalMetres || 0).toLocaleString('en-IN')} m`}
          icon={<Ruler size={18} color="var(--color-primary)" />}
        />
        <StatCard
          title="Total Purchase Spend"
          value={`₹${Number(totals?.totalSpend || 0).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          icon={<IndianRupee size={18} color="var(--color-accent)" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Purchase History</CardTitle>
        </CardHeader>
        <CardBody>
          <Table
            columns={columns}
            data={purchases}
            emptyMessage="No roll receipts logged for this vendor yet."
          />
          {meta && (
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              onPageChange={setPage}
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
