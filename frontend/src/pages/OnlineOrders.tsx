import { useEffect, useState } from 'react';
import api from '../api';

interface OnlineOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  address: string;
  totalAmount: number;
  status: string;
  orderDate: string;
}

export function OnlineOrders() {
  const [orders, setOrders] = useState<OnlineOrder[]>([]);

  const fetchOrders = async () => {
    try {
      const res = await api.get('/online-orders');
      setOrders(res.data);
    } catch (err) {
      console.error('Error fetching online orders', err);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await api.put(`/online-orders/${id}/status?status=${status}`);
      fetchOrders();
    } catch (err) {
      console.error('Error updating order status', err);
    }
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-gradient">Online Orders Dashboard</h1>
      <p style={{ color: 'var(--text-muted)' }}>Manage supermarket mobile and website customer orders.</p>

      <div className="table-container" style={{ marginTop: '2rem' }}>
        <table>
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Phone</th>
              <th>Address</th>
              <th>Total Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No online orders placed yet.
                </td>
              </tr>
            ) : (
              orders.map(o => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 600 }}>{o.orderNumber}</td>
                  <td>{o.customerName}</td>
                  <td>{o.customerPhone}</td>
                  <td>{o.address}</td>
                  <td style={{ fontWeight: 'bold' }}>Rs {(o.totalAmount || 0).toFixed(2)}</td>
                  <td>
                    <span style={{ 
                      padding: '0.25rem 0.6rem', 
                      borderRadius: '4px', 
                      fontSize: '0.75rem', 
                      fontWeight: 600,
                      backgroundColor: o.status === 'DELIVERED' ? 'rgba(34,197,94,0.1)' : 
                                     o.status === 'PREPARING' ? 'rgba(245,158,11,0.1)' : 'rgba(59,130,246,0.1)',
                      color: o.status === 'DELIVERED' ? 'var(--success)' : 
                             o.status === 'PREPARING' ? 'var(--accent)' : 'var(--primary)'
                    }}>
                      {o.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {o.status === 'PENDING' && (
                        <button className="btn btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => handleUpdateStatus(o.id, 'PREPARING')}>
                          Prepare
                        </button>
                      )}
                      {o.status === 'PREPARING' && (
                        <button className="btn btn-success" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => handleUpdateStatus(o.id, 'DELIVERED')}>
                          Deliver
                        </button>
                      )}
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
