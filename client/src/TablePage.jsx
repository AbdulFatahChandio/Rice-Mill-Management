import { useEffect, useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { FaPlus, FaTrash } from 'react-icons/fa';
import { api } from './api';
import { TABLES } from './config';
import { Badge, DataTable, FormField, Modal, PageHeader, SearchBar, useToast } from './Ui.jsx';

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

function FieldControl({ field, value, options, onChange, validationKey, error }) {
  const choices = field.type === 'relation'
    ? (options || []).map((option) => {
      const labels = Array.isArray(field.labelKey) ? field.labelKey : [field.labelKey];
      return { value: option.id, label: labels.map((key) => option[key]).filter(Boolean).join(' ') || option.id };
    })
    : (field.options || []).map((option) => ({ value: option, label: option }));

  if (field.type === 'select' || field.type === 'relation') {
    return (
      <select value={value ?? ''} required={field.required} data-validation-key={validationKey} aria-invalid={Boolean(error)} onChange={(event) => onChange(event.target.value)}>
        <option value="">Select {field.label.toLowerCase()}</option>
        {choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
      </select>
    );
  }
  if (field.type === 'textarea') {
    return <textarea value={value ?? ''} required={field.required} data-validation-key={validationKey} aria-invalid={Boolean(error)} onChange={(event) => onChange(event.target.value)} rows="3" />;
  }
  return (
    <input
      type={field.type || 'text'}
      value={value ?? ''}
      required={field.required}
      step={field.type === 'number' ? 'any' : undefined}
      data-validation-key={validationKey}
      aria-invalid={Boolean(error)}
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
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewRow, setViewRow] = useState(null);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [lookups, setLookups] = useState({});
  const showToast = useToast();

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
    setFieldErrors({});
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
      setFieldErrors({});
      setLookups({});
      setModal(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function updateField(key, value) {
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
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
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[`${detailTable}.${index}.${key}`];
      return next;
    });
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
    const errors = {};
    visibleFields.forEach((field) => {
      const required = field.required || (config.table === 'payment' && ['sale_invoice_id', 'farmer_id'].includes(field.key));
      const value = String(form[field.key] ?? '').trim();
      if (required && !value) errors[field.key] = `${field.label} is required.`;
      else if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[field.key] = 'Enter a valid email address.';
      else if (field.type === 'number' && value && !Number.isFinite(Number(value))) errors[field.key] = 'Enter a valid number.';
    });
    (config.details || []).forEach((detail) => {
      (form.details?.[detail.table] || []).forEach((row, index) => {
        const hasValues = Object.values(row).some((value) => value !== '' && value !== null && value !== undefined);
        if (hasValues) detail.fields.forEach((field) => {
          if (field.required && !String(row[field.key] ?? '').trim()) errors[`${detail.table}.${index}.${field.key}`] = `${field.label} is required.`;
        });
      });
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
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
      showToast(editId === null ? `${config.title.replace(/s$/, '')} added.` : `${config.title.replace(/s$/, '')} updated.`);
    } catch (requestError) {
      setError(requestError.message);
      showToast(requestError.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function deleteRow() {
    const row = deleteTarget;
    if (!row) return;
    setError('');
    try {
      await api.delete(`/${config.table}/${encodeURIComponent(row.id)}`);
      setRows((current) => current.filter((item) => item.id !== row.id));
      setDeleteTarget(null);
      showToast(`${config.title.replace(/s$/, '')} deleted.`);
    } catch (requestError) {
      setError(requestError.message);
      showToast(requestError.message, 'error');
    }
  }

  const visibleFields = config.table === 'payment'
    ? config.fields.filter((field) => field.key !== 'sale_invoice_id' || form.payment_type === 'IN')
      .filter((field) => field.key !== 'farmer_id' || form.payment_type === 'OUT')
    : config.fields;

  return (
    <section>
      <PageHeader
        eyebrow="RECORDS"
        title={config.title}
        subtitle={`Search and manage ${config.title.toLowerCase()} records.`}
        action={<button className="button primary" type="button" onClick={openCreate}><FaPlus aria-hidden="true" />Add {config.title.replace(/s$/, '')}</button>}
      />
      <div className="table-toolbar">
        <SearchBar value={search} onChange={setSearch} placeholder={`Search ${config.title.toLowerCase()}…`} />
        <span className="record-count">{rows.length} records</span>
      </div>
      {error && <div className="alert error-alert">{error}</div>}
      <DataTable
        columns={config.columns}
        rows={rows}
        loading={loading}
        actions={{ onView: setViewRow, onEdit: openEdit, onDelete: setDeleteTarget }}
        renderCell={(value, key) => key === 'status' ? <Badge>{value}</Badge> : displayValue(value, key.endsWith('_date') ? 'date' : key === 'paid_at' ? 'datetime-local' : undefined)}
      />

      {modal && (
        <Modal
          eyebrow={editId === null ? 'NEW RECORD' : 'UPDATE RECORD'}
          title={`${editId === null ? 'Add' : 'Edit'} ${config.title.replace(/s$/, '')}`}
          onClose={() => setModal(false)}
          wide={Boolean(config.details?.length)}
          actions={<><button className="button secondary" type="button" onClick={() => setModal(false)}>Cancel</button><button className="button primary" type="submit" form="record-form" disabled={saving}>{saving ? 'Saving…' : 'Save record'}</button></>}
        >
          <form id="record-form" noValidate onSubmit={submit}>
              <div className="form-grid">
                {visibleFields.map((field) => {
                  const requiredField = config.table === 'payment' && ['sale_invoice_id', 'farmer_id'].includes(field.key)
                    ? { ...field, required: true }
                    : field;
                  return (
                    <FormField key={field.key} label={requiredField.label} required={requiredField.required} error={fieldErrors[field.key]}>
                      <FieldControl field={requiredField} value={form[field.key]} options={lookups[field.resource]} validationKey={field.key} error={fieldErrors[field.key]} onChange={(value) => updateField(field.key, value)} />
                    </FormField>
                  );
                })}
              </div>
              {config.details?.map((detail) => (
                <div className="detail-section" key={detail.table}>
                  <div className="detail-heading"><div><h3>{detail.title}</h3><span className="muted">{form.details?.[detail.table]?.length || 0} rows</span></div><button className="button secondary small-button" type="button" onClick={() => addDetail(detail)}><FaPlus aria-hidden="true" />Add row</button></div>
                  {(form.details?.[detail.table] || []).map((row, index) => (
                    <div className="detail-row" key={`${detail.table}-${index}`}>
                      <span className="detail-index">{index + 1}</span>
                      {detail.fields.map((field) => (
                        <FormField key={field.key} label={field.label} required={field.required} error={fieldErrors[`${detail.table}.${index}.${field.key}`]}>
                          <FieldControl field={field} value={row[field.key]} options={lookups[field.resource]} validationKey={`${detail.table}.${index}.${field.key}`} error={fieldErrors[`${detail.table}.${index}.${field.key}`]} onChange={(value) => updateDetail(detail.table, index, field.key, value)} />
                        </FormField>
                      ))}
                      <button className="icon-button remove-row" type="button" aria-label="Remove row" onClick={() => removeDetail(detail.table, index)}><FaTrash aria-hidden="true" /></button>
                    </div>
                  ))}
                </div>
              ))}
              {error && <div className="alert error-alert">{error}</div>}
          </form>
        </Modal>
      )}

      {deleteTarget && <Modal eyebrow="DELETE RECORD" title={`Delete ${config.title.replace(/s$/, '')}?`} onClose={() => setDeleteTarget(null)} actions={<><button className="button secondary" type="button" onClick={() => setDeleteTarget(null)}>Cancel</button><button className="button danger-button" type="button" onClick={deleteRow}>Delete</button></>}>
        <p className="modal-copy">This action cannot be undone. Are you sure you want to delete this {config.title.toLowerCase()} record?</p>
        {error && <div className="alert error-alert">{error}</div>}
      </Modal>}

      {viewRow && <Modal eyebrow="RECORD DETAILS" title={config.title.replace(/s$/, '')} onClose={() => setViewRow(null)} actions={<button className="button secondary" type="button" onClick={() => setViewRow(null)}>Close</button>}>
        <dl className="record-details">{config.columns.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{key === 'status' ? <Badge>{viewRow[key]}</Badge> : displayValue(viewRow[key], key.endsWith('_date') ? 'date' : key === 'paid_at' ? 'datetime-local' : undefined)}</dd></div>)}</dl>
      </Modal>}
    </section>
  );
}