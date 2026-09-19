import { useEffect, useState } from 'react';
import api from '../api';

interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierName: string;
  productName: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  status: string;
  createdAt: string;
}

const formatQuantity = (value: number) => {
  if (Number.isInteger(value)) return `${value}`;
  return Number(value).toFixed(3).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
};

export function PurchaseOrders() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ supplierId: '', supplierName: '', productId: '', productName: '', quantity: 1, unitCost: 0 });

  const fetchData = async () => {
    try {
      const [poRes, supRes, prodRes] = await Promise.all([
        api.get('/purchase-orders'),
        api.get('/suppliers'),
        api.get('/products')
      ]);
      setOrders(poRes.data || []);
      setSuppliers(supRes.data || []);
      setProducts(prodRes.data || []);
    } catch (err) {
      console.error('Error fetching PO data', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const selectedSup = suppliers.find(s => s.id === form.supplierId);
      const selectedProd = products.find(p => p.id === form.productId);

      await api.post('/purchase-orders', {
        ...form,
        supplierName: selectedSup?.name || 'Vendor',
        productName: selectedProd?.name || 'Item'
      });
      setShowAdd(false);
      fetchData();
    } catch (err) {
      console.error('Error creating PO', err);
    }
  };

  const handleReceive = async (id: string) => {
    try {
      await api.put(`/purchase-orders/${id}/receive`);
      fetchData();
      alert('Stock received and added to inventory stock!');
    } catch (err) {
      console.error('Error receiving PO', err);
    }
  };

  const getProductUnit = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product?.pricingType === 'WEIGHT' ? product?.unit || 'Kg' : 'Pieces';
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 className="text-gradient">Purchase Orders (PO)</h1>
          <p style={{ color: 'var(--text-muted)' }}>Order inventory stock from suppliers and approve incoming deliveries.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : 'Create Purchase Order'}
        </button>
      </div>

      {showAdd && (
        <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
          <h3>Create New Purchase Order</h3>
          <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Supplier</label>
              <select className="form-control" value={form.supplierId} onChange={e => setForm({...form, supplierId: e.target.value})} required>
                <option value="">Select Supplier</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Product</label>
              <select className="form-control" value={form.productId} onChange={e => setForm({...form, productId: e.target.value})} required>
                <option value="">Select Product</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} (Stock: {formatQuantity(p.stockQuantity)} {p.pricingType === 'WEIGHT' ? (p.unit || 'Kg') : 'Pieces'})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Quantity to Order</label>
              <input type="number" min="0.001" step="0.001" className="form-control" value={form.quantity} onChange={e => setForm({...form, quantity: Number(e.target.value)})} required />
              <small style={{ color: 'var(--text-muted)' }}>Use decimals for weight products.</small>
            </div>
            <div className="form-group">
              <label className="form-label">Unit Cost (Rs)</label>
              <input type="number" step="0.01" className="form-control" value={form.unitCost} onChange={e => setForm({...form, unitCost: Number(e.target.value)})} required />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <button type="submit" className="btn btn-success" style={{ width: '100%' }}>Submit Purchase Order</button>
            </div>
          </form>
        </div>
      )}

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>PO #</th>
              <th>Supplier</th>
              <th>Product</th>
              <th>Quantity</th>
              <th>Total Cost</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No purchase orders created yet.
                </td>
              </tr>
            ) : (
              orders.map(po => (
                <tr key={po.id}>
                  <td style={{ fontWeight: 600 }}>{po.poNumber}</td>
                  <td>{po.supplierName}</td>
                  <td>{po.productName}</td>
                  <td>{formatQuantity(po.quantity)} {getProductUnit((po as any).productId || '')}</td>
                  <td style={{ fontWeight: 'bold' }}>Rs {(po.totalCost || 0).toFixed(2)}</td>
                  <td>
                    <span style={{
                      padding: '0.25rem 0.5rem',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: po.status === 'RECEIVED' ? 'rgba(34,197,94,0.1)' : 'rgba(245,158,11,0.1)',
                      color: po.status === 'RECEIVED' ? 'var(--success)' : 'var(--accent)'
                    }}>
                      {po.status}
                    </span>
                  </td>
                  <td>
                    {po.status !== 'RECEIVED' && (
                      <button className="btn btn-success" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => handleReceive(po.id)}>
                        Receive Stock
                      </button>
                    )}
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
