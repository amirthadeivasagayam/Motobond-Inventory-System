import React, { useEffect, useState } from 'react';
import { Plus, Tags } from 'lucide-react';
import { api } from '../../api';
import {
  Badge,
  Button,
  Card,
  CardBody,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Select,
  Skeleton,
  Table,
  useToast,
} from '../../components';

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: '',
  width: '',
  thickness: '',
  brand: 'Motobond Industries',
  standardRollLength: '',
  purchasePrice: '',
  sellingPrice: '',
  minStock: '0',
};

export default function ProductsPage() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loadedKey, setLoadedKey] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [isActive, setIsActive] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const params = new URLSearchParams({ page: String(page), limit: '20', sortBy: 'name', sortOrder: 'asc' });
  if (search.trim()) params.set('search', search.trim());
  if (category) params.set('category', category);
  if (isActive !== '') params.set('isActive', isActive);
  const queryString = params.toString();
  const requestKey = `${queryString}&t=${reloadTick}`;
  const loading = loadedKey !== requestKey;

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
  }, [reloadTick]);

  useEffect(() => {
    let active = true;
    api
      .get(`/api/products?${queryString}`)
      .then((res) => {
        if (!active) return;
        setProducts(res.products || []);
        setMeta(res.meta || { page: 1, limit: 20, total: 0, totalPages: 1 });
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load products.');
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [queryString, requestKey, toast]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(product) {
    setEditing(product);
    setForm({
      name: product.name || '',
      sku: product.sku || '',
      category: product.category || '',
      width: String(product.width ?? ''),
      thickness: String(product.thickness ?? ''),
      brand: product.brand || 'Motobond Industries',
      standardRollLength: String(product.standardRollLength ?? ''),
      purchasePrice: String(product.purchasePrice ?? ''),
      sellingPrice: String(product.sellingPrice ?? ''),
      minStock: String(product.minStock ?? 0),
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function validateForm() {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required.';
    if (!form.sku.trim()) errs.sku = 'SKU is required.';
    if (!form.category.trim()) errs.category = 'Category is required.';
    for (const f of ['width', 'thickness', 'standardRollLength']) {
      const val = Number(form[f]);
      if (!Number.isFinite(val) || val <= 0) errs[f] = 'Must be > 0.';
    }
    for (const f of ['purchasePrice', 'sellingPrice', 'minStock']) {
      const val = Number(form[f]);
      if (form[f] === '' || !Number.isFinite(val) || val < 0) errs[f] = 'Must be >= 0.';
    }
    return errs;
  }

  async function handleSave(e) {
    e.preventDefault();
    const errs = validateForm();
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSaving(true);
    setFormErrors({});
    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim().toUpperCase(),
      category: form.category.trim(),
      width: Number(form.width),
      thickness: Number(form.thickness),
      brand: form.brand.trim() || 'Motobond Industries',
      standardRollLength: Number(form.standardRollLength),
      purchasePrice: Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      minStock: Number(form.minStock),
    };

    try {
      if (editing) {
        await api.put(`/api/products/${editing._id}`, payload);
        toast.success('Product updated.');
      } else {
        await api.post('/api/products', payload);
        toast.success('Product created.');
      }
      setModalOpen(false);
      setReloadTick((t) => t + 1);
      window.dispatchEvent(new Event('motobond:refresh-alerts'));
    } catch (err) {
      setFormErrors(err.errors || {});
      toast.error(err.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive() {
    if (!confirmTarget) return;
    setToggling(true);
    try {
      await api.put(`/api/products/${confirmTarget._id}`, {
        isActive: !confirmTarget.isActive,
      });
      toast.success(
        confirmTarget.isActive ? `${confirmTarget.sku} deactivated.` : `${confirmTarget.sku} activated.`
      );
      setConfirmTarget(null);
      setReloadTick((t) => t + 1);
      window.dispatchEvent(new Event('motobond:refresh-alerts'));
    } catch (err) {
      toast.error(err.message || 'Failed to update product status.');
    } finally {
      setToggling(false);
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Product',
      render: (p) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--color-primary)' }}>{p.name}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            {p.sku} · {p.width}mm × {p.thickness}mm · Std {p.standardRollLength} m
          </div>
        </div>
      ),
    },
    { key: 'category', label: 'Category' },
    {
      key: 'pricing',
      label: 'Buy / Sell (INR)',
      render: (p) => `₹${p.purchasePrice} / ₹${p.sellingPrice}`,
    },
    {
      key: 'minStock',
      label: 'Min Stock',
      render: (p) => `${p.minStock} m`,
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (p) => (
        <Badge variant={p.isActive ? 'success' : 'default'}>
          {p.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (p) => (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button size="sm" variant="secondary" onClick={() => openEdit(p)}>
            Edit
          </Button>
          <Button
            size="sm"
            variant={p.isActive ? 'danger' : 'primary'}
            onClick={() => setConfirmTarget(p)}
          >
            {p.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--color-primary)' }}>
            Products Catalog
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Create, edit, and activate or deactivate tape SKUs (products are never deleted).
          </p>
        </div>
        <Button variant="accent" onClick={openCreate}>
          <Plus size={16} aria-hidden="true" />
          New Product
        </Button>
      </div>

      <Card>
        <CardBody>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-2)' }}>
            <Input
              label="Search Name or SKU"
              placeholder="e.g. MB-DS-001"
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
              label="Active Filter"
              placeholder="All Products"
              value={isActive}
              options={[
                { value: 'true', label: 'Active Only' },
                { value: 'false', label: 'Inactive Only' },
              ]}
              onChange={(e) => {
                setIsActive(e.target.value);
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
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Tags size={36} />}
          title="No products found"
          description="Adjust your filters or add a new product SKU."
        />
      ) : (
        <>
          <Table columns={columns} data={products} />
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.sku}` : 'Create New Product'}
        size="lg"
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-2)' }}>
            <Input
              label="Product Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              error={formErrors.name}
            />
            <Input
              label="SKU"
              value={form.sku}
              onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value.toUpperCase() }))}
              error={formErrors.sku}
            />
            <Input
              label="Category"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              error={formErrors.category}
            />
            <Input
              label="Brand"
              value={form.brand}
              onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
            />
            <Input
              label="Width (mm)"
              type="number"
              step="0.01"
              value={form.width}
              onChange={(e) => setForm((f) => ({ ...f, width: e.target.value }))}
              error={formErrors.width}
            />
            <Input
              label="Thickness (mm)"
              type="number"
              step="0.01"
              value={form.thickness}
              onChange={(e) => setForm((f) => ({ ...f, thickness: e.target.value }))}
              error={formErrors.thickness}
            />
            <Input
              label="Standard Roll Length (m)"
              type="number"
              step="0.01"
              value={form.standardRollLength}
              onChange={(e) => setForm((f) => ({ ...f, standardRollLength: e.target.value }))}
              error={formErrors.standardRollLength}
            />
            <Input
              label="Purchase Price (INR/m)"
              type="number"
              step="0.01"
              value={form.purchasePrice}
              onChange={(e) => setForm((f) => ({ ...f, purchasePrice: e.target.value }))}
              error={formErrors.purchasePrice}
            />
            <Input
              label="Selling Price (INR/m)"
              type="number"
              step="0.01"
              value={form.sellingPrice}
              onChange={(e) => setForm((f) => ({ ...f, sellingPrice: e.target.value }))}
              error={formErrors.sellingPrice}
            />
            <Input
              label="Minimum Stock (m)"
              type="number"
              step="0.01"
              value={form.minStock}
              onChange={(e) => setForm((f) => ({ ...f, minStock: e.target.value }))}
              error={formErrors.minStock}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" loading={saving}>
              {editing ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleToggleActive}
        loading={toggling}
        variant={confirmTarget?.isActive ? 'danger' : 'primary'}
        confirmLabel={confirmTarget?.isActive ? 'Deactivate' : 'Activate'}
        title={confirmTarget?.isActive ? 'Deactivate Product' : 'Activate Product'}
        message={
          confirmTarget
            ? `Are you sure you want to ${
                confirmTarget.isActive ? 'deactivate' : 'activate'
              } ${confirmTarget.name} (${confirmTarget.sku})?`
            : ''
        }
      />
    </div>
  );
}
