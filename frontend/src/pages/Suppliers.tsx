import { useEffect, useState } from 'react';
import api from '../api';

interface Supplier {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
}

export function Suppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewSupplier, setViewSupplier] = useState<Supplier | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '' });

  const fetchSuppliers = async () => {
    try { const res = await api.get('/suppliers'); setSuppliers(res.data); }
    catch (err) { console.error('Error fetching suppliers', err); }
  };

  useEffect(() => { fetchSuppliers(); }, []);

  const openAdd = () => { setEditingId(null); setForm({ name: '', phone: '', email: '', address: '' }); setShowForm(true); };
  const openEdit = (s: Supplier) => { setEditingId(s.id); setForm({ name: s.name, phone: s.phone, email: s.email, address: s.address }); setShowForm(true); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) { await api.put(`/suppliers/${editingId}`, form); }
      else { await api.post('/suppliers', form); }
      setShowForm(false); setEditingId(null);
      setForm({ name: '', phone: '', email: '', address: '' });
      fetchSuppliers();
    } catch (err) { console.error('Error saving supplier', err); alert('Failed to save supplier.'); }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this supplier?')) {
      try { await api.delete(`/suppliers/${id}`); fetchSuppliers(); }
      catch (err) { console.error('Error deleting supplier', err); }
    }
  };

  const filtered = suppliers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.email || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.phone || '').includes(search)
  );

  return (
    <div className="animate-fade-in">

      {/* View Supplier Details Modal */}
      {viewSupplier && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ padding: '2rem', width: '420px' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>📦 Supplier Details</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[
                { label: 'Company Name', value: viewSupplier.name, icon: '🏢' },
                { label: 'Phone', value: viewSupplier.phone, icon: '📞' },
                { label: 'Email', value: viewSupplier.email, icon: '✉️' },
                { label: 'Address', value: viewSupplier.address, icon: '📍' },
              ].map((row, i) => (
                <div key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'center', padding: '0.75rem', background: 'var(--bg-secondary)', borderRadius: '8px' }}>
                  <span style={{ fontSize: '1.25rem' }}>{row.icon}</span>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>{row.label}</div>
                    <div style={{ fontWeight: 600 }}>{row.value || 'N/A'}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { openEdit(viewSupplier); setViewSupplier(null); }}>✏️ Edit</button>
              <button className="btn btn-danger" style={{ flex: 1 }} onClick={() => setViewSupplier(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 className="text-gradient">Supplier Management</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage supermarket product vendors and suppliers (Nestlé, Unilever, Anchor, etc.).</p>
        </div>
        <button className="btn btn-primary" onClick={showForm ? () => setShowForm(false) : openAdd}>
          {showForm ? 'Cancel' : '+ Add Supplier'}
        </button>
      </div>

      {showForm && (
        <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
          <h3>{editingId ? '✏️ Edit Supplier' : '+ Add New Supplier'}</h3>
          <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Company / Supplier Name *</label>
              <input type="text" className="form-control" placeholder="e.g. Nestlé Lanka PLC" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <input type="text" className="form-control" placeholder="e.g. +94 11 1234567" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input type="email" className="form-control" placeholder="e.g. sales@nestle.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Address *</label>
              <input type="text" className="form-control" placeholder="e.g. Colombo 03" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} required />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <button type="submit" className="btn btn-success" style={{ width: '100%' }}>
                {editingId ? '💾 Update Supplier' : '💾 Save Supplier'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="form-group" style={{ marginBottom: '1.5rem' }}>
        <input type="text" className="form-control" placeholder="🔍 Search suppliers by name, email, or phone..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Supplier Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Address</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No suppliers found. Click "Add Supplier" to get started.</td></tr>
            ) : (
              filtered.map((s, i) => (
                <tr key={s.id}>
                  <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                  <td style={{ fontWeight: 700 }}>{s.name}</td>
                  <td>{s.phone}</td>
                  <td>{s.email}</td>
                  <td>{s.address}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => setViewSupplier(s)}>View</button>
                      <button className="btn btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => openEdit(s)}>Edit</button>
                      <button className="btn btn-danger" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => handleDelete(s.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
