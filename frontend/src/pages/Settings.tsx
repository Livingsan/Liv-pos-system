import { useState, useEffect } from 'react';

const SETTINGS_KEY = 'posSettings';

const defaultSettings = {
  storeName: 'LivPOS Supermarket',
  currency: 'Rs',
  taxRate: '0',
  receiptFooter: 'Thank you for shopping at LivPOS! Please come again.',
  address: 'Colombo, Sri Lanka',
  phone: '+94 11 000 0000',
};

export function Settings() {
  const [form, setForm] = useState(defaultSettings);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (stored) {
      try { setForm({ ...defaultSettings, ...JSON.parse(stored) }); } catch {}
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(form));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleReset = () => {
    setForm(defaultSettings);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(defaultSettings));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-gradient">Store Settings</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Configure your store information, currency, and receipt details.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', maxWidth: '900px' }}>
        {/* Store Information */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 style={{ marginBottom: '1.5rem', fontWeight: 600 }}>Store Information</h3>
          <form onSubmit={handleSave} id="settings-form">
            <div className="form-group">
              <label className="form-label">Store Name</label>
              <input
                type="text"
                className="form-control"
                value={form.storeName}
                onChange={e => setForm({ ...form, storeName: e.target.value })}
                placeholder="e.g. LivPOS Supermarket"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Store Address</label>
              <input
                type="text"
                className="form-control"
                value={form.address}
                onChange={e => setForm({ ...form, address: e.target.value })}
                placeholder="e.g. Colombo, Sri Lanka"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="text"
                className="form-control"
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                placeholder="e.g. +94 11 000 0000"
              />
            </div>
          </form>
        </div>

        {/* POS Configuration */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 style={{ marginBottom: '1.5rem', fontWeight: 600 }}>POS Configuration</h3>
          <div className="form-group">
            <label className="form-label">Currency Symbol</label>
            <input
              type="text"
              className="form-control"
              value={form.currency}
              onChange={e => setForm({ ...form, currency: e.target.value })}
              placeholder="e.g. Rs"
              maxLength={5}
            />
            <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Used throughout the POS system (e.g. Rs, LKR, $)</small>
          </div>
          <div className="form-group">
            <label className="form-label">Tax Rate (%)</label>
            <input
              type="number"
              className="form-control"
              value={form.taxRate}
              onChange={e => setForm({ ...form, taxRate: e.target.value })}
              placeholder="0"
              min="0"
              max="100"
              step="0.5"
            />
            <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Set to 0 for no tax. Applied automatically at POS checkout.</small>
          </div>
          <div className="form-group">
            <label className="form-label">Receipt Footer Message</label>
            <textarea
              className="form-control"
              value={form.receiptFooter}
              onChange={e => setForm({ ...form, receiptFooter: e.target.value })}
              placeholder="Thank you message printed on receipts"
              rows={3}
              style={{ resize: 'vertical' }}
            />
          </div>
        </div>
      </div>

      {/* Receipt Preview */}
      <div className="glass-panel" style={{ padding: '2rem', maxWidth: '900px', marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '1.25rem', fontWeight: 600 }}>Receipt Preview</h3>
        <div style={{ display: 'flex', gap: '2rem', alignItems: 'flex-start' }}>
          <div style={{ fontFamily: "'Courier New', monospace", fontSize: '12px', background: 'white', color: '#000', padding: '1.5rem', borderRadius: '8px', minWidth: '260px', border: '1px solid var(--border)' }}>
            <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '14px', marginBottom: '4px' }}>{form.storeName}</div>
            <div style={{ textAlign: 'center', fontSize: '11px', color: '#666', marginBottom: '4px' }}>{form.address}</div>
            <div style={{ textAlign: 'center', fontSize: '11px', color: '#666', marginBottom: '8px' }}>{form.phone}</div>
            <div style={{ borderTop: '1px dashed #999', margin: '6px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}><span>Invoice:</span><span>INV-123456</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}><span>Date:</span><span>{new Date().toLocaleDateString()}</span></div>
            <div style={{ borderTop: '1px dashed #999', margin: '6px 0' }} />
            <div style={{ marginBottom: '4px' }}>
              <div style={{ fontWeight: 600 }}>Milk 1L</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#666', fontSize: '11px' }}><span>2 x {form.currency} 120.00</span><span>{form.currency} 240.00</span></div>
            </div>
            <div style={{ borderTop: '1px dashed #999', margin: '6px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span>{form.currency} 240.00</span></div>
            {parseFloat(form.taxRate) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#666', fontSize: '11px' }}>
                <span>Tax ({form.taxRate}%)</span><span>{form.currency} {(240 * parseFloat(form.taxRate) / 100).toFixed(2)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '14px', marginTop: '4px' }}>
              <span>TOTAL</span>
              <span>{form.currency} {(240 * (1 + parseFloat(form.taxRate || '0') / 100)).toFixed(2)}</span>
            </div>
            <div style={{ borderTop: '1px dashed #999', margin: '6px 0' }} />
            <div style={{ textAlign: 'center', fontSize: '10px', color: '#666' }}>{form.receiptFooter}</div>
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.6 }}>
            <p>This is a live preview of how your receipts will look when printed.</p>
            <p>Changes take effect immediately after saving.</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', maxWidth: '900px' }}>
        <button type="submit" form="settings-form" className="btn btn-success" style={{ padding: '0.75rem 2rem', fontSize: '1rem' }}>
          Save Settings
        </button>
        <button type="button" className="btn btn-primary" style={{ padding: '0.75rem 2rem', fontSize: '1rem' }} onClick={handleReset}>
          Reset to Defaults
        </button>
        {saved && (
          <div style={{ display: 'flex', alignItems: 'center', color: 'var(--success)', fontWeight: 600 }}>
            Settings saved successfully!
          </div>
        )}
      </div>
    </div>
  );
}

