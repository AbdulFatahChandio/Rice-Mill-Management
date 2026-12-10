import { useEffect, useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { api } from './api';
import { TABLES } from './config';

function displayValue(value, type) {
  if (value === null || value === undefined || value === '') return '—';
  if (type === 'date') return String(value).slice(0, 10);
  if (type === 'datetime-local') return String(value).replace('T', ' ').slice(0, 16);
  return String(value);
}

function inputValue(value, type) {
  if (value === null || value === undefined) return '';
  const stringValue = String(value);
  if (type === 'date') return stringValue.slice(0, 10);
  if (type === 'datetime-local') return stringValue.replace(' ', 'T').slice(0, 16);
  if (type === 'time') return stringValue.slice(0, 5);
  return stringValue;
}

function FieldControl({ field, value, options, onChange }) {
  const choices = field.type === 'relation'
    ? (options || []).map((option) => {
      const labels = Array.isArray(field.labelKey) ? field.labelKey : [field.labelKey];
      return { value: option.id, label: labels.map((key) => option[key]).filter(Boolean).join(' ') || option.id };
    })
    : (field.options || []).map((option) => ({ value: option, label: option }));

  if (field.type === 'select' || field.type === 'relation') {
    return (
      <select value={value ?? ''} required={field.required} onChange={(event) => onChange(event.target.value)}>
        <option value="">Select {field.label.toLowerCase()}</option>
        {choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
      </select>
    );
  }
  if (field.type === 'textarea') {
    return <textarea value={value ?? ''} required={field.required} onChange={(event) => onChange(event.target.value)} rows="3" />;
  }
  return (
    <input
      type={field.type || 'text'}
      value={value ?? ''}
      required={field.required}
      step={field.type === 'number' ? 'any' : undefined}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function initialForm(config, row) {
  const values = Object.fromEntries(config.fields.map((field) => [field.key, row ? inputValue(row[field.key], field.type) : field.defaultValue || '']));
  values.details = Object.fromEntries((config.details || []).map((detail) => [
    detail.table,
    row?.details?.[detail.table]?.map((detailRow) => Object.fromEntries(detail.fields.map((field) => [field.key, inputValue(detailRow[field.key], field.type)]))) || []
  ]));
  return values;
}

function toValue(field, value) {
  if (value === '' || value === undefined) return null;
  return field.type === 'number' ? Number(value) : value;
}

export default function TablePage() {
  const { tableKey } = useParams();
  const config = TABLES[tableKey];
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [lookups, setLookups] = useState({});

  const lookupTables = useMemo(() => {
    if (!config) return [];
    const fields = [...config.fields, ...(config.details || []).flatMap((detail) => detail.fields)];
    return [...new Set(fields.filter((field) => field.type === 'relation').map((field) => field.resource))];
  }, [config]);

  useEffect(() => {
    if (!config) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    api.get(`/${config.table}?search=${encodeURIComponent(search)}`)
      .then((result) => { if (active) setRows(result); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [config, search]);

  useEffect(() => {
    if (!modal || !lookupTables.length) return undefined;
    let active = true;
    Promise.all(lookupTables.map(async (table) => [table, await api.get(`/${table}`)]))
      .then((entries) => { if (active) setLookups(Object.fromEntries(entries)); })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [modal, lookupTables]);

  if (!config) return <Navigate to="/" replace />;

  function openCreate() {
    setEditId(null);
    setForm(initialForm(config));
    setLookups({});
    setError('');
    setModal(true);
  }

  async function openEdit(row) {
    setError('');
    try {
      const fullRow = await api.get(`/${config.table}/${encodeURIComponent(row.id)}`);
      setEditId(row.id);
      setForm(initialForm(config, fullRow));
      setLookups({});
      setModal(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function updateField(key, value) {
    setForm((current) => {
      const next = { ...current, [key]: value };
      if (config.table === 'payment' && key === 'payment_type') {
        next.sale_invoice_id = '';
        next.farmer_id = '';
      }
      return next;
    });
  }

  function updateDetail(detailTable, index, key, value) {
    setForm((current) => ({
      ...current,
      details: {
        ...current.details,
        [detailTable]: current.details[detailTable].map((row, rowIndex) => rowIndex === index ? { ...row, [key]: value } : row)
      }
    }));
  }

  function addDetail(detail) {
    const blank = Object.fromEntries(detail.fields.map((field) => [field.key, field.defaultValue || '']));
    setForm((current) => ({ ...current, details: { ...current.details, [detail.table]: [...current.details[detail.table], blank] } }));
  }

  function removeDetail(detailTable, index) {
    setForm((current) => ({
      ...current,
      details: { ...current.details, [detailTable]: current.details[detailTable].filter((_, rowIndex) => rowIndex !== index) }
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = Object.fromEntries(config.fields.map((field) => [field.key, toValue(field, form[field.key])]));
    if (config.details) {
      payload.details = Object.fromEntries(config.details.map((detail) => [
        detail.table,
        form.details[detail.table]
          .filter((row) => Object.values(row).some((value) => value !== '' && value !== null && value !== undefined))
          .map((row) => Object.fromEntries(detail.fields.map((field) => [field.key, toValue(field, row[field.key])])))
      ]));
    }
    try {
      if (editId === null) await api.post(`/${config.table}`, payload);
      else await api.put(`/${config.table}/${encodeURIComponent(editId)}`, payload);
      setModal(false);
      const result = await api.get(`/${config.table}?search=${encodeURIComponent(search)}`);
      setRows(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteRow(row) {
    if (!window.confirm(`Delete this ${config.title.toLowerCase()} record?`)) return;
    setError('');
    try {
      await api.delete(`/${config.table}/${encodeURIComponent(row.id)}`);
      setRows((current) => current.filter((item) => item.id !== row.id));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const visibleFields = config.table === 'payment'
    ? config.fields.filter((field) => field.key !== 'sale_invoice_id' || form.payment_type === 'IN')
      .filter((field) => field.key !== 'farmer_id' || form.payment_type === 'OUT')
    : config.fields;

  return (
    <section>
      <div className="page-heading">
        <div><p className="eyebrow">RECORDS</p><h1>{config.title}</h1><p className="muted">Search and manage {config.title.toLowerCase()} records.</p></div>
        <button className="button primary" onClick={openCreate}>＋ Add {config.title.replace(/s$/, '')}</button>
      </div>
      <div className="table-toolbar">
        <label className="search-box"><span>⌕</span><input aria-label="Search records" placeholder={`Search ${config.title.toLowerCase()}…`} value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <span className="record-count">{rows.length} records</span>
      </div>
      {error && <div className="alert error-alert">{error}</div>}
      <div className="data-card table-scroll">
        <table>
          <thead><tr>{config.columns.map(([key, label]) => <th key={key}>{label}</th>)}<th className="actions-heading">Actions</th></tr></thead>
          <tbody>
            {loading ? <tr><td className="empty-cell" colSpan={config.columns.length + 1}>Loading records…</td></tr> : rows.length === 0 ? <tr><td className="empty-cell" colSpan={config.columns.length + 1}>No records found.</td></tr> : rows.map((row) => (
              <tr key={row.id}>
                {config.columns.map(([key]) => <td key={key}>{displayValue(row[key], key.endsWith('_date') ? 'date' : key === 'paid_at' ? 'datetime-local' : undefined)}</td>)}
                <td className="row-actions"><button className="text-button" onClick={() => openEdit(row)}>Edit</button><button className="text-button danger-text" onClick={() => deleteRow(row)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(false); }}>
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="record-modal-title">
            <div className="modal-heading"><div><p className="eyebrow">{editId === null ? 'NEW RECORD' : 'UPDATE RECORD'}</p><h2 id="record-modal-title">{editId === null ? 'Add' : 'Edit'} {config.title.replace(/s$/, '')}</h2></div><button className="icon-button" type="button" aria-label="Close" onClick={() => setModal(false)}>×</button></div>
            <form onSubmit={submit}>
              <div className="form-grid">
                {visibleFields.map((field) => {
                  const requiredField = config.table === 'payment' && ['sale_invoice_id', 'farmer_id'].includes(field.key)
                    ? { ...field, required: true }
                    : field;
                  return (
                  <label className="field" key={field.key}>
                    <span>{requiredField.label}{requiredField.required && <i> *</i>}</span>
                    <FieldControl field={requiredField} value={form[field.key]} options={lookups[field.resource]} onChange={(value) => updateField(field.key, value)} />
                  </label>
                  );
                })}
              </div>
              {config.details?.map((detail) => (
                <div className="detail-section" key={detail.table}>
                  <div className="detail-heading"><div><h3>{detail.title}</h3><span className="muted">{form.details?.[detail.table]?.length || 0} rows</span></div><button className="button secondary small-button" type="button" onClick={() => addDetail(detail)}>＋ Add row</button></div>
                  {(form.details?.[detail.table] || []).map((row, index) => (
                    <div className="detail-row" key={`${detail.table}-${index}`}>
                      <span className="detail-index">{index + 1}</span>
                      {detail.fields.map((field) => (
                        <label className="field" key={field.key}>
                          <span>{field.label}{field.required && <i> *</i>}</span>
                          <FieldControl field={field} value={row[field.key]} options={lookups[field.resource]} onChange={(value) => updateDetail(detail.table, index, field.key, value)} />
                        </label>
                      ))}
                      <button className="icon-button remove-row" type="button" aria-label="Remove row" onClick={() => removeDetail(detail.table, index)}>×</button>
                    </div>
                  ))}
                </div>
              ))}
              {error && <div className="alert error-alert">{error}</div>}
              <div className="modal-actions"><button className="button secondary" type="button" onClick={() => setModal(false)}>Cancel</button><button className="button primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save record'}</button></div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}