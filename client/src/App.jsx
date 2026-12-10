import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { FaBoxes, FaBoxOpen, FaBriefcase, FaBuilding, FaChartBar, FaClock, FaCoins, FaCogs, FaFileInvoice, FaFlask, FaIdBadge, FaLayerGroup, FaRoute, FaShoppingCart, FaSignOutAlt, FaThLarge, FaTruck, FaUserCheck, FaUsers, FaWallet, FaWarehouse, FaWrench } from 'react-icons/fa';
import { api } from './api';
import { TABLE_LIST } from './config';
import ReportsPage from './ReportsPage.jsx';
import TablePage from './TablePage.jsx';

function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api.post('/login', { username, password });
      localStorage.setItem('token', result.token);
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  if (localStorage.getItem('token')) return <Navigate to="/" replace />;
  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="brand-mark">RM</div>
        <p className="eyebrow">RICE MILL MANAGEMENT</p>
        <h1>Welcome back</h1>
        <p className="muted">Sign in to manage your mill operations.</p>
        {error && <div className="alert error-alert">{error}</div>}
        <label className="field">
          <span>Username</span>
          <input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <button className="button primary full-width" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}

function ProtectedRoutes() {
  return localStorage.getItem('token') ? <Outlet /> : <Navigate to="/login" replace />;
}

const tableIcons = {
  farmers: FaUsers,
  customers: FaUserCheck,
  employees: FaIdBadge,
  departments: FaBuilding,
  shifts: FaClock,
  godowns: FaWarehouse,
  machines: FaCogs,
  vehicles: FaTruck,
  products: FaBoxOpen,
  suppliers: FaBriefcase,
  purchases: FaShoppingCart,
  qualityTests: FaFlask,
  batches: FaLayerGroup,
  sales: FaFileInvoice,
  payments: FaWallet,
  inventory: FaBoxes,
  maintenance: FaWrench,
  trips: FaRoute,
  expenses: FaCoins
};

function Layout() {
  function logout() {
    localStorage.removeItem('token');
    window.location.assign('/login');
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <Link className="sidebar-brand" to="/">
          <span className="brand-mark small-mark">RM</span>
          <span><strong>Rice Mill</strong><small>Management System</small></span>
        </Link>
        <nav className="side-nav">
          <NavLink end to="/" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><FaThLarge aria-hidden="true" />Dashboard</NavLink>
          <p className="nav-caption">OPERATIONS</p>
          {TABLE_LIST.map((item) => {
            const Icon = tableIcons[item.key];
            return (
              <NavLink key={item.key} to={`/tables/${item.key}`} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                <Icon aria-hidden="true" />{item.title}
              </NavLink>
            );
          })}
          <p className="nav-caption">INSIGHTS</p>
          <NavLink to="/reports" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><FaChartBar aria-hidden="true" />Reports</NavLink>
        </nav>
        <button className="logout-button" onClick={logout}><FaSignOutAlt aria-hidden="true" />Sign out</button>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div><p className="eyebrow">RICE MILL MANAGEMENT</p><strong>Operations workspace</strong></div>
          <span className="admin-chip"><span className="online-dot" />Administrator</span>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}

const metricCards = [
  ['total_farmers', 'Total farmers', 'people'],
  ['total_customers', 'Total customers', 'people'],
  ['paddy_purchased_kg', 'Paddy purchased', 'weight'],
  ['rice_in_stock_kg', 'Rice in stock', 'weight'],
  ['total_sales', 'Total sales', 'money'],
  ['pending_customer_payments', 'Customer dues', 'money'],
  ['pending_farmer_payments', 'Farmer dues', 'money']
];

function formatMetric(value, type) {
  const number = Number(value || 0);
  if (type === 'money') return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(number);
  if (type === 'weight') return `${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(number)} kg`;
  return new Intl.NumberFormat('en-PK').format(number);
}

function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.get('/dashboard').then(setStats).catch((requestError) => setError(requestError.message));
  }, []);

  return (
    <section>
      <div className="page-heading">
        <div><p className="eyebrow">OVERVIEW</p><h1>Dashboard</h1><p className="muted">A snapshot of your rice mill operations.</p></div>
        <Link className="button primary" to="/tables/purchases">Record purchase</Link>
      </div>
      {error && <div className="alert error-alert">{error}</div>}
      <div className="metrics-grid">
        {metricCards.map(([key, title, type], index) => (
          <article className="metric-card" key={key}>
            <div className={`metric-icon metric-icon-${index % 4}`}>{['◉', '◌', '↘', '▧', '₨', '↗', '↙'][index]}</div>
            <span className="metric-label">{title}</span>
            <strong>{stats ? formatMetric(stats[key], type) : '—'}</strong>
          </article>
        ))}
      </div>
      <div className="welcome-panel">
        <div><p className="eyebrow">GET STARTED</p><h2>Keep your operations moving</h2><p className="muted">Manage purchases, milling batches, sales, and inventory from one place.</p></div>
        <div className="welcome-actions"><Link to="/tables/batches">View milling batches</Link><Link to="/reports">Open reports</Link></div>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoutes />}>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="tables/:tableKey" element={<TablePage />} />
          <Route path="reports" element={<ReportsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}