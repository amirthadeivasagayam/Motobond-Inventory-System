import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Truck } from 'lucide-react';
import { api } from '../../api';
import {
  Button,
  Card,
  CardBody,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Skeleton,
  Table,
  useToast,
} from '../../components';

const EMPTY_VENDOR = {
  name: '',
  contactPerson: '',
  email: '',
  phone: '',
  address: '',
};

export default function VendorsPage() {
  const toast = useToast();
  const [vendors, setVendors] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loadedKey, setLoadedKey] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_VENDOR);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const params = new URLSearchParams({ page: String(page), limit: '20', sortBy: 'name', sortOrder: 'asc' });
  if (search.trim()) params.set('search', search.trim());
  const queryString = params.toString();
  const requestKey = `${queryString}&t=${reloadTick}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    api
      .get(`/api/vendors?${queryString}`)
      .then((res) => {
        if (!active) return;
        setVendors(res.vendors || []);
        setMeta(res.meta || { page: 1, limit: 20, total: 0, totalPages: 1 });
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load vendors.');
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
    setForm(EMPTY_VENDOR);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(v) {
    setEditing(v);
    setForm({
      name: v.name || '',
      contactPerson: v.contactPerson || '',
      email: v.email || '',
      phone: v.phone || '',
      address: v.address || '',
    });
    setFormErrors({});
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Vendor name is required.';
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = 'Invalid email format.';
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSaving(true);
    setFormErrors({});
    try {
      if (editing) {
        await api.put(`/api/vendors/${editing._id}`, form);
        toast.success('Vendor updated.');
      } else {
        await api.post('/api/vendors', form);
        toast.success('Vendor created.');
      }
      setModalOpen(false);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setFormErrors(err.errors || {});
      toast.error(err.message || 'Failed to save vendor.');
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Vendor Name',
      render: (v) => (
        <Link to={`/admin/vendors/${v._id}`} style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
          {v.name}
        </Link>
      ),
    },
    { key: 'contactPerson', label: 'Contact Person', render: (v) => v.contactPerson || '—' },
    { key: 'email', label: 'Email', render: (v) => v.email || '—' },
    { key: 'phone', label: 'Phone', render: (v) => v.phone || '—' },
    {
      key: 'actions',
      label: 'Actions',
      render: (v) => (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link to={`/admin/vendors/${v._id}`} className="ui-btn ui-btn-primary ui-btn-sm">
            Purchases
          </Link>
          <Button size="sm" variant="secondary" onClick={() => openEdit(v)}>
            Edit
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
            Vendors
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Manage tape suppliers and inspect vendor purchase histories.
          </p>
        </div>
        <Button variant="accent" onClick={openCreate}>
          <Plus size={16} aria-hidden="true" />
          New Vendor
        </Button>
      </div>

      <Card>
        <CardBody>
          <Input
            label="Search Vendors"
            placeholder="Search by vendor name, contact person, email, or phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </CardBody>
      </Card>

      {loading ? (
        <Card>
          <CardBody>
            <Skeleton count={5} height="36px" />
          </CardBody>
        </Card>
      ) : vendors.length === 0 ? (
        <EmptyState
          icon={<Truck size={36} />}
          title="No vendors found"
          description="Create a new vendor or clear your search."
        />
      ) : (
        <>
          <Table columns={columns} data={vendors} />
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
        title={editing ? `Edit ${editing.name}` : 'Create Vendor'}
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <Input
            label="Vendor Name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={formErrors.name}
          />
          <Input
            label="Contact Person"
            value={form.contactPerson}
            onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))}
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            error={formErrors.email}
          />
          <Input
            label="Phone"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          />
          <Input
            label="Address"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" loading={saving}>
              {editing ? 'Save Vendor' : 'Create Vendor'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
