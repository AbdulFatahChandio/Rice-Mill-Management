import { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { FaArrowDown, FaArrowUp, FaCoins, FaUsers, FaWarehouse, FaWeightHanging } from 'react-icons/fa';
import { api } from './api';
import { Card, FormField, Layout, LoadingState, PageHeader, ToastProvider } from './Ui.jsx';
import ReportsPage from './ReportsPage.jsx';
import TablePage from './TablePage.jsx';
import DashboardCharts from './DashboardCharts.jsx';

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
      <div className="login-screen">
        <section className="login-window">
          <div className="login-window-content">
            <section className="login-brand-panel">
              <div className="brand-mark">RM</div>
              <h2>Rice Mill<br />Management System</h2>
              <p>Purchase • Milling • Stock • Sale</p>
            </section>
            <form className="login-card" onSubmit={submit}>
              <h2>Welcome Back</h2>
              <p className="muted">Login to admin dashboard</p>
              {error && <div className="alert error-alert">{error}</div>}
              <FormField label="Username" required><input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></FormField>
              <FormField label="Password" required><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></FormField>
              <button className="button primary full-width" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}

function ProtectedRoutes() {
  return localStorage.getItem('token') ? <Outlet /> : <Navigate to="/login" replace />;
}

const metricCards = [
  ['total_farmers', 'Total farmers', 'people', FaUsers],
  ['total_customers', 'Total customers', 'people', FaUsers],
  ['paddy_purchased_kg', 'Paddy purchased', 'weight', FaWeightHanging],
  ['rice_in_stock_kg', 'Rice in stock', 'weight', FaWarehouse],
  ['total_sales', 'Total sales', 'money', FaCoins],
  ['pending_customer_payments', 'Customer dues', 'money', FaArrowUp],
  ['pending_farmer_payments', 'Farmer dues', 'money', FaArrowDown]
];

function formatMetric(value, type) {
  const number = Number(value || 0);
  if (type === 'money') return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(number);
  if (type === 'weight') return `${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(number)} kg`;
  return new Intl.NumberFormat('en-PK').format(number);
}

function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState({ purchases: [], sales: [], stock: [] });
  const [loading, setLoading] = useState(true);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [error, setError] = useState('');
  const [chartsError, setChartsError] = useState('');
  useEffect(() => {
    api.get('/dashboard').then(setStats).catch((requestError) => setError(requestError.message)).finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    let active = true;
    Promise.all([api.get('/paddy_purchase'), api.get('/sale_invoice'), api.get('/reports/stock')])
      .then(([purchases, sales, stock]) => {
        if (active) setChartData({ purchases, sales, stock });
      })
      .catch((requestError) => { if (active) setChartsError(requestError.message); })
      .finally(() => { if (active) setChartsLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <section>
      <PageHeader eyebrow="OVERVIEW" title="Admin Dashboard: Analytics" subtitle="A snapshot of your rice mill operations." action={<Link className="button primary" to="/tables/purchases">Record purchase</Link>} />
      {error && <div className="alert error-alert">{error}</div>}
      <div className="metrics-grid">
        {metricCards.map(([key, title, type, Icon], index) => (
          <Card className="metric-card" key={key}>
            <div className={`metric-icon metric-icon-${index % 4}`}><Icon aria-hidden="true" /></div>
            <span className="metric-label">{title}</span>
            <strong>{loading ? <LoadingState message="Loading…" /> : stats ? formatMetric(stats[key], type) : '—'}</strong>
          </Card>
        ))}
      </div>
      <DashboardCharts data={chartData} loading={chartsLoading} error={chartsError} />
      <Card className="welcome-panel">
        <div><p className="eyebrow">GET STARTED</p><h2>Keep your operations moving</h2><p className="muted">Manage purchases, milling batches, sales, and inventory from one place.</p></div>
        <div className="welcome-actions"><Link to="/tables/batches">View milling batches</Link><Link to="/reports">Open reports</Link></div>
      </Card>
    </section>
  );
}

export default function App() {
  return (
    <ToastProvider>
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
    </ToastProvider>
  );
}