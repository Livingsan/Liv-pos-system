import { useEffect, useState } from 'react';
import api from '../api';

interface Branch {
  id: string;
  name: string;
  code: string;
  location: string;
  phone: string;
  status: string;
}

interface Product {
  id: string;
  name: string;
  barcode: string;
  stockQuantity: number;
  pricingType?: 'UNIT' | 'WEIGHT';
  unit?: string;
  branchStocks?: Record<string, number>;
}

interface StockTransfer {
  id: string;
  productName: string;
  fromBranch: string;
  toBranch: string;
  quantity: number;
  transferDate: string;
  status: string;
}

interface BranchSalesReport {
  branchId: string;
  branchName: string;
  branchCode: string;
  location: string;
  totalSalesCount: number;
  totalRevenue: number;
}

const formatQuantity = (value: number, unit?: string) => {
  const text = Number.isInteger(value)
    ? `${value}`
    : Number(value).toFixed(3).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
  return unit ? `${text} ${unit}` : text;
};

export function Branches() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [salesReports, setSalesReports] = useState<BranchSalesReport[]>([]);
  const [activeTab, setActiveTab] = useState<'inventory' | 'transfer' | 'branches' | 'reports'>('inventory');

  const [showAddBranch, setShowAddBranch] = useState(false);
  const [branchForm, setBranchForm] = useState({ name: '', code: '', location: '', phone: '' });
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);

  const [transferForm, setTransferForm] = useState({
    productId: '',
    fromBranch: 'Colombo Main Branch',
    toBranch: 'Negombo Supermarket',
    quantity: 5
  });

  const fetchData = async () => {
    try {
      const [bRes, pRes, tRes, rRes] = await Promise.all([
        api.get('/branches'),
        api.get('/products'),
        api.get('/branches/transfers'),
        api.get('/branches/sales-report')
      ]);
      setBranches(bRes.data || []);
      setProducts(pRes.data || []);
      setTransfers(tRes.data || []);
      setSalesReports(rRes.data || []);
    } catch (err) {
      console.error('Error loading multi-branch data', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingBranchId) {
        await api.put(`/branches/${editingBranchId}`, branchForm);
      } else {
        await api.post('/branches', branchForm);
      }
      setShowAddBranch(false);
      setEditingBranchId(null);
      setBranchForm({ name: '', code: '', location: '', phone: '' });
      fetchData();
    } catch (err) {
      console.error('Error saving branch', err);
    }
  };

  const handleDeleteBranch = async (id: string) => {
    if (confirm('Are you sure you want to delete this branch?')) {
      try {
        await api.delete(`/branches/${id}`);
        fetchData();
      } catch (err) {
        console.error('Error deleting branch', err);
      }
    }
  };

  const handleStockTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (transferForm.fromBranch === transferForm.toBranch) {
      alert('Source and destination branches must be different!');
      return;
    }
    if (transferForm.quantity <= 0) {
      alert('Transfer quantity must be greater than zero.');
      return;
    }
    try {
      await api.post('/branches/transfer', transferForm);
      alert('Stock transferred successfully!');
      fetchData();
      setTransferForm({ ...transferForm, quantity: 5 });
    } catch (err: any) {
      console.error('Error transferring stock', err);
      alert(err.response?.data || 'Failed to transfer stock.');
    }
  };

  const getProductUnit = (product: Product) => product.pricingType === 'WEIGHT' ? (product.unit || 'Kg') : 'Pieces';

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 className="text-gradient">Multi-Branch Support & Stock Transfers</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage supermarket locations, branch inventory, stock transfers, and branch sales reports.</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '2px solid #E2E8F0', paddingBottom: '0.5rem', flexWrap: 'wrap' }}>
        {[
          { id: 'inventory', label: 'Branch Inventory Breakdown' },
          { id: 'transfer', label: 'Transfer Stock Between Branches' },
          { id: 'reports', label: 'Branch Sales Reports' },
          { id: 'branches', label: 'Manage Store Locations' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className="btn"
            style={{
              padding: '0.6rem 1.25rem',
              fontSize: '0.88rem',
              background: activeTab === tab.id ? 'var(--primary)' : '#ffffff',
              color: activeTab === tab.id ? '#ffffff' : '#64748B',
              border: '1px solid #CBD5E1',
              fontWeight: activeTab === tab.id ? 700 : 500,
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'inventory' && (
        <div className="animate-fade-in">
          <h3 style={{ marginBottom: '1rem' }}>Product Stock Levels Across Branches</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Barcode</th>
                  <th>Total Stock</th>
                  {branches.map(b => (
                    <th key={b.id} style={{ textAlign: 'center' }}>
                      {b.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={3 + branches.length} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      No products found.
                    </td>
                  </tr>
                ) : (
                  products.map(p => {
                    const unit = getProductUnit(p);
                    return (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 700 }}>{p.name}</td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{p.barcode}</td>
                        <td>
                          <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                            {formatQuantity(p.stockQuantity, unit)}
                          </span>
                        </td>
                        {branches.map(b => {
                          const bQty = p.branchStocks?.[b.name] || Math.floor(p.stockQuantity / (branches.length || 1));
                          return (
                            <td key={b.id} style={{ textAlign: 'center' }}>
                              <span style={{
                                padding: '0.25rem 0.6rem',
                                borderRadius: '12px',
                                fontWeight: 700,
                                fontSize: '0.85rem',
                                backgroundColor: bQty < 10 ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)',
                                color: bQty < 10 ? 'var(--danger)' : 'var(--success)'
                              }}>
                                {formatQuantity(bQty, unit)}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'transfer' && (
        <div className="animate-fade-in">
          <div className="glass-panel" style={{ padding: '2rem', maxWidth: '650px', marginBottom: '2rem' }}>
            <h3>Transfer Inventory Between Branches</h3>
            <form onSubmit={handleStockTransfer} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1.25rem' }}>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Select Product to Transfer</label>
                <select
                  className="form-control"
                  value={transferForm.productId}
                  onChange={e => setTransferForm({ ...transferForm, productId: e.target.value })}
                  required
                >
                  <option value="">-- Choose Product --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Total Stock: {formatQuantity(p.stockQuantity, getProductUnit(p))})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">From Source Branch</label>
                <select className="form-control" value={transferForm.fromBranch} onChange={e => setTransferForm({ ...transferForm, fromBranch: e.target.value })} required>
                  {branches.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">To Destination Branch</label>
                <select className="form-control" value={transferForm.toBranch} onChange={e => setTransferForm({ ...transferForm, toBranch: e.target.value })} required>
                  {branches.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                </select>
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Quantity to Transfer</label>
                <input
                  type="number"
                  min="0.001"
                  step="0.001"
                  className="form-control"
                  value={transferForm.quantity}
                  onChange={e => setTransferForm({ ...transferForm, quantity: Number(e.target.value) || 0 })}
                  required
                />
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <button type="submit" className="btn btn-success" style={{ width: '100%', padding: '0.85rem' }}>
                  Execute Stock Transfer
                </button>
              </div>
            </form>
          </div>

          <h3>Transfer Audit History Logs</h3>
          <div className="table-container" style={{ marginTop: '1rem' }}>
            <table>
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Product</th>
                  <th>Source Branch</th>
                  <th>Destination Branch</th>
                  <th>Quantity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transfers.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      No stock transfers recorded yet.
                    </td>
                  </tr>
                ) : (
                  transfers.map(t => {
                    const product = products.find(p => p.name === t.productName);
                    return (
                      <tr key={t.id}>
                        <td style={{ fontSize: '0.85rem' }}>{new Date(t.transferDate).toLocaleString()}</td>
                        <td style={{ fontWeight: 700 }}>{t.productName}</td>
                        <td><span style={{ color: 'var(--danger)', fontWeight: 600 }}>{t.fromBranch}</span></td>
                        <td><span style={{ color: 'var(--primary)', fontWeight: 600 }}>{t.toBranch}</span></td>
                        <td style={{ fontWeight: 700 }}>{formatQuantity(t.quantity, product ? getProductUnit(product) : undefined)}</td>
                        <td>
                          <span style={{ padding: '0.2rem 0.5rem', background: 'rgba(34,197,94,0.1)', color: 'var(--success)', borderRadius: '4px', fontWeight: 600, fontSize: '0.75rem' }}>
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="animate-fade-in">
          <h3 style={{ marginBottom: '1.25rem' }}>Sales Revenue Performance by Branch</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
            {salesReports.map(r => (
              <div key={r.branchId} className="glass-panel" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ margin: 0, color: 'var(--primary)' }}>{r.branchName}</h3>
                  <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '4px', backgroundColor: 'rgba(34,197,94,0.1)', color: 'var(--success)', fontWeight: 700 }}>
                    {r.branchCode}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>{r.location}</p>
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Sales Completed</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{r.totalSalesCount}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Revenue</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--primary)' }}>Rs {(r.totalRevenue || 0).toFixed(2)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'branches' && (
        <div className="animate-fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem', flexWrap: 'wrap' }}>
            <h3>Registered Supermarket Store Branches</h3>
            <button className="btn btn-primary" onClick={() => { setEditingBranchId(null); setBranchForm({ name: '', code: '', location: '', phone: '' }); setShowAddBranch(!showAddBranch); }}>
              {showAddBranch ? 'Cancel' : '+ Add New Branch'}
            </button>
          </div>

          {showAddBranch && (
            <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', maxWidth: '600px' }}>
              <h3>{editingBranchId ? 'Edit Branch' : 'Add Supermarket Branch'}</h3>
              <form onSubmit={handleSaveBranch} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Branch Name</label>
                  <input type="text" className="form-control" placeholder="e.g. Colombo Main Branch" value={branchForm.name} onChange={e => setBranchForm({ ...branchForm, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Branch Code</label>
                  <input type="text" className="form-control" placeholder="e.g. CMB-01" value={branchForm.code} onChange={e => setBranchForm({ ...branchForm, code: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">City / Location</label>
                  <input type="text" className="form-control" placeholder="e.g. Colombo 03" value={branchForm.location} onChange={e => setBranchForm({ ...branchForm, location: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input type="text" className="form-control" placeholder="e.g. +94 11 2345678" value={branchForm.phone} onChange={e => setBranchForm({ ...branchForm, phone: e.target.value })} required />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <button type="submit" className="btn btn-success" style={{ width: '100%' }}>
                    {editingBranchId ? 'Update Branch' : 'Save Branch'}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
            {branches.map(b => (
              <div key={b.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, color: 'var(--primary)' }}>{b.name}</h3>
                  <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '4px', backgroundColor: 'rgba(34,197,94,0.1)', color: 'var(--success)', fontWeight: 700 }}>
                    {b.code}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>Location: {b.location}</p>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>Phone: {b.phone}</p>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                  <button className="btn btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', flex: 1 }} onClick={() => { setEditingBranchId(b.id); setBranchForm({ name: b.name, code: b.code, location: b.location, phone: b.phone }); setShowAddBranch(true); }}>
                    Edit
                  </button>
                  <button className="btn btn-danger" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', flex: 1 }} onClick={() => handleDeleteBranch(b.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


