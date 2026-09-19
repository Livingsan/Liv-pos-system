import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { POS } from './pages/POS';
import { Inventory } from './pages/Inventory';
import { Suppliers } from './pages/Suppliers';
import { PurchaseOrders } from './pages/PurchaseOrders';
import { Customers } from './pages/Customers';
import { Refunds } from './pages/Refunds';
import { Branches } from './pages/Branches';
import { OnlineOrders } from './pages/OnlineOrders';
import { AIDemandPrediction } from './pages/AIDemandPrediction';
import { Accounting } from './pages/Accounting';
import { SalesHistory } from './pages/SalesHistory';
import { Employees } from './pages/Employees';
import { Settings } from './pages/Settings';
import { Layout } from './components/Layout';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        {/* Protected Routes inside Layout */}
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="pos" element={<POS />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="purchase-orders" element={<PurchaseOrders />} />
          <Route path="customers" element={<Customers />} />
          <Route path="refunds" element={<Refunds />} />
          <Route path="branches" element={<Branches />} />
          <Route path="online-orders" element={<OnlineOrders />} />
          <Route path="ai-prediction" element={<AIDemandPrediction />} />
          <Route path="accounting" element={<Accounting />} />
          <Route path="sales" element={<SalesHistory />} />
          <Route path="employees" element={<Employees />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
