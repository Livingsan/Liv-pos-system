import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../api';

interface Product {
  id: string;
  name: string;
  barcode: string;
  sellingPrice: number;
  discountType?: 'NONE' | 'PERCENTAGE' | 'FIXED';
  discountValue?: number;
  discountAmount?: number;
  finalPrice?: number;
  stockQuantity: number;
  pricingType?: 'UNIT' | 'WEIGHT';
  unit?: string;
  imageUrl?: string;
}

interface CartItem extends Product {
  quantity: number;
  unitPrice: number;
  originalUnitPrice: number;
}

interface ReceiptItem extends CartItem {
  totalPrice: number;
}

interface Receipt {
  invoiceNumber: string;
  dateTime: string;
  cashierName: string;
  items: ReceiptItem[];
  subtotal: number;
  tax: number;
  total: number;
  paidAmount: number;
  change: number;
  loyaltyDiscount?: number;
  loyaltyPointsRedeemed?: number;
}

const normalizeQuantity = (value: number) => {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 1000) / 1000;
};

const formatQuantity = (value: number, unit?: string, precision = 3) => {
  if (unit === 'Piece' || unit === 'Pcs') {
    return Number.isInteger(value) ? `${value}` : value.toFixed(precision).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
  }

  return value.toFixed(precision).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
};

const getDisplayUnit = (product: Product) => product.unit || (product.pricingType === 'WEIGHT' ? 'Kg' : 'Piece');

export function POS() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [paidAmount, setPaidAmount] = useState('');
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [weightProduct, setWeightProduct] = useState<Product | null>(null);
  const [weightValue, setWeightValue] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customer, setCustomer] = useState<{ id: string; name: string; phone: string; loyaltyPoints: number; totalSpent: number } | null>(null);
  const [loyaltyRedemption, setLoyaltyRedemption] = useState(0);
  const [customerSearchError, setCustomerSearchError] = useState('');
  const receiptRef = useRef<HTMLDivElement>(null);

  const settings = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('posSettings') || '{}'); } catch { return {}; }
  }, []);
  const storeName = settings.storeName || 'LivPOS Supermarket';
  const taxRate = parseFloat(settings.taxRate || '0');
  const receiptFooter = settings.receiptFooter || 'Thank you for shopping with us!';

  useEffect(() => {
    api.get('/products')
      .then(res => setProducts(res.data || []))
      .catch(err => console.error('Failed to fetch products', err));
  }, []);

  const filteredProducts = products.filter(p =>
    p.name?.toLowerCase().includes(search.toLowerCase()) ||
    (p.barcode || '').includes(search)
  );

  const canSell = (product: Product) => product.stockQuantity > 0;

  const addProduct = (product: Product, quantity: number) => {
    if (quantity <= 0) return;
    if (quantity > product.stockQuantity + 0.000001) return;
    const unitPrice = product.finalPrice ?? product.sellingPrice ?? 0;

    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        const nextQty = normalizeQuantity(existing.quantity + quantity);
        if (nextQty > product.stockQuantity + 0.000001) return prev;
        return prev.map(item => item.id === product.id ? { ...item, quantity: nextQty } : item);
      }
      return [...prev, {
        ...product,
        quantity: normalizeQuantity(quantity),
        unitPrice,
        originalUnitPrice: product.sellingPrice || 0
      }];
    });
  };

  const handleProductClick = (product: Product) => {
    if (!canSell(product)) return;
    if (product.pricingType === 'WEIGHT') {
      setWeightProduct(product);
      setWeightValue(product.unit === 'Gram' ? '100' : '0.250');
      return;
    }
    addProduct(product, 1);
  };

  const searchCustomerByPhone = async () => {
    if (!customerPhone.trim()) {
      setCustomerSearchError('Enter a phone number to search.');
      return;
    }
    setCustomerSearchError('');
    try {
      const res = await api.get(`/customers/phone/${encodeURIComponent(customerPhone.trim())}`);
      setCustomer(res.data);
      setCustomerSearchError('');
      setLoyaltyRedemption(0);
    } catch (err: any) {
      setCustomer(null);
      if (err?.response?.status === 404) {
        setCustomerSearchError('Customer not found. Register them in the Customers section.');
      } else {
        setCustomerSearchError('Failed to search customer.');
      }
    }
  };

  const getAvailableLoyaltyDiscount = () => {
    return customer ? customer.loyaltyPoints : 0;
  };

  const confirmLoyaltyRedemption = (points: number) => {
    const maxRedeemablePoints = Math.min(getAvailableLoyaltyDiscount(), Math.floor(total));
    const value = Math.max(0, Math.min(points, maxRedeemablePoints));
    setLoyaltyRedemption(value);
  };

  const confirmWeightAdd = () => {
    if (!weightProduct) return;
    const entered = Number(weightValue);
    if (!Number.isFinite(entered) || entered <= 0) {
      alert('Enter a valid weight greater than zero.');
      return;
    }
    if (entered > weightProduct.stockQuantity + 0.000001) {
      alert(`Only ${formatQuantity(weightProduct.stockQuantity, weightProduct.unit)} available.`);
      return;
    }
    addProduct(weightProduct, entered);
    setWeightProduct(null);
    setWeightValue('');
  };

  const updateQty = (id: string, delta: number) => {
    setCart(prev => prev
      .map(item => {
        if (item.id !== id) return item;
        const nextQty = normalizeQuantity(item.quantity + delta);
        if (nextQty <= 0) return null;
        const product = products.find(p => p.id === id);
        const stock = product?.stockQuantity || item.stockQuantity;
        if (nextQty > stock + 0.000001) return item;
        return { ...item, quantity: nextQty };
      })
      .filter((item): item is CartItem => Boolean(item))
    );
  };

  const setQty = (id: string, value: string) => {
    const nextValue = Number(value);
    if (!Number.isFinite(nextValue)) return;
    setCart(prev => prev
      .map(item => {
        if (item.id !== id) return item;
        const product = products.find(p => p.id === id);
        const stock = product?.stockQuantity || item.stockQuantity;
        if (nextValue <= 0 || nextValue > stock + 0.000001) return item;
        return { ...item, quantity: normalizeQuantity(nextValue) };
      })
    );
  };

  const removeFromCart = (id: string) => setCart(prev => prev.filter(item => item.id !== id));

  const subtotal = cart.reduce((sum, item) => sum + ((item.unitPrice || 0) * item.quantity), 0);
  const taxAmount = subtotal * (taxRate / 100);
  const discountTotal = loyaltyRedemption;
  const total = Math.max(0, subtotal + taxAmount - discountTotal);
  const paid = parseFloat(paidAmount) || 0;
  const change = Math.max(0, paid - total);
  const redeemablePoints = Math.min(getAvailableLoyaltyDiscount(), Math.floor(total));

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (paid < total && paid > 0) {
      alert(`Insufficient payment. Total is Rs ${total.toFixed(2)}`);
      return;
    }

    setLoading(true);
    try {
      const userStr = localStorage.getItem('user');
      const currentUser = userStr ? JSON.parse(userStr) : null;
      const activeBranch = localStorage.getItem('activeBranch') || 'Colombo Main Branch';

      const saleItems = cart.map(item => ({
        productId: item.id,
        productName: item.name,
        quantity: item.quantity,
        pricingType: item.pricingType || 'UNIT',
        unit: getDisplayUnit(item),
        originalUnitPrice: item.originalUnitPrice || item.sellingPrice || 0,
        discountType: item.discountType || 'NONE',
        discountValue: item.discountValue || 0,
        discountAmount: item.discountAmount || 0,
        unitPrice: item.unitPrice || 0,
        totalPrice: (item.unitPrice || 0) * item.quantity
      }));

      const payload: any = {
        items: saleItems,
        totalAmount: total,
        paidAmount: paid || total,
        change,
        cashierName: currentUser?.name || 'Cashier',
        branchName: activeBranch
      };
      if (customer) {
        payload.customerId = customer.id;
        payload.customerPhone = customer.phone;
        payload.loyaltyPointsRedeemed = loyaltyRedemption;
        payload.loyaltyDiscount = loyaltyRedemption;
      } else if (customerPhone.trim()) {
        payload.customerPhone = customerPhone.trim();
        payload.loyaltyPointsRedeemed = loyaltyRedemption;
        payload.loyaltyDiscount = loyaltyRedemption;
      }

      const res = await api.post('/sales', payload);
      const saleData = res.data;
      const receiptItems: ReceiptItem[] = (saleData.items || cart).map((item: any) => ({
        ...item,
        quantity: item.quantity,
        unitPrice: item.unitPrice || item.originalUnitPrice || item.sellingPrice || 0,
        originalUnitPrice: item.originalUnitPrice || item.unitPrice || item.sellingPrice || 0,
        totalPrice: item.totalPrice || (item.unitPrice || 0) * item.quantity
      }));

      setReceipt({
        invoiceNumber: saleData.invoiceNumber || `INV-${Date.now() % 1000000}`,
        dateTime: saleData.dateTime || new Date().toISOString(),
        cashierName: currentUser?.name || 'Cashier',
        items: receiptItems,
        subtotal,
        tax: taxAmount,
        total,
        paidAmount: paid || total,
        change,
        loyaltyDiscount: saleData.loyaltyDiscount || 0,
        loyaltyPointsRedeemed: saleData.loyaltyPointsRedeemed || 0
      });

      setCart([]);
      setPaidAmount('');
      setCustomerPhone('');
      setCustomer(null);
      setLoyaltyRedemption(0);
      const newProducts = await api.get('/products');
      setProducts(newProducts.data || []);
    } catch (err) {
      console.error('Checkout failed', err);
      alert('Checkout failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    const printContent = receiptRef.current?.innerHTML;
    if (!printContent) return;
    const w = window.open('', '_blank', 'width=400,height=600');
    if (!w) return;
    w.document.write(`
      <html><head><title>Receipt</title><style>
        body { font-family: 'Courier New', monospace; font-size: 12px; padding: 10px; max-width: 320px; margin: 0 auto; }
        h2, p, div { margin: 2px 0; }
        .divider { border-top: 1px dashed #000; margin: 6px 0; }
        .row { display: flex; justify-content: space-between; }
        .center { text-align: center; }
        .bold { font-weight: bold; }
      </style></head><body>${printContent}</body></html>
    `);
    w.document.close();
    w.focus();
    setTimeout(() => { w.print(); w.close(); }, 300);
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', gap: '2rem', height: '100%', alignItems: 'flex-start' }}>
      {weightProduct && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 1050, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '420px', padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Add Weight</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>{weightProduct.name}</p>
            <div className="form-group">
              <label className="form-label">Weight ({getDisplayUnit(weightProduct)})</label>
              <input
                type="number"
                className="form-control"
                min="0.001"
                step={weightProduct.unit === 'Gram' ? '1' : '0.001'}
                value={weightValue}
                onChange={e => setWeightValue(e.target.value)}
                autoFocus
              />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={confirmWeightAdd}>Add to Cart</button>
              <button className="btn btn-danger" style={{ flex: 1 }} onClick={() => { setWeightProduct(null); setWeightValue(''); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {receipt && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="glass-panel" style={{ padding: '2rem', width: '360px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
            <div ref={receiptRef} style={{ fontFamily: "'Courier New', monospace", fontSize: '13px' }}>
              <div className="center bold" style={{ fontSize: '16px', marginBottom: '4px', textAlign: 'center', fontWeight: 700 }}>{storeName}</div>
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '11px', marginBottom: '8px' }}>Point of Sale Receipt</div>
              <div className="divider" style={{ borderTop: '1px dashed var(--border)', margin: '8px 0' }} />
              <div className="row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '2px' }}>
                <span>Invoice:</span><span style={{ fontWeight: 700 }}>{receipt.invoiceNumber}</span>
              </div>
              <div className="row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '2px' }}>
                <span>Date:</span><span>{new Date(receipt.dateTime).toLocaleString()}</span>
              </div>
              <div className="row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '8px' }}>
                <span>Cashier:</span><span>{receipt.cashierName}</span>
              </div>
              <div className="divider" style={{ borderTop: '1px dashed var(--border)', margin: '8px 0' }} />
              {receipt.items.map((item, i) => {
                const unit = getDisplayUnit(item);
                const totalPrice = (item.totalPrice || (item.quantity * (item.unitPrice || 0))).toFixed(2);
                const hasDiscount = item.discountAmount && item.discountAmount > 0;
                return (
                  <div key={i} style={{ marginBottom: '4px' }}>
                    <div style={{ fontWeight: 600 }}>{item.name}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                      <span>
                        {item.pricingType === 'WEIGHT'
                          ? `${formatQuantity(item.quantity)} x Rs ${(item.unitPrice || 0).toFixed(2)}/${unit}`
                          : `${formatQuantity(item.quantity)} x Rs ${(item.unitPrice || 0).toFixed(2)}`}
                      </span>
                      <span>Rs {totalPrice}</span>
                    </div>
                    {hasDiscount ? (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)' }}>
                        <span>Original: Rs {(item.originalUnitPrice || 0).toFixed(2)}</span>
                        <span>- Rs {(item.discountAmount || 0).toFixed(2)} per unit</span>
                      </div>
                    ) : null}
                  </div>
                );
              })}
              <div className="divider" style={{ borderTop: '1px dashed var(--border)', margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '2px' }}>
                <span>Subtotal</span><span>Rs {receipt.subtotal.toFixed(2)}</span>
              </div>
              {receipt.tax > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '2px' }}>
                  <span>Tax ({taxRate}%)</span><span>Rs {receipt.tax.toFixed(2)}</span>
                </div>
              )}
              {receipt.loyaltyDiscount && receipt.loyaltyDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '2px', color: 'var(--accent)' }}>
                  <span>Loyalty Discount</span><span>- Rs {receipt.loyaltyDiscount.toFixed(2)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '14px', margin: '6px 0' }}>
                <span>TOTAL</span><span>Rs {receipt.total.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '2px' }}>
                <span>Paid</span><span>Rs {receipt.paidAmount.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--primary)', fontWeight: 600 }}>
                <span>Change</span><span>Rs {receipt.change.toFixed(2)}</span>
              </div>
              <div className="divider" style={{ borderTop: '1px dashed var(--border)', margin: '8px 0' }} />
              <div style={{ textAlign: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>{receiptFooter}</div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handlePrint}>Print Receipt</button>
              <button className="btn btn-danger" style={{ flex: 1 }} onClick={() => setReceipt(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ flex: 2, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div style={{ marginBottom: '1rem' }}>
          <h1 className="text-gradient">Point of Sale</h1>
          <p style={{ color: 'var(--text-muted)' }}>Sell packaged goods and fresh produce in one unified checkout.</p>
        </div>

        <div className="form-group" style={{ marginTop: '0.25rem' }}>
          <input
            type="text"
            className="form-control"
            placeholder="Search product name or scan barcode..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            autoFocus
          />
        </div>

        <div style={{ flex: 1, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '1rem', alignContent: 'start' }}>
          {filteredProducts.map(p => {
            const unit = getDisplayUnit(p);
            return (
              <button
                key={p.id}
                type="button"
                className="glass-panel"
                style={{
                  padding: '1rem',
                  cursor: canSell(p) ? 'pointer' : 'not-allowed',
                  transition: 'var(--transition)',
                  opacity: canSell(p) ? 1 : 0.5,
                  textAlign: 'left',
                  border: 'none'
                }}
                onClick={() => handleProductClick(p)}
                onMouseOver={e => canSell(p) && (e.currentTarget.style.transform = 'translateY(-3px)')}
                onMouseOut={e => (e.currentTarget.style.transform = 'translateY(0)')}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--bg-secondary)', overflow: 'hidden', flexShrink: 0 }}>
                    {p.imageUrl ? <img src={p.imageUrl} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ fontSize: '0.95rem', marginBottom: '0.25rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', margin: 0 }}>{p.barcode}</p>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 'bold', color: 'var(--primary)', fontSize: '0.95rem' }}>
                    {p.discountAmount && p.discountAmount > 0 ? (
                      p.pricingType === 'WEIGHT'
                        ? `Rs ${(p.finalPrice || p.sellingPrice || 0).toFixed(2)} / ${unit}`
                        : `Rs ${(p.finalPrice || p.sellingPrice || 0).toFixed(2)} each`
                    ) : (
                      p.pricingType === 'WEIGHT'
                        ? `Rs ${(p.sellingPrice || 0).toFixed(2)} / ${unit}`
                        : `Rs ${(p.sellingPrice || 0).toFixed(2)} each`
                    )}
                  </span>
                  {p.discountAmount && p.discountAmount > 0 ? (
                    <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--accent)', marginTop: '0.25rem' }}>
                      {p.discountType === 'PERCENTAGE'
                        ? `${p.discountValue}% discount`
                        : `Rs ${p.discountValue} discount`}
                    </span>
                  ) : null}
                  <span style={{ fontSize: '0.75rem', color: canSell(p) ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                    {canSell(p) ? `${formatQuantity(p.stockQuantity, unit)} left` : 'Out'}
                  </span>
                </div>
              </button>
            );
          })}
          {filteredProducts.length === 0 && (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              No products found. Try a different search.
            </div>
          )}
        </div>
      </div>

      <div className="glass-panel" style={{ flex: 1, padding: '1.5rem', display: 'flex', flexDirection: 'column', minWidth: '320px', position: 'sticky', top: '1rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>Current Sale</h2>

        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <label className="form-label">Enter Customer Phone Number</label>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <input
              type="text"
              className="form-control"
              placeholder="+94 77 1234567"
              value={customerPhone}
              onChange={e => setCustomerPhone(e.target.value)}
            />
            <button className="btn btn-primary" type="button" onClick={searchCustomerByPhone} style={{ flexShrink: 0 }}>
              Search
            </button>
          </div>
          {customerSearchError ? (
            <div style={{ marginTop: '0.5rem', color: 'var(--danger)', fontSize: '0.85rem' }}>{customerSearchError}</div>
          ) : null}
        </div>

        {customer ? (
          <div style={{ background: 'rgba(14,165,233,0.08)', padding: '1rem', borderRadius: '12px', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', gap: '0.5rem' }}>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Customer</div>
                <div style={{ fontWeight: 700 }}>{customer.name}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Phone</div>
                <div style={{ fontWeight: 700 }}>{customer.phone}</div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div style={{ background: 'rgba(249,115,22,0.08)', padding: '0.75rem', borderRadius: '10px' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Loyalty Points</div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{customer.loyaltyPoints} pts</div>
              </div>
              <div style={{ background: 'rgba(34,197,94,0.08)', padding: '0.75rem', borderRadius: '10px' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Available Discount</div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>Rs {getAvailableLoyaltyDiscount()}</div>
              </div>
            </div>
            <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Purchase history summary: Total spent Rs {customer.totalSpent.toFixed(2)}, {customer.loyaltyPoints} points available.
            </div>
          </div>
        ) : null}

        {customer ? (
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label">Redeem Points</label>
            <input
              type="number"
              className="form-control"
              min={0}
              max={redeemablePoints}
              step={1}
              value={loyaltyRedemption}
              onChange={e => confirmLoyaltyRedemption(Number(e.target.value))}
            />
            <small style={{ color: 'var(--text-muted)' }}>
              Use up to {redeemablePoints} points for Rs {redeemablePoints} discount.
            </small>
           </div>
        ) : null}

        <div style={{ flex: 1, overflowY: 'auto', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', margin: '0.5rem 0', padding: '0.75rem 0' }}>
          {cart.length === 0 ? (
            <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', flexDirection: 'column', gap: '0.5rem' }}>
              <span style={{ fontSize: '2rem' }}></span>
              <span>Cart is empty</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {cart.map(item => {
                const unit = getDisplayUnit(item);
                const lineTotal = item.quantity * (item.unitPrice || 0);
                const hasDiscount = item.discountAmount && item.discountAmount > 0;
                return (
                  <div key={item.id} style={{ padding: '0.85rem', background: 'var(--bg-secondary)', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{item.name}</span>
                      <button onClick={() => removeFromCart(item.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)', fontSize: '1rem', padding: '0' }}>x</button>
                    </div>
                    {item.pricingType === 'WEIGHT' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Weight</span>
                          <span style={{ color: 'var(--text-muted)' }}>Price: Rs {(item.unitPrice || 0).toFixed(2)} per {unit}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <input
                            type="number"
                            className="form-control"
                            step={unit === 'Gram' || unit === 'ml' ? '1' : '0.001'}
                            min="0"
                            placeholder="Enter Weight"
                            value={item.quantity}
                            onChange={e => setQty(item.id, e.target.value)}
                            style={{ padding: '0.45rem 0.6rem', textAlign: 'center', flex: 1 }}
                          />
                          <span style={{ fontWeight: 600, color: 'var(--text)', minWidth: '40px' }}>{unit}</span>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <button className="btn btn-primary" style={{ padding: '0.2rem 0.55rem', fontSize: '0.85rem' }} onClick={() => updateQty(item.id, -1)}>-</button>
                          <span style={{ fontWeight: 700, minWidth: '32px', textAlign: 'center' }}>{item.quantity}</span>
                          <button className="btn btn-primary" style={{ padding: '0.2rem 0.55rem', fontSize: '0.85rem' }} onClick={() => updateQty(item.id, 1)}>+</button>
                        </div>
                        <span style={{ fontWeight: 700, color: 'var(--primary)' }}>x {formatQuantity(item.quantity, 'Piece')}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.55rem', fontSize: '0.9rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>
                        {item.pricingType === 'WEIGHT'
                          ? `${(item.unitPrice || 0).toFixed(2)} / ${unit}`
                          : `${(item.unitPrice || 0).toFixed(2)} each`}
                      </span>
                      <span style={{ fontWeight: 700, color: 'var(--primary)' }}>Rs {lineTotal.toFixed(2)}</span>
                    </div>
                    {hasDiscount ? (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.35rem', fontSize: '0.8rem', color: 'var(--accent)' }}>
                        <span>Saved Rs {(item.discountAmount || 0).toFixed(2)} per unit</span>
                        <span>Orig Rs {(item.originalUnitPrice || 0).toFixed(2)}</span>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ marginTop: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.9rem' }}>
            <span>Subtotal</span><span>Rs {subtotal.toFixed(2)}</span>
          </div>
          {taxRate > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              <span>Tax ({taxRate}%)</span><span>Rs {taxAmount.toFixed(2)}</span>
            </div>
          )}
          {discountTotal > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.9rem', color: 'var(--accent)' }}>
              <span>Loyalty Discount</span><span>- Rs {discountTotal.toFixed(2)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.25rem', marginBottom: '1rem', paddingTop: '0.5rem', borderTop: '2px solid var(--border)' }}>
            <span>Total</span>
            <span style={{ color: 'var(--primary)' }}>Rs {total.toFixed(2)}</span>
          </div>

          <div className="form-group" style={{ marginBottom: '0.75rem' }}>
            <label className="form-label">Cash Received (Rs)</label>
            <input
              type="number"
              className="form-control"
              placeholder="Enter amount paid"
              value={paidAmount}
              onChange={e => setPaidAmount(e.target.value)}
              min={0}
            />
          </div>
          {paid > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontWeight: 600, color: 'var(--success)' }}>
              <span>Change</span><span>Rs {change.toFixed(2)}</span>
            </div>
          )}

          <button
            className="btn btn-success"
            style={{ width: '100%', padding: '1rem', fontSize: '1rem', fontWeight: 700 }}
            onClick={handleCheckout}
            disabled={cart.length === 0 || loading}
          >
            {loading ? 'Processing...' : 'Complete Sale'}
          </button>
        </div>
      </div>
    </div>
  );
}
