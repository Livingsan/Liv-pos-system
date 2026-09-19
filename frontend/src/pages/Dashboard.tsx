import { useEffect, useState } from 'react';
import api from '../api';

interface Stats {
  totalRevenue: number;
  totalProducts: number;
  totalSales: number;
  todayRevenue: number;
  todaySales: number;
  lowStockCount: number;
  lowStockProducts: { id: string; name: string; stockQuantity: number; unit?: string; pricingType?: string }[];
  recentSales: { id: string; invoiceNumber: string; totalAmount: number; cashierName: string; dateTime: string; itemCount: number }[];
  topProducts: { productId: string; productName: string; totalSold: number; unit?: string; pricingType?: string; revenue?: number; displaySold?: string }[];
  chartData: { date: string; label: string; revenue: number }[];
}

const defaultStats: Stats = {
  totalRevenue: 0, totalProducts: 0, totalSales: 0,
  todayRevenue: 0, todaySales: 0, lowStockCount: 0,
  lowStockProducts: [], recentSales: [], topProducts: [], chartData: []
};

const formatQuantity = (value: number) => {
  if (Number.isInteger(value)) return `${value}`;
  return Number(value).toFixed(3).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
};

function SalesBarChart({ data }: { data: { label: string; revenue: number }[] }) {
  if (!data || data.length === 0) return null;
  const maxVal = Math.max(...data.map(d => d.revenue), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem', height: '140px', padding: '0 0.5rem' }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', height: '100%', justifyContent: 'flex-end' }}>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            {d.revenue > 0 ? `Rs ${d.revenue.toFixed(0)}` : ''}
          </span>
          <div
            style={{
              width: '100%',
              height: `${Math.max((d.revenue / maxVal) * 100, d.revenue > 0 ? 5 : 0)}%`,
              background: 'linear-gradient(180deg, var(--secondary) 0%, var(--primary) 100%)',
              borderRadius: '4px 4px 0 0',
              transition: 'height 0.5s ease',
              minHeight: d.revenue > 0 ? '4px' : '0',
            }}
          />
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Dashboard() {
  const [stats, setStats] = useState<Stats>(defaultStats);
  const [user, setUser] = useState<{ name: string; roles: string[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) setUser(JSON.parse(userStr));

    api.get('/reports/dashboard')
      .then(res => setStats({ ...defaultStats, ...res.data }))
      .catch(err => console.error('Error fetching dashboard stats', err))
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: "Today's Revenue", value: `Rs ${(stats.todayRevenue || 0).toFixed(2)}`, color: 'var(--primary)', icon: 'Revenue' },
    { label: "Today's Sales", value: stats.todaySales || 0, color: 'var(--secondary)', icon: 'Sales' },
    { label: 'Total Revenue', value: `Rs ${(stats.totalRevenue || 0).toFixed(2)}`, color: 'var(--accent)', icon: 'Revenue' },
    { label: 'Total Products', value: stats.totalProducts || 0, color: 'var(--primary)', icon: 'Products' },
    { label: 'Total Sales', value: stats.totalSales || 0, color: 'var(--secondary)', icon: 'Orders' },
    { label: 'Low Stock Alert', value: `${stats.lowStockCount || 0} items`, color: stats.lowStockCount > 0 ? 'var(--danger)' : 'var(--success)', icon: 'Alert' },
  ];

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="text-gradient">Dashboard Analytics</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Welcome back, <strong>{user?.name || 'User'}</strong>. Here is your store summary for today.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        {statCards.map((card, i) => (
          <div key={i} className="glass-panel" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <h3 style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {card.label}
              </h3>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>{card.icon}</span>
            </div>
            <h2 style={{ fontSize: '1.75rem', marginTop: '0.75rem', color: card.color, fontWeight: 700 }}>
              {loading ? '...' : card.value}
            </h2>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem', fontWeight: 600 }}>Revenue - Last 7 Days</h3>
          {loading ? (
            <div style={{ height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>Loading chart...</div>
          ) : stats.chartData.length === 0 || stats.chartData.every(d => d.revenue === 0) ? (
            <div style={{ height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', flexDirection: 'column', gap: '0.5rem' }}>
              <span style={{ fontSize: '2rem' }}>No data</span>
              <span>No sales data yet</span>
            </div>
          ) : (
            <SalesBarChart data={stats.chartData} />
          )}
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem', fontWeight: 600 }}>Top Selling Products</h3>
          {loading ? (
            <div style={{ color: 'var(--text-muted)' }}>Loading...</div>
          ) : stats.topProducts.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>No sales data yet</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {stats.topProducts.map((p, i) => (
                <div key={p.productId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                    <span style={{
                      width: '24px', height: '24px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.75rem', fontWeight: 700,
                      background: i === 0 ? '#f59e0b' : i === 1 ? '#94a3b8' : i === 2 ? '#cd7c2f' : 'var(--bg-secondary)',
                      color: i < 3 ? 'white' : 'var(--text-main)'
                    }}>{i + 1}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 500, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.productName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {p.displaySold || `${formatQuantity(p.totalSold || 0)} ${p.unit || 'Pieces'}`}
                      </div>
                    </div>
                  </div>
                  <span style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '0.9rem' }}>Rs {(p.revenue || 0).toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '1.5rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem', fontWeight: 600 }}>Recent Sales</h3>
          {loading ? (
            <div style={{ color: 'var(--text-muted)' }}>Loading...</div>
          ) : stats.recentSales.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>No recent sales</div>
          ) : (
            <div className="table-container" style={{ margin: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Cashier</th>
                    <th>Items</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentSales.map(sale => (
                    <tr key={sale.id}>
                      <td style={{ fontWeight: 600, fontSize: '0.85rem' }}>{sale.invoiceNumber || `INV-${sale.id?.slice(0, 6)}`}</td>
                      <td style={{ fontSize: '0.85rem' }}>{sale.cashierName || 'Staff'}</td>
                      <td style={{ fontSize: '0.85rem' }}>{sale.itemCount} items</td>
                      <td style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '0.85rem' }}>Rs {(sale.totalAmount || 0).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem', fontWeight: 600 }}>Low Stock Products</h3>
          {loading ? (
            <div style={{ color: 'var(--text-muted)' }}>Loading...</div>
          ) : stats.lowStockProducts.length === 0 ? (
            <div style={{ color: 'var(--success)', textAlign: 'center', padding: '2rem 0' }}>
              <div style={{ fontSize: '1rem', fontWeight: 700 }}>All good</div>
              <div style={{ marginTop: '0.5rem' }}>All products well-stocked!</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {stats.lowStockProducts.map(p => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', borderRadius: '6px', background: 'rgba(239,68,68,0.06)' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{p.name}</span>
                  <span style={{ fontWeight: 700, color: 'var(--danger)', fontSize: '0.875rem' }}>
                    {formatQuantity(p.stockQuantity)} {p.pricingType === 'WEIGHT' ? (p.unit || 'Kg') : ((p.unit || 'Piece') === 'Piece' ? 'Pieces' : p.unit)} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
