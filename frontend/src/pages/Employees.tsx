import { useEffect, useState } from 'react';
import api from '../api';

interface Employee {
  id: string;
  name: string;
  email: string;
  roles: any[];
}

export function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [newEmployee, setNewEmployee] = useState({ name: '', email: '', password: '', role: 'ROLE_CASHIER' });

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/users');
      const valid = res.data.filter((u: any) => u.email && u.roles && Array.isArray(u.roles));
      setEmployees(valid);
    } catch (err) {
      console.error('Failed to fetch employees', err);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingEmployee) {
        // Update existing employee
        await api.put(`/users/${editingEmployee.id}`, {
          name: newEmployee.name,
          password: newEmployee.password || undefined,
          roles: [newEmployee.role]
        });
        setEditingEmployee(null);
      } else {
        // Create new employee
        await api.post('/users', {
          name: newEmployee.name,
          email: newEmployee.email,
          password: newEmployee.password,
          roles: [newEmployee.role]
        });
      }
      setShowAdd(false);
      fetchEmployees();
      setNewEmployee({ name: '', email: '', password: '', role: 'ROLE_CASHIER' });
    } catch (error) {
      console.error('Error saving employee', error);
      alert('Failed to save employee. Please ensure email is unique.');
    }
  };

  const handleEditClick = (emp: Employee) => {
    setEditingEmployee(emp);
    const roleName = typeof emp.roles[0] === 'string' ? emp.roles[0] : emp.roles[0]?.name || 'ROLE_CASHIER';
    setNewEmployee({ name: emp.name, email: emp.email, password: '', role: roleName });
    setShowAdd(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this employee?')) {
      try {
        await api.delete(`/users/${id}`);
        fetchEmployees();
      } catch (err) {
        console.error('Error deleting employee', err);
      }
    }
  };

  const renderRoles = (roles: any[]) => {
    if (!Array.isArray(roles) || roles.length === 0) return 'No Role';
    return roles.map(r => {
      const name = typeof r === 'string' ? r : (r.name || '');
      return name.replace('ROLE_', '');
    }).join(', ');
  };

  const hasRole = (roles: any[], roleName: string) => {
    if (!Array.isArray(roles)) return false;
    return roles.some(r => (typeof r === 'string' ? r : r.name) === roleName);
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="text-gradient">Employee Management</h1>
        <button className="btn btn-primary" onClick={() => { setEditingEmployee(null); setNewEmployee({ name: '', email: '', password: '', role: 'ROLE_CASHIER' }); setShowAdd(!showAdd); }}>
          {showAdd ? 'Cancel' : 'Add Employee'}
        </button>
      </div>
      
      {showAdd && (
        <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
          <h3>{editingEmployee ? 'Edit Employee' : 'Add New Employee'}</h3>
          <form onSubmit={handleAddEmployee} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input type="text" className="form-control" value={newEmployee.name} onChange={e => setNewEmployee({...newEmployee, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address {editingEmployee && '(cannot change)'}</label>
              <input type="email" className="form-control" value={newEmployee.email} onChange={e => setNewEmployee({...newEmployee, email: e.target.value})} disabled={!!editingEmployee} required={!editingEmployee} />
            </div>
            <div className="form-group">
              <label className="form-label">Password {editingEmployee && '(leave blank to keep)'}</label>
              <input type="password" className="form-control" value={newEmployee.password} onChange={e => setNewEmployee({...newEmployee, password: e.target.value})} required={!editingEmployee} placeholder={editingEmployee ? 'Leave blank to keep current' : ''} />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-control" value={newEmployee.role} onChange={e => setNewEmployee({...newEmployee, role: e.target.value})} required>
                <option value="ROLE_CASHIER">Cashier</option>
                <option value="ROLE_MANAGER">Manager</option>
                <option value="ROLE_ADMIN">Admin</option>
              </select>
            </div>
            <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end', gridColumn: '1 / -1' }}>
              <button type="submit" className="btn btn-success" style={{ width: '100%' }}>
                {editingEmployee ? 'Update Employee' : 'Create Employee Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {employees.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No employees found.
                </td>
              </tr>
            ) : (
              employees.map(emp => (
                <tr key={emp.id}>
                  <td style={{ fontWeight: 500 }}>{emp.name || 'Unknown'}</td>
                  <td>{emp.email}</td>
                  <td>
                    <span style={{ 
                      padding: '0.25rem 0.5rem', 
                      borderRadius: '4px', 
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: hasRole(emp.roles, 'ROLE_ADMIN') ? 'rgba(239,68,68,0.1)' : 
                                       hasRole(emp.roles, 'ROLE_MANAGER') ? 'rgba(245,158,11,0.1)' : 'rgba(34,197,94,0.1)',
                      color: hasRole(emp.roles, 'ROLE_ADMIN') ? 'var(--danger)' : 
                             hasRole(emp.roles, 'ROLE_MANAGER') ? 'var(--accent)' : 'var(--primary)'
                    }}>
                      {renderRoles(emp.roles)}
                    </span>
                  </td>
                  <td><span style={{ color: 'var(--success)', fontWeight: 500 }}>Active</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-primary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }} onClick={() => handleEditClick(emp)}>Edit</button>
                      <button className="btn btn-danger" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }} onClick={() => handleDelete(emp.id)}>Delete</button>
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
