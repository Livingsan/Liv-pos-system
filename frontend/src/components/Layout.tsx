import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, ShoppingCart, Package, Truck, FileText, 
  Users, RotateCcw, Building2, Globe, Cpu, DollarSign, History,
  UserCheck, Settings as SettingsIcon, LogOut, Store, MapPin
} from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '../api';

interface Branch {
  id: string;
  name: string;
  code: string;
  location: string;
}

export function Layout() {
  const navigate = useNavigate();
  const [user, setUser] = useState<{name: string, roles: string[], email?: string} | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranch, setActiveBranch] = useState<string>('Colombo Main Branch');

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    } else {
      navigate('/login');
    }

    // Load branches and active branch
    const savedBranch = localStorage.getItem('activeBranch');
    if (savedBranch) setActiveBranch(savedBranch);

    api.get('/branches')
      .then(res => {
        setBranches(res.data);
        if (res.data.length > 0 && !savedBranch) {
          setActiveBranch(res.data[0].name);
          localStorage.setItem('activeBranch', res.data[0].name);
        }
      })
      .catch(err => console.error('Error fetching branches', err));
  }, [navigate]);

  const handleBranchChange = (branchName: string) => {
    setActiveBranch(branchName);
    localStorage.setItem('activeBranch', branchName);
    window.dispatchEvent(new Event('branchChanged'));
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const getRoleName = () => {
    if (!user?.roles) return 'Cashier';
    if (user.roles.includes('ROLE_ADMIN')) return 'Administrator';
    if (user.roles.includes('ROLE_MANAGER')) return 'Store Manager';
    return 'Cashier';
  };

  const getInitials = () => {
    if (!user?.name) return 'U';
    return user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <div className="app-container">
      <aside className="sidebar">
        
        {/* Brand Header */}
        <div className="sidebar-brand">
          <div className="brand-icon-box">
            <Store size={22} color="white" />
          </div>
          <div>
            <div className="brand-title">LivPOS</div>
            <div className="brand-subtitle">Supermarket Edition</div>
          </div>
        </div>

        {/* Active Branch Switcher Widget */}
        <div style={{ padding: '0.75rem 1rem', background: 'var(--bg-secondary, #F8FAFC)', borderBottom: '1px solid #E2E8F0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.72rem', color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.3rem' }}>
            <MapPin size={13} /> Active Branch
          </div>
          <select 
            value={activeBranch} 
            onChange={e => handleBranchChange(e.target.value)}
            style={{ 
              width: '100%', 
              padding: '0.45rem 0.6rem', 
              fontSize: '0.82rem', 
              fontWeight: 700,
              borderRadius: '6px', 
              border: '1px solid #CBD5E1', 
              background: '#ffffff',
              color: '#0F172A',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            {branches.length === 0 ? (
              <option value="Colombo Main Branch">Colombo Main Branch</option>
            ) : (
              branches.map(b => (
                <option key={b.id} value={b.name}>{b.name} ({b.code})</option>
              ))
            )}
          </select>
        </div>
        
        {/* Navigation Sections */}
        <nav className="sidebar-nav">
          
          <div className="nav-section-label">MAIN</div>
          
          <NavLink to="/dashboard" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} className="nav-icon" /> 
            <span>Dashboard</span>
          </NavLink>
          
          <NavLink to="/pos" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <ShoppingCart size={18} className="nav-icon" /> 
            <span>POS Checkout</span>
          </NavLink>
          
          <div className="nav-section-label">STOCK & LOGISTICS</div>

          <NavLink to="/inventory" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <Package size={18} className="nav-icon" /> 
            <span>Inventory</span>
          </NavLink>

          <NavLink to="/suppliers" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <Truck size={18} className="nav-icon" /> 
            <span>Suppliers</span>
          </NavLink>

          <NavLink to="/purchase-orders" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <FileText size={18} className="nav-icon" /> 
            <span>Purchase Orders</span>
          </NavLink>

          <div className="nav-section-label">CUSTOMERS & ORDERS</div>

          <NavLink to="/customers" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <Users size={18} className="nav-icon" /> 
            <span>Customers & Loyalty</span>
          </NavLink>

          <NavLink to="/refunds" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <RotateCcw size={18} className="nav-icon" /> 
            <span>Returns & Refunds</span>
          </NavLink>

          <NavLink to="/online-orders" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <Globe size={18} className="nav-icon" /> 
            <span>Online Orders</span>
          </NavLink>

          <div className="nav-section-label">ANALYTICS & MANAGEMENT</div>

          <NavLink to="/branches" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <Building2 size={18} className="nav-icon" /> 
            <span>Multi-Branch</span>
          </NavLink>

          <NavLink to="/ai-prediction" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <Cpu size={18} className="nav-icon" /> 
            <span>AI Demand Forecast</span>
          </NavLink>

          <NavLink to="/accounting" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <DollarSign size={18} className="nav-icon" /> 
            <span>Accounting (P&L)</span>
          </NavLink>
          
          <NavLink to="/sales" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
            <History size={18} className="nav-icon" /> 
            <span>Sales History</span>
          </NavLink>
          
          {user?.roles?.includes('ROLE_ADMIN') && (
            <>
              <div className="nav-section-label">ADMINISTRATION</div>
              
              <NavLink to="/employees" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
                <UserCheck size={18} className="nav-icon" />
                <span>Employees</span>
              </NavLink>
              
              <NavLink to="/settings" className={({isActive}) => `nav-btn ${isActive ? 'active' : ''}`}>
                <SettingsIcon size={18} className="nav-icon" />
                <span>Settings</span>
              </NavLink>
            </>
          )}
        </nav>
        
        {/* User Card */}
        <div className="sidebar-footer">
          <div className="user-profile-card">
            <div className="avatar-bubble">{getInitials()}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="user-profile-name">{user?.name || 'Staff User'}</div>
              <div className="user-profile-role">{getRoleName()}</div>
            </div>
          </div>
          
          <button onClick={handleLogout} className="logout-btn">
            <LogOut size={16} /> Sign Out
          </button>
        </div>

      </aside>
      
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
