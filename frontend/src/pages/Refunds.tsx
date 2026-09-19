import { useEffect, useState } from 'react';
import api from '../api';

interface Refund {
  id: string;
  invoiceNumber: string;
  productName: string;
  quantity: number;
  refundAmount: number;
  reason: string;
  createdAt: string;
}

const formatQuantity = (value: number) => {
  if (Number.isInteger(value)) return `${value}`;
  return Number(value).toFixed(3).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
};

export function Refunds() {
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ invoiceNumber: '', productId: '', productName: '', quantity: 1, refundAmount: 0, reason: 'Customer Changed Mind' });

  const fetchData = async () => {
    try {
      const [refRes, prodRes] = await Promise.all([
        api.get('/refunds'),
        api.get('/products')
      ]);
      setRefunds(refRes.data || []);
      setProducts(prodRes.data || []);
    } catch (err) {
      console.error('Error fetching refunds', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const selectedProd = products.find(p => p.id === form.productId);
      await api.post('/refunds', {
        ...form,
        productName: selectedProd?.name || 'Item'
      });
      setShowAdd(false);
      fetchData();
      alert('Refund processed and returned stock added back to inventory!');
    } catch (err) {
      console.error('Error processing refund', err);
    }
  };

  const getUnit = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product?.pricingType === 'WEIGHT' ? product?.unit || 'Kg' : 'Pieces';
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 className="text-gradient">Returns & Refunds</h1>
          <p style={{ color: 'var(--text-muted)' }}>Process product returns and automatically restore inventory stock.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : 'Process New Refund'}
        </button>
      </div>

      {showAdd && (
        <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
          <h3>Process Return / Refund</h3>
          <form onSubmit={handleRefund} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Invoice #</label>
              <input type="text" className="form-control" placeholder="e.g. INV-123456" value={form.invoiceNumber} onChange={e => setForm({...form, invoiceNumber: e.target.value})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Product Returned</label>
              <select className="form-control" value={form.productId} onChange={e => setForm({...form, productId: e.target.value})} required>
                <option value="">Select Product</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.pricingType === 'WEIGHT' ? (p.unit || 'Kg') : 'Pieces'})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Quantity Returned</label>
              <input type="number" min="0.001" step="0.001" className="form-control" value={form.quantity} onChange={e => setForm({...form, quantity: Number(e.target.value)})} required />
              <small style={{ color: 'var(--text-muted)' }}>Use decimals for weight products.</small>
            </div>
            <div className="form-group">
              <label className="form-label">Refund Amount (Rs)</label>
              <input type="number" step="0.01" className="form-control" value={form.refundAmount} onChange={e => setForm({...form, refundAmount: Number(e.target.value)})} required />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Reason for Return</label>
              <input type="text" className="form-control" placeholder="e.g. Damaged box / Expired" value={form.reason} onChange={e => setForm({...form, reason: e.target.value})} required />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <button type="submit" className="btn btn-success" style={{ width: '100%' }}>Confirm Refund & Re-stock</button>
            </div>
          </form>
        </div>
      )}

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Invoice #</th>
              <th>Product</th>
              <th>Qty Returned</th>
              <th>Refund Amount</th>
              <th>Reason</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {refunds.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No refunds issued yet.
                </td>
              </tr>
            ) : (
              refunds.map(r => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 600 }}>{r.invoiceNumber}</td>
                  <td>{r.productName}</td>
                  <td>{formatQuantity(r.quantity)} {getUnit((r as any).productId || '')}</td>
                  <td style={{ fontWeight: 'bold', color: 'var(--danger)' }}>Rs {(r.refundAmount || 0).toFixed(2)}</td>
                  <td>{r.reason}</td>
                  <td>{new Date(r.createdAt).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
