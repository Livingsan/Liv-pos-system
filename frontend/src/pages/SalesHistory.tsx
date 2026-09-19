import { useEffect, useRef, useState } from 'react';
import api from '../api';

interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  pricingType?: 'UNIT' | 'WEIGHT';
  unit?: string;
}

interface Sale {
  id: string;
  invoiceNumber?: string;
  totalAmount: number;
  paidAmount?: number;
  change?: number;
  dateTime?: string;
  cashierName?: string;
  items: SaleItem[];
}

const formatQuantity = (value: number, unit?: string) => {
  const text = Number.isInteger(value)
    ? `${value}`
    : value.toFixed(3).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
  if (!unit) return text;
  return `${text} ${unit}`;
};

const formatUnit = (item: SaleItem) => item.unit || (item.pricingType === 'WEIGHT' ? 'Kg' : 'Piece');

export function SalesHistory() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [search, setSearch] = useState('');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  const settings = (() => {
    try { return JSON.parse(localStorage.getItem('posSettings') || '{}'); } catch { return {}; }
  })();
  const storeName = settings.storeName || 'LivPOS Supermarket';
  const receiptFooter = settings.receiptFooter || 'Thank you for shopping with us!';

  useEffect(() => {
    api.get('/sales')
      .then(res => setSales(res.data || []))
      .catch(err => console.error('Error fetching sales', err));
  }, []);

  const filteredSales = sales.filter(s => {
    const inv = s.invoiceNumber || s.id || '';
    const cashier = s.cashierName || '';
    const q = search.toLowerCase();
    return inv.toLowerCase().includes(q) || cashier.toLowerCase().includes(q);
  });

  const handlePrint = () => {
    const content = receiptRef.current?.innerHTML;
    if (!content) return;
    const w = window.open('', '_blank', 'width=400,height=600');
    if (!w) return;
    w.document.write(`
      <html><head><title>Receipt</title><style>
        body { font-family: 'Courier New', monospace; font-size: 12px; padding: 10px; max-width: 300px; margin: 0 auto; }
        .row { display: flex; justify-content: space-between; margin: 2px 0; }
        .center { text-align: center; }
        .bold { font-weight: bold; }
        .divider { border-top: 1px dashed #000; margin: 6px 0; }
      </style></head><body>${content}</body></html>
    `);
    w.document.close();
    w.focus();
    setTimeout(() => { w.print(); w.close(); }, 300);
  };

  return (
    <div className="animate-fade-in">
      {selectedSale && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ padding: '2rem', width: '380px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div ref={receiptRef}>
              <div style={{ textAlign: 'center', fontFamily: "'Courier New', monospace" }}>
                <div style={{ fontSize: '16px', fontWeight: 700, marginBottom: '4px' }}>{storeName}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px' }}>Official Receipt</div>
              </div>
              <div style={{ borderTop: '1px dashed var(--border)', margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '3px' }}>
                <span>Invoice:</span><strong>{selectedSale.invoiceNumber || `INV-${selectedSale.id?.slice(0,6)}`}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '3px' }}>
                <span>Date:</span><span>{selectedSale.dateTime ? new Date(selectedSale.dateTime).toLocaleString() : 'N/A'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
                <span>Cashier:</span><span>{selectedSale.cashierName || 'Staff'}</span>
              </div>
              <div style={{ borderTop: '1px dashed var(--border)', margin: '8px 0' }} />
              {(selectedSale.items || []).map((item, i) => {
                const unit = formatUnit(item);
                const lineTotal = (item.totalPrice || item.quantity * item.unitPrice || 0).toFixed(2);
                return (
                  <div key={i} style={{ marginBottom: '6px', fontFamily: "'Courier New', monospace" }}>
                    <div style={{ fontWeight: 600, fontSize: '13px' }}>{item.productName}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-muted)' }}>
                      <span>
                        {item.pricingType === 'WEIGHT'
                          ? `${formatQuantity(item.quantity, unit)} x Rs ${(item.unitPrice || 0).toFixed(2)}/${unit}`
                          : `${formatQuantity(item.quantity, 'Piece')} x Rs ${(item.unitPrice || 0).toFixed(2)}`}
                      </span>
                      <span>Rs {lineTotal}</span>
                    </div>
                  </div>
                );
              })}
              <div style={{ borderTop: '1px dashed var(--border)', margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '15px', margin: '6px 0' }}>
                <span>TOTAL</span><span>Rs {(selectedSale.totalAmount || 0).toFixed(2)}</span>
              </div>
              {selectedSale.paidAmount != null && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '2px' }}>
                  <span>Paid</span><span>Rs {(selectedSale.paidAmount || 0).toFixed(2)}</span>
                </div>
              )}
              {selectedSale.change != null && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--primary)', fontWeight: 600 }}>
                  <span>Change</span><span>Rs {(selectedSale.change || 0).toFixed(2)}</span>
                </div>
              )}
              <div style={{ borderTop: '1px dashed var(--border)', margin: '8px 0' }} />
              <div style={{ textAlign: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>{receiptFooter}</div>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handlePrint}>Print Receipt</button>
              <button className="btn btn-danger" style={{ flex: 1 }} onClick={() => setSelectedSale(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 className="text-gradient">Sales History & Receipts</h1>
          <p style={{ color: 'var(--text-muted)' }}>View past transactions and print receipts with unit and weight breakdowns.</p>
        </div>
        <div style={{ background: 'var(--bg-secondary)', padding: '0.5rem 1rem', borderRadius: '8px', fontWeight: 600, color: 'var(--primary)' }}>
          Total: {sales.length} sales
        </div>
      </div>

      <div className="form-group" style={{ marginBottom: '1.5rem' }}>
        <input
          type="text"
          className="form-control"
          placeholder="Search by Invoice # or Cashier name..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Invoice #</th>
              <th>Date & Time</th>
              <th>Cashier</th>
              <th>Items</th>
              <th>Total Amount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredSales.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  {search ? 'No sales matching your search.' : 'No sales recorded yet.'}
                </td>
              </tr>
            ) : (
              filteredSales.map(sale => {
                const formattedDate = sale.dateTime ? new Date(sale.dateTime).toLocaleString() : 'N/A';
                const cashier = sale.cashierName || 'Staff';
                const invoice = sale.invoiceNumber || `INV-${sale.id ? sale.id.substring(0, 6) : '001'}`;
                return (
                  <tr key={sale.id}>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{invoice}</td>
                    <td style={{ fontSize: '0.85rem' }}>{formattedDate}</td>
                    <td>{cashier}</td>
                    <td>
                      <span style={{ padding: '0.2rem 0.5rem', background: 'rgba(34,197,94,0.1)', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)' }}>
                        {sale.items?.length || 0} items
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '1rem' }}>Rs {(sale.totalAmount || 0).toFixed(2)}</td>
                    <td>
                      <button
                        className="btn btn-primary"
                        style={{ padding: '0.3rem 0.75rem', fontSize: '0.8rem' }}
                        onClick={() => setSelectedSale(sale)}
                      >
                        View Receipt
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
