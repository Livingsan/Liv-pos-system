import { useEffect, useState } from 'react';
import api from '../api';

interface Expense {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
}

export function Accounting() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [pnl, setPnl] = useState({ totalRevenue: 0, totalExpenses: 0, netProfit: 0 });
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ category: 'Electricity', description: '', amount: 0 });

  const fetchData = async () => {
    try {
      const [expRes, pnlRes] = await Promise.all([
        api.get('/accounting/expenses'),
        api.get('/accounting/profit-loss')
      ]);
      setExpenses(expRes.data);
      setPnl(pnlRes.data);
    } catch (err) {
      console.error('Error fetching accounting data', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/accounting/expenses', form);
      setShowAdd(false);
      setForm({ category: 'Electricity', description: '', amount: 0 });
      fetchData();
    } catch (err) {
      console.error('Error adding expense', err);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (confirm('Are you sure you want to delete this expense entry?')) {
      try {
        await api.delete(`/accounting/expenses/${id}`);
        fetchData();
      } catch (err) {
        console.error('Error deleting expense', err);
      }
    }
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 className="text-gradient">Accounting & Financials</h1>
          <p style={{ color: 'var(--text-muted)' }}>Financial record keeping, store expenses, and Profit & Loss statement.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : 'Record Expense'}
        </button>
      </div>

      {/* P&L Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Total Sales Income</h3>
          <h2 style={{ color: 'var(--primary)', fontSize: '1.75rem', marginTop: '0.5rem' }}>Rs {(pnl.totalRevenue || 0).toFixed(2)}</h2>
        </div>
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Total Operating Expenses</h3>
          <h2 style={{ color: 'var(--danger)', fontSize: '1.75rem', marginTop: '0.5rem' }}>Rs {(pnl.totalExpenses || 0).toFixed(2)}</h2>
        </div>
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Net Profit / Loss</h3>
          <h2 style={{ color: pnl.netProfit >= 0 ? 'var(--primary)' : 'var(--danger)', fontSize: '1.75rem', marginTop: '0.5rem' }}>
            Rs {(pnl.netProfit || 0).toFixed(2)}
          </h2>
        </div>
      </div>

      {showAdd && (
        <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
          <h3>Record Store Expense</h3>
          <form onSubmit={handleAddExpense} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Expense Category</label>
              <select className="form-control" value={form.category} onChange={e => setForm({...form, category: e.target.value})} required>
                <option value="Electricity">Electricity Utility</option>
                <option value="Rent">Store Building Rent</option>
                <option value="Employee Salaries">Employee Salaries</option>
                <option value="Supplier Payments">Supplier Payments</option>
                <option value="Maintenance">Maintenance & Repairs</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Amount (Rs)</label>
              <input type="number" step="0.01" className="form-control" placeholder="0.00" value={form.amount} onChange={e => setForm({...form, amount: parseFloat(e.target.value)})} required />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Description</label>
              <input type="text" className="form-control" placeholder="e.g. July electricity bill payment" value={form.description} onChange={e => setForm({...form, description: e.target.value})} required />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <button type="submit" className="btn btn-success" style={{ width: '100%' }}>Save Expense Record</button>
            </div>
          </form>
        </div>
      )}

      <h3>Store Expenses Ledger</h3>
      <div className="table-container" style={{ marginTop: '1rem' }}>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Description</th>
              <th>Amount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {expenses.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No store expenses recorded yet.
                </td>
              </tr>
            ) : (
              expenses.map(e => (
                <tr key={e.id}>
                  <td>{e.date}</td>
                  <td>
                    <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', backgroundColor: 'rgba(59,130,246,0.1)', color: 'var(--primary)', fontWeight: 600, fontSize: '0.8rem' }}>
                      {e.category}
                    </span>
                  </td>
                  <td>{e.description}</td>
                  <td style={{ fontWeight: 'bold', color: 'var(--danger)' }}>Rs {(e.amount || 0).toFixed(2)}</td>
                  <td>
                    <button className="btn btn-danger" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }} onClick={() => handleDeleteExpense(e.id)}>Delete</button>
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
