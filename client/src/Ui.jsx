import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { FaBars, FaBoxes, FaBoxOpen, FaBriefcase, FaBuilding, FaChartBar, FaClock, FaCoins, FaCogs, FaEye, FaFileInvoice, FaFlask, FaIdBadge, FaLayerGroup, FaPencilAlt, FaRoute, FaSearch, FaShoppingCart, FaSignOutAlt, FaThLarge, FaTimes, FaTrash, FaTruck, FaUserCheck, FaUsers, FaWallet, FaWarehouse, FaWrench } from 'react-icons/fa';
import { TABLE_LIST } from './config';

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

const ToastContext = createContext(() => {});

export function Toast({ message, type = 'success' }) {
  return <div className={`toast toast-${type}`}>{message}</div>;
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  function showToast(message, type = 'success') {
    const id = nextId.current++;
    setToasts((current) => [...current, { id, message, type }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4000);
  }

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => <Toast key={toast.id} {...toast} />)}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);

  function logout() {
    localStorage.removeItem('token');
    window.location.assign('/login');
  }

  return (
    <div className={`app-layout${menuOpen ? ' menu-open' : ''}`}>
      {menuOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className="sidebar">
        <Link className="sidebar-brand" to="/" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark small-mark">RM</span>
          <span className="sidebar-brand-copy"><strong>Rice Mill</strong><small>Management System</small></span>
        </Link>
        <nav className="side-nav">
          <NavLink end to="/" title="Dashboard" onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><FaThLarge aria-hidden="true" /><span>Dashboard</span></NavLink>
          <p className="nav-caption">OPERATIONS</p>
          {TABLE_LIST.map((item) => {
            const Icon = tableIcons[item.key];
            return (
              <NavLink key={item.key} title={item.title} to={`/tables/${item.key}`} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                <Icon aria-hidden="true" /><span>{item.title}</span>
              </NavLink>
            );
          })}
          <p className="nav-caption">INSIGHTS</p>
          <NavLink title="Reports" to="/reports" onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><FaChartBar aria-hidden="true" /><span>Reports</span></NavLink>
        </nav>
        <button className="logout-button" onClick={logout}><FaSignOutAlt aria-hidden="true" /><span>Sign out</span></button>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button className="menu-toggle" aria-label="Open navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <FaTimes /> : <FaBars />}</button>
          <div className="topbar-title"><p className="eyebrow">RICE MILL MANAGEMENT</p><strong>Operations workspace</strong></div>
          <span className="admin-chip"><span className="online-dot" />Administrator</span>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, action }) {
  return (
    <div className="page-heading">
      <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{subtitle && <p className="muted">{subtitle}</p>}</div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  );
}

export function Card({ className = '', children }) {
  return <section className={`card ${className}`.trim()}>{children}</section>;
}

export function Badge({ children }) {
  const value = String(children ?? '—');
  const normalized = value.toLowerCase();
  let tone = 'neutral';
  if (normalized.includes('cancel') || normalized.includes('inactive') || normalized.includes('reject')) tone = 'danger';
  else if (normalized === 'paid' || normalized.includes('complete') || normalized === 'active') tone = 'success';
  else if (normalized.includes('pending') || normalized.includes('unpaid') || normalized.includes('partial') || normalized.includes('progress') || normalized.includes('planned') || normalized.includes('received') || normalized.includes('maintenance')) tone = 'warning';
  return <span className={`badge badge-${tone}`}>{value}</span>;
}

export function EmptyState({ message = 'No records found' }) {
  return <div className="empty-state"><span className="empty-state-icon"><FaBoxes aria-hidden="true" /></span><strong>{message}</strong></div>;
}

export function LoadingState({ message = 'Loading records…' }) {
  return <div className="loading-state"><span className="spinner" aria-hidden="true" /><span>{message}</span></div>;
}

export function SearchBar({ value, onChange, placeholder = 'Search records…' }) {
  return (
    <label className="search-box">
      <FaSearch aria-hidden="true" />
      <input aria-label="Search records" placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export function FormField({ label, required = false, error, children, className = '' }) {
  return (
    <label className={`field ${className}`.trim()}>
      <span>{label}{required && <i aria-hidden="true"> *</i>}</span>
      {children}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export function Modal({ eyebrow, title, onClose, actions, children, wide = false }) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`modal-card${wide ? ' modal-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="shared-modal-title">
        <div className="modal-heading">
          <div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h2 id="shared-modal-title">{title}</h2></div>
          <button className="icon-button" type="button" aria-label="Close" onClick={onClose}><FaTimes aria-hidden="true" /></button>
        </div>
        {children}
        {actions && <div className="modal-actions">{actions}</div>}
      </section>
    </div>
  );
}

function renderDefaultCell(value, key) {
  if (value === null || value === undefined || value === '') return '—';
  if (key === 'status') return <Badge>{value}</Badge>;
  return String(value);
}

export function DataTable({ columns, rows, loading = false, rowKey = 'id', renderCell = renderDefaultCell, actions, emptyMessage = 'No records found', loadingMessage = 'Loading records…', pageSize = 10 }) {
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const visibleRows = rows.slice(page * pageSize, (page + 1) * pageSize);

  useEffect(() => setPage(0), [rows]);

  return (
    <div className="data-card">
      <div className="table-scroll">
        <table>
          <thead><tr>{columns.map(([key, title]) => <th key={key}>{title}</th>)}{actions && <th className="actions-heading">Actions</th>}</tr></thead>
          <tbody>
            {loading ? <tr><td className="table-state-cell" colSpan={columns.length + (actions ? 1 : 0)}><LoadingState message={loadingMessage} /></td></tr>
              : rows.length === 0 ? <tr><td className="table-state-cell" colSpan={columns.length + (actions ? 1 : 0)}><EmptyState message={emptyMessage} /></td></tr>
                : visibleRows.map((row, index) => (
                  <tr key={typeof rowKey === 'function' ? rowKey(row, index) : row[rowKey] ?? row.id ?? index}>
                    {columns.map(([key]) => <td key={key}>{renderCell(row[key], key, row)}</td>)}
                    {actions && <td className="row-actions">
                      {actions.onView && <button className="icon-action" type="button" title="View" aria-label="View record" onClick={() => actions.onView(row)}><FaEye /></button>}
                      {actions.onEdit && <button className="icon-action" type="button" title="Edit" aria-label="Edit record" onClick={() => actions.onEdit(row)}><FaPencilAlt /></button>}
                      {actions.onDelete && <button className="icon-action delete-action" type="button" title="Delete" aria-label="Delete record" onClick={() => actions.onDelete(row)}><FaTrash /></button>}
                    </td>}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      <div className="pagination-footer">
        <span>{rows.length === 0 ? '0 records' : `${page * pageSize + 1}–${Math.min((page + 1) * pageSize, rows.length)} of ${rows.length} records`}</span>
        <div className="pagination-actions">
          <button className="button secondary pagination-button" type="button" disabled={page === 0 || loading} onClick={() => setPage((current) => Math.max(current - 1, 0))}>Previous</button>
          <span>Page {page + 1} of {pageCount}</span>
          <button className="button secondary pagination-button" type="button" disabled={page >= pageCount - 1 || loading} onClick={() => setPage((current) => Math.min(current + 1, pageCount - 1))}>Next</button>
        </div>
      </div>
    </div>
  );
}