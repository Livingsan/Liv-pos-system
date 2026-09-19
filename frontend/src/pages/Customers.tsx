import { useEffect, useState } from 'react';
import api from '../api';

interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  loyaltyPoints: number;
  totalSpent: number;
}

export function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewCustomer, setViewCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '' });

  const fetchCustomers = async () => {
    try { const res = await api.get('/customers'); setCustomers(res.data); }
    catch (err) { console.error('Error fetching customers', err); }
  };

  useEffect(() => { fetchCustomers(); }, []);

  const openAdd = () => { setEditingId(null); setForm({ name: '', phone: '', email: '', address: '' }); setShowForm(true); };
  const openEdit = (c: Customer) => { setEditingId(c.id); setForm({ name: c.name, phone: c.phone, email: c.email, address: c.address }); setShowForm(true); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) { await api.put(`/customers/${editingId}`, form); }
      else { await api.post('/customers', { ...form, loyaltyPoints: 0, totalSpent: 0 }); }
      setShowForm(false); setEditingId(null);
      setForm({ name: '', phone: '', email: '', address: '' });
      fetchCustomers();
    } catch (err) { console.error('Error saving customer', err); }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this customer?')) {
      try { await api.delete(`/customers/${id}`); fetchCustomers(); }
      catch (err) { console.error('Error deleting customer', err); }
    }
  };

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone || '').includes(search) ||
    (c.email || '').toLowerCase().includes(search.toLowerCase())
  );

  const loyaltyDiscount = (pts: number) => (pts >= 100 ? Math.floor(pts / 100) * 100 : 0);

  return (
    <div className="animate-fade-in">

      {/* View Customer Modal */}
      {viewCustomer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ padding: '2rem', width: '440px' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>👤 Customer Profile</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
              {[
                { label: 'Full Name', value: viewCustomer.name, icon: '👤' },
                { label: 'Phone', value: viewCustomer.phone, icon: '📞' },
                { label: 'Email', value: viewCustomer.email || 'N/A', icon: '✉️' },
                { label: 'Address', value: viewCustomer.address || 'N/A', icon: '📍' },
              ].map((row, i) => (
                <div key={i} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', padding: '0.6rem 0.75rem', background: 'var(--bg-secondary)', borderRadius: '8px' }}>
                  <span style={{ fontSize: '1.1rem' }}>{row.icon}</span>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>{row.label}</div>
                    <div style={{ fontWeight: 600 }}>{row.value}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Loyalty Summary */}
            <div style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.15), rgba(22,163,74,0.1))', borderRadius: '12px', padding: '1.25rem', marginBottom: '1.25rem' }}>
              <h4 style={{ marginBottom: '0.75rem', color: 'var(--accent)' }}>🎁 Loyalty Program</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', textAlign: 'center' }}>
                <div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent)' }}>{viewCustomer.loyaltyPoints || 0}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Points Earned</div>
                </div>
                <div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary)' }}>Rs {loyaltyDiscount(viewCustomer.loyaltyPoints || 0)}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Available Discount</div>
                </div>
                <div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)' }}>Rs {(viewCustomer.totalSpent || 0).toFixed(0)}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Spent</div>
                </div>
              </div>
              <div style={{ marginTop: '0.75rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                💡 Every Rs.100 spent = 1 point · 100 points = Rs.100 discount
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { openEdit(viewCustomer); setViewCustomer(null); }}>✏️ Edit</button>
              <button className="btn btn-danger" style={{ flex: 1 }} onClick={() => setViewCustomer(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 className="text-gradient">Customer Accounts & Loyalty</h1>
          <p style={{ color: 'var(--text-muted)' }}>Register customers, track loyalty points, and view purchase history.</p>
        </div>
        <button className="btn btn-primary" onClick={showForm ? () => setShowForm(false) : openAdd}>
          {showForm ? 'Cancel' : '+ Register Customer'}
        </button>
      </div>

      {/* Loyalty Info Banner */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary)' }}>{customers.length}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Customers</div>
        </div>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent)' }}>
            {customers.reduce((s, c) => s + (c.loyaltyPoints || 0), 0)}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Points Issued</div>
        </div>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--secondary)' }}>
            Rs {customers.reduce((s, c) => s + (c.totalSpent || 0), 0).toFixed(0)}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Revenue from Customers</div>
        </div>
      </div>

      {showForm && (
        <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
          <h3>{editingId ? '✏️ Edit Customer' : '+ Register New Customer'}</h3>
          <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input type="text" className="form-control" placeholder="Customer full name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <input type="text" className="form-control" placeholder="+94 77 1234567" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-control" placeholder="customer@gmail.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input type="text" className="form-control" placeholder="City / Area" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <button type="submit" className="btn btn-success" style={{ width: '100%' }}>
                {editingId ? '💾 Update Customer' : '💾 Save Customer Profile'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="form-group" style={{ marginBottom: '1.5rem' }}>
        <input type="text" className="form-control" placeholder="🔍 Search customer by name, phone, or email..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Customer Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Loyalty Points 🎁</th>
              <th>Total Spent</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No customers registered yet.</td></tr>
            ) : (
              filtered.map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 700 }}>{c.name}</td>
                  <td>{c.phone}</td>
                  <td>{c.email || '—'}</td>
                  <td>
                    <span style={{ padding: '0.25rem 0.6rem', borderRadius: '12px', backgroundColor: 'rgba(245,158,11,0.15)', color: 'var(--accent)', fontWeight: 700 }}>
                      {c.loyaltyPoints || 0} pts
                    </span>
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>Rs {(c.totalSpent || 0).toFixed(2)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => setViewCustomer(c)}>View</button>
                      <button className="btn btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => openEdit(c)}>Edit</button>
                      <button className="btn btn-danger" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => handleDelete(c.id)}>Delete</button>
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
