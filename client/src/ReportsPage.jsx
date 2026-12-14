import { useEffect, useMemo, useState } from 'react';
import { FaPrint } from 'react-icons/fa';
import { api } from './api';
import { REPORTS } from './config';
import { Badge, Card, DataTable, FormField, LoadingState, PageHeader, SearchBar } from './Ui.jsx';

function valueForCell(value, key) {
  if (value === null || value === undefined || value === '') return '—';
  if (key.endsWith('_date')) return String(value).slice(0, 10);
  if (key === 'pending_amount' || key === 'total_amount') {
    return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(Number(value));
  }
  return String(value);
}

function ReportTable({ report, rows, loading }) {
  const [search, setSearch] = useState('');
  const searchedRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) => Object.values(row).some((value) => String(value ?? '').toLowerCase().includes(term)));
  }, [rows, search]);

  return (
    <Card className="report-card">
      <div className="report-heading"><div><p className="eyebrow">REPORT</p><h2>{report.title}</h2></div><span className="record-count">{searchedRows.length} rows</span></div>
      <div className="report-toolbar"><SearchBar value={search} onChange={setSearch} placeholder={`Search ${report.title.toLowerCase()}…`} /></div>
      <DataTable
        columns={report.columns}
        rows={searchedRows}
        loading={loading}
        loadingMessage="Loading report…"
        emptyMessage="No report data available"
        rowKey={(row) => report.key === 'pending' ? `${row.party_type}-${row.party_id}` : report.key === 'yield' ? row.milling_batch_id : `${row.godown_id}-${row.product_id}`}
        pageSize={Math.max(searchedRows.length, 10)}
        renderCell={(value, key) => key === 'status' ? <Badge>{value}</Badge> : valueForCell(value, key)}
      />
    </Card>
  );
}

export default function ReportsPage() {
  const [data, setData] = useState({});
  const [godowns, setGodowns] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ startDate: '', endDate: '', godownId: '', productId: '' });
  const [appliedFilters, setAppliedFilters] = useState({ startDate: '', endDate: '', godownId: '', productId: '' });

  useEffect(() => {
    let active = true;
    Promise.all(REPORTS.map(async (report) => [report.key, await api.get(report.path)]))
      .then((entries) => { if (active) setData(Object.fromEntries(entries)); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    api.get('/godown').then((result) => { if (active) setGodowns(result); }).catch(() => {});
    api.get('/product').then((result) => { if (active) setProducts(result); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const filteredData = useMemo(() => ({
    stock: (data.stock || []).filter((row) => (!appliedFilters.godownId || String(row.godown_id) === appliedFilters.godownId)
      && (!appliedFilters.productId || String(row.product_id) === appliedFilters.productId)),
    pending: data.pending || [],
    yield: (data.yield || []).filter((row) => (!appliedFilters.startDate || String(row.batch_date).slice(0, 10) >= appliedFilters.startDate)
      && (!appliedFilters.endDate || String(row.batch_date).slice(0, 10) <= appliedFilters.endDate))
  }), [data, appliedFilters]);

  const summary = useMemo(() => {
    const stockKg = filteredData.stock.reduce((total, row) => total + Number(row.quantity_kg || 0), 0);
    const pendingAmount = filteredData.pending.reduce((total, row) => total + Number(row.pending_amount || 0), 0);
    const yields = filteredData.yield;
    const averageYield = yields.length ? yields.reduce((total, row) => total + Number(row.yield_pct || 0), 0) / yields.length : 0;
    return [
      ['Stock on hand', `${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(stockKg)} kg`],
      ['Pending payments', new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(pendingAmount)],
      ['Average batch yield', `${averageYield.toFixed(1)}%`]
    ];
  }, [filteredData]);

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <section>
      <PageHeader eyebrow="INSIGHTS" title="Reports" subtitle="Stock levels, outstanding payments, and milling performance." action={<button className="button secondary" type="button" onClick={() => window.print()}><FaPrint aria-hidden="true" />Print report</button>} />
      {error && <div className="alert error-alert">{error}</div>}
      <Card className="report-filter-card">
        <div className="report-filter-heading"><div><p className="eyebrow">FILTERS</p><h2>Report criteria</h2></div></div>
        <form className="report-filter-grid" onSubmit={(event) => { event.preventDefault(); setAppliedFilters(filters); }}>
          <FormField label="Start date"><input type="date" value={filters.startDate} onChange={(event) => updateFilter('startDate', event.target.value)} /></FormField>
          <FormField label="End date"><input type="date" value={filters.endDate} onChange={(event) => updateFilter('endDate', event.target.value)} /></FormField>
          <FormField label="Godown"><select value={filters.godownId} onChange={(event) => updateFilter('godownId', event.target.value)}><option value="">All godowns</option>{godowns.map((godown) => <option key={godown.id} value={godown.id}>{godown.name}</option>)}</select></FormField>
          <FormField label="Product"><select value={filters.productId} onChange={(event) => updateFilter('productId', event.target.value)}><option value="">All products</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></FormField>
          <button className="button primary generate-button" type="submit">Generate report</button>
        </form>
      </Card>

      <div className="report-print-area">
        <div className="summary-grid">
          {summary.map(([label, value], index) => <Card className="summary-card" key={label}><span className={`summary-mark summary-mark-${index}`} /><span className="metric-label">{label}</span><strong>{loading ? <LoadingState message="Loading…" /> : value}</strong></Card>)}
        </div>
        <div className="reports-list">
          {REPORTS.map((report) => <ReportTable key={report.key} report={report} rows={filteredData[report.key] || []} loading={loading} />)}
        </div>
      </div>
    </section>
  );
}