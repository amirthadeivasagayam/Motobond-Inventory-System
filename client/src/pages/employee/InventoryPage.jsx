import React, { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { api } from '../../api';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  Input,
  Modal,
  Pagination,
  ProgressBar,
  Select,
  Skeleton,
  Table,
  useToast,
} from '../../components';

export default function InventoryPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loadedKey, setLoadedKey] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [rolls, setRolls] = useState([]);
  const [rollsLoading, setRollsLoading] = useState(false);

  const queryParams = new URLSearchParams({
    page: String(page),
    limit: '20',
    sortBy,
    sortOrder,
  });
  if (search.trim()) queryParams.set('search', search.trim());
  if (category) queryParams.set('category', category);
  if (stockStatus) queryParams.set('stockStatus', stockStatus);
  const queryString = queryParams.toString();
  const loading = loadedKey !== queryString;

  useEffect(() => {
    let active = true;
    api
      .get('/api/products/categories')
      .then((res) => {
        if (active) setCategories(res.categories || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get(`/api/inventory?${queryString}`)
      .then((res) => {
        if (!active) return;
        setItems(res.inventory || []);
        setMeta(res.meta || { page: 1, limit: 20, total: 0, totalPages: 1 });
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load inventory.');
      })
      .finally(() => {
        if (active) setLoadedKey(queryString);
      });

    return () => {
      active = false;
    };
  }, [queryString, toast]);

  async function openProductDrawer(product) {
    setSelectedProduct(product);
    setRolls([]);
    setRollsLoading(true);
    try {
      const res = await api.get(`/api/rolls?productId=${product._id}&status=all&limit=200`);
      setRolls(res.rolls || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load rolls for product.');
    } finally {
      setRollsLoading(false);
    }
  }

  function renderStockBadge(item) {
    if (item.stockStatus === 'out') return <Badge variant="danger">Out of Stock</Badge>;
    if (item.stockStatus === 'low') return <Badge variant="warning">Low Stock</Badge>;
    return <Badge variant="success">In Stock</Badge>;
  }

  const columns = [
    {
      key: 'name',
      label: 'Product',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--color-primary)' }}>{row.name}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            {row.sku} · {row.width}mm × {row.thickness}mm
          </div>
        </div>
      ),
    },
    { key: 'category', label: 'Category' },
    {
      key: 'availableRollCount',
      label: 'Available Rolls',
      render: (row) => <strong>{row.availableRollCount}</strong>,
    },
    {
      key: 'totalRemainingMetres',
      label: 'Total Metres',
      render: (row) => (
        <span>
          <strong>{row.totalRemainingMetres} m</strong>{' '}
          <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            (min {row.minStock} m)
          </span>
        </span>
      ),
    },
    {
      key: 'stockStatus',
      label: 'Status',
      render: renderStockBadge,
    },
    {
      key: 'actions',
      label: 'Rolls',
      render: (row) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={(e) => {
            e.stopPropagation();
            openProductDrawer(row);
          }}
        >
          View Rolls
        </Button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--color-primary)' }}>
            Live Inventory
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Available tape rolls and remaining metres across all active products.
          </p>
        </div>
      </div>

      <Card>
        <CardBody>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 'var(--space-2)',
            }}
          >
            <Input
              label="Search Name or SKU"
              placeholder="e.g. MB-VH or VHB"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Category"
              placeholder="All Categories"
              value={category}
              options={categories.map((c) => ({ value: c.name, label: `${c.name} (${c.count})` }))}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Stock Status"
              placeholder="All Statuses"
              value={stockStatus}
              options={[
                { value: 'ok', label: 'In Stock' },
                { value: 'low', label: 'Low Stock' },
                { value: 'out', label: 'Out of Stock' },
              ]}
              onChange={(e) => {
                setStockStatus(e.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Sort By"
              value={`${sortBy}:${sortOrder}`}
              options={[
                { value: 'name:asc', label: 'Name (A-Z)' },
                { value: 'name:desc', label: 'Name (Z-A)' },
                { value: 'totalRemainingMetres:asc', label: 'Metres (Low-High)' },
                { value: 'totalRemainingMetres:desc', label: 'Metres (High-Low)' },
                { value: 'availableRollCount:asc', label: 'Rolls (Low-High)' },
              ]}
              onChange={(e) => {
                const [f, o] = e.target.value.split(':');
                setSortBy(f);
                setSortOrder(o);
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
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Package size={36} />}
          title="No matching inventory"
          description="Try clearing your search or category filter."
        />
      ) : (
        <>
          <Table columns={columns} data={items} onRowClick={openProductDrawer} />
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct ? `${selectedProduct.name} (${selectedProduct.sku})` : 'Product Rolls'}
        size="lg"
      >
        {selectedProduct && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
              <Badge variant="primary">{selectedProduct.category}</Badge>
              {renderStockBadge(selectedProduct)}
              <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                Available: <strong>{selectedProduct.totalRemainingMetres} m</strong> across{' '}
                <strong>{selectedProduct.availableRollCount}</strong> roll(s)
              </span>
            </div>

            {rollsLoading ? (
              <Skeleton count={4} height="40px" />
            ) : rolls.length === 0 ? (
              <EmptyState
                title="No rolls recorded"
                description="Use Add Stock to receive rolls for this product."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {rolls.map((roll) => (
                  <div
                    key={roll._id}
                    style={{
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      padding: 'var(--space-2) var(--space-3)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-primary)' }}>
                        {roll.rollId}
                      </strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                          {roll.vendor?.name || 'Vendor N/A'}
                        </span>
                        <Badge
                          variant={
                            roll.status === 'available'
                              ? 'success'
                              : roll.status === 'damaged'
                              ? 'danger'
                              : 'default'
                          }
                        >
                          {roll.status}
                        </Badge>
                      </div>
                    </div>
                    <ProgressBar
                      value={roll.remainingLength}
                      max={roll.originalLength}
                      label={`${roll.remainingLength} m / ${roll.originalLength} m`}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
