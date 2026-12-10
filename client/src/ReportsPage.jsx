import { useEffect, useState } from 'react';
import { api } from './api';
import { REPORTS } from './config';

function valueForCell(value, key) {
  if (value === null || value === undefined || value === '') return '—';
  if (key.endsWith('_date')) return String(value).slice(0, 10);
  if (key === 'pending_amount' || key === 'total_amount') {
    return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(Number(value));
  }
  return String(value);
}

function ReportTable({ report, rows, loading }) {
  return (
    <article className="report-card">
      <div className="report-heading"><div><p className="eyebrow">REPORT</p><h2>{report.title}</h2></div><span className="record-count">{rows.length} rows</span></div>
      <div className="table-scroll">
        <table>
          <thead><tr>{report.columns.map(([key, title]) => <th key={key}>{title}</th>)}</tr></thead>
          <tbody>
            {loading ? <tr><td className="empty-cell" colSpan={report.columns.length}>Loading report…</td></tr> : rows.length === 0 ? <tr><td className="empty-cell" colSpan={report.columns.length}>No report data available.</td></tr> : rows.map((row, index) => (
              <tr key={row.id || row.party_id || row.milling_batch_id || `${report.key}-${index}`}>
                {report.columns.map(([key]) => <td key={key}>{valueForCell(row[key], key)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

export default function ReportsPage() {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all(REPORTS.map(async (report) => [report.key, await api.get(report.path)]))
      .then((entries) => { if (active) setData(Object.fromEntries(entries)); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <section>
      <div className="page-heading"><div><p className="eyebrow">INSIGHTS</p><h1>Reports</h1><p className="muted">Stock levels, outstanding payments, and milling performance.</p></div></div>
      {error && <div className="alert error-alert">{error}</div>}
      <div className="reports-list">
        {REPORTS.map((report) => <ReportTable key={report.key} report={report} rows={data[report.key] || []} loading={loading} />)}
      </div>
    </section>
  );
}