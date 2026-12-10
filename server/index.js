require('dotenv').config();

const bcrypt = require('bcryptjs');
const cors = require('cors');
const express = require('express');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');
const { TABLES } = require('./config');

const app = express();
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'rice_mill',
  waitForConnections: true,
  connectionLimit: 10,
  connectTimeout: 5000
});
const jwtSecret = process.env.JWT_SECRET || 'secret123';

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function quote(identifier) {
  return `\`${identifier}\``;
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function getTable(table) {
  const config = TABLES[table];
  if (!config) {
    const error = new Error('Unknown table');
    error.status = 404;
    throw error;
  }
  return config;
}

function pickColumns(source, columns) {
  return columns.filter((column) => Object.hasOwn(source, column));
}

function getKeyValues(config, req) {
  if (req.params.id !== undefined && config.primaryKey.length === 1) {
    return [req.params.id];
  }
  return config.primaryKey.map((column) => req.body?.[column] ?? req.query[column]);
}

function keyWhere(config) {
  return config.primaryKey.map((column) => `${quote(column)} = ?`).join(' AND ');
}

async function findRow(connection, table, config, keyValues) {
  const [rows] = await connection.query(
    `SELECT * FROM ${quote(table)} WHERE ${keyWhere(config)} LIMIT 1`,
    keyValues
  );
  return rows[0];
}

async function findDetails(connection, parentTable, config, parentId) {
  if (!config.children) return undefined;
  const details = {};
  for (const childTable of config.children) {
    const ownerColumn = `${parentTable}_id`;
    const childConfig = getTable(childTable);
    const orderBy = childConfig.primaryKey.filter((column) => column !== ownerColumn);
    const [rows] = await connection.query(
      `SELECT * FROM ${quote(childTable)} WHERE ${quote(ownerColumn)} = ? ORDER BY ${orderBy.map(quote).join(', ')}`,
      [parentId]
    );
    details[childTable] = rows;
  }
  return details;
}

async function insertDetails(connection, parentTable, config, details, parentId) {
  if (details === undefined) return;
  if (!isRecord(details) || !config.children) {
    const error = new Error('Details are not supported for this record');
    error.status = 400;
    throw error;
  }

  const unknown = Object.keys(details).find((table) => !config.children.includes(table));
  if (unknown) {
    const error = new Error('Unknown detail table');
    error.status = 400;
    throw error;
  }

  for (const [childTable, rows] of Object.entries(details)) {
    if (!Array.isArray(rows)) {
      const error = new Error(`Details for ${childTable} must be an array`);
      error.status = 400;
      throw error;
    }

    const childConfig = getTable(childTable);
    const ownerColumn = `${parentTable}_id`;
    if (!childConfig.columns.includes(ownerColumn)) {
      const error = new Error('Invalid detail relationship');
      error.status = 500;
      throw error;
    }

    await connection.query(`DELETE FROM ${quote(childTable)} WHERE ${quote(ownerColumn)} = ?`, [parentId]);
    for (const [index, row] of rows.entries()) {
      if (!isRecord(row)) {
        const error = new Error(`Each ${childTable} detail must be an object`);
        error.status = 400;
        throw error;
      }
      const values = {};
      for (const column of pickColumns(row, childConfig.columns)) values[column] = row[column];
      values[ownerColumn] = parentId;
      if (childConfig.columns.includes('line_no') && values.line_no == null) values.line_no = index + 1;

      const columns = childConfig.columns.filter((column) => Object.hasOwn(values, column));
      if (columns.length === 0) continue;
      await connection.query(
        `INSERT INTO ${quote(childTable)} (${columns.map(quote).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
        columns.map((column) => values[column])
      );
    }
  }
}

function authenticate(req, res, next) {
  const authorization = req.get('authorization') || '';
  if (!authorization.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    req.admin = jwt.verify(authorization.slice(7), jwtSecret);
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

app.post('/api/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    const [rows] = await pool.query('SELECT id, username, password_hash FROM admin WHERE username = ? LIMIT 1', [username]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    const token = jwt.sign({ sub: String(rows[0].id), username: rows[0].username }, jwtSecret, { expiresIn: '12h' });
    return res.json({ token, username: rows[0].username });
  } catch (error) {
    return next(error);
  }
});

app.use('/api', authenticate);

app.get('/api/dashboard', async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM farmer) AS total_farmers,
        (SELECT COUNT(*) FROM customer) AS total_customers,
        (SELECT COALESCE(SUM(net_kg), 0) FROM paddy_purchase) AS paddy_purchased_kg,
        (SELECT COALESCE(SUM(i.quantity_kg), 0) FROM inventory i JOIN product p ON p.id = i.product_id WHERE p.category = 'Rice') AS rice_in_stock_kg,
        (SELECT COALESCE(SUM(total_amount), 0) FROM sale_invoice) AS total_sales,
        (SELECT COALESCE(SUM(GREATEST(total_amount - paid_amount, 0)), 0) FROM sale_invoice) AS pending_customer_payments,
        GREATEST(
          (SELECT COALESCE(SUM(total_amount), 0) FROM paddy_purchase) -
          (SELECT COALESCE(SUM(amount), 0) FROM payment WHERE payment_type = 'OUT'),
          0
        ) AS pending_farmer_payments
    `);
    const values = rows[0];
    return res.json(Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Number(value)])));
  } catch (error) {
    return next(error);
  }
});

app.get('/api/reports/stock', async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT g.id AS godown_id, g.name AS godown_name, p.id AS product_id, p.name AS product_name,
        i.quantity_kg, i.reorder_level_kg
      FROM inventory i
      JOIN godown g ON g.id = i.godown_id
      JOIN product p ON p.id = i.product_id
      ORDER BY g.name, p.name
    `);
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

app.get('/api/reports/pending-payments', async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT 'Customer' AS party_type, c.id AS party_id, c.name AS party_name,
        SUM(GREATEST(si.total_amount - si.paid_amount, 0)) AS pending_amount
      FROM customer c
      JOIN sale_invoice si ON si.customer_id = c.id
      GROUP BY c.id, c.name
      HAVING pending_amount > 0
      UNION ALL
      SELECT 'Farmer' AS party_type, f.id AS party_id, f.name AS party_name,
        GREATEST(COALESCE(SUM(pp.total_amount), 0) - COALESCE((
          SELECT SUM(pm.amount) FROM payment pm WHERE pm.farmer_id = f.id AND pm.payment_type = 'OUT'
        ), 0), 0) AS pending_amount
      FROM farmer f
      LEFT JOIN paddy_purchase pp ON pp.farmer_id = f.id
      GROUP BY f.id, f.name
      HAVING pending_amount > 0
      ORDER BY party_type, party_name
    `);
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

app.get('/api/reports/batch-yield', async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT b.id AS milling_batch_id, b.batch_no, b.batch_date, b.status,
        COALESCE(i.input_kg, 0) AS input_kg,
        COALESCE(o.output_kg, 0) AS output_kg,
        ROUND(CASE WHEN COALESCE(i.input_kg, 0) = 0 THEN 0 ELSE COALESCE(o.output_kg, 0) / i.input_kg * 100 END, 2) AS yield_pct
      FROM milling_batch b
      LEFT JOIN (
        SELECT milling_batch_id, SUM(quantity_kg) AS input_kg
        FROM milling_input GROUP BY milling_batch_id
      ) i ON i.milling_batch_id = b.id
      LEFT JOIN (
        SELECT milling_batch_id, SUM(quantity_kg) AS output_kg
        FROM milling_output GROUP BY milling_batch_id
      ) o ON o.milling_batch_id = b.id
      ORDER BY b.batch_date DESC, b.id DESC
    `);
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

app.get('/api/:table', async (req, res, next) => {
  try {
    const config = getTable(req.params.table);
    const joins = (config.joins || []).map((join) => join.sql).join(' ');
    const selected = (config.joins || []).map((join) => `${join.select} AS ${quote(join.as)}`);
    const expressions = [
      ...config.search.map((column) => `t.${quote(column)}`),
      ...(config.joins || []).map((join) => join.search)
    ];
    const term = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const conditions = [];
    const values = [];
    const filters = config.columns.filter((column) => typeof req.query[column] === 'string' && req.query[column] !== '');
    for (const column of filters) {
      conditions.push(`t.${quote(column)} = ?`);
      values.push(req.query[column]);
    }
    if (term && expressions.length) {
      conditions.push(`(${expressions.map((expression) => `${expression} LIKE ?`).join(' OR ')})`);
      values.push(...expressions.map(() => `%${term}%`));
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT t.*${selected.length ? `, ${selected.join(', ')}` : ''} FROM ${quote(req.params.table)} t ${joins} ${where}`,
      values
    );
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

app.get('/api/:table/:id', async (req, res, next) => {
  try {
    const config = getTable(req.params.table);
    if (config.primaryKey.length !== 1) {
      return res.status(400).json({ error: 'Use primary-key query parameters for composite-key records' });
    }
    const row = await findRow(pool, req.params.table, config, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Record not found' });
    if (config.children) row.details = await findDetails(pool, req.params.table, config, req.params.id);
    return res.json(row);
  } catch (error) {
    return next(error);
  }
});

app.post('/api/:table', async (req, res, next) => {
  let connection;
  try {
    const table = req.params.table;
    const config = getTable(table);
    if (!isRecord(req.body)) return res.status(400).json({ error: 'A record object is required' });
    const columns = pickColumns(req.body, config.columns);
    if (!columns.length) return res.status(400).json({ error: 'No writable columns supplied' });

    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [result] = await connection.query(
      `INSERT INTO ${quote(table)} (${columns.map(quote).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
      columns.map((column) => req.body[column])
    );
    const keyValues = config.primaryKey.map((column) => column === 'id' ? result.insertId : req.body[column]);
    const parentId = config.primaryKey.length === 1 ? keyValues[0] : undefined;
    await insertDetails(connection, table, config, req.body.details, parentId);
    const row = await findRow(connection, table, config, keyValues);
    if (config.children) row.details = await findDetails(connection, table, config, parentId);
    await connection.commit();
    return res.status(201).json(row);
  } catch (error) {
    if (connection) await connection.rollback();
    return next(error);
  } finally {
    if (connection) connection.release();
  }
});

async function updateRecord(req, res, next) {
  let connection;
  try {
    const table = req.params.table;
    const config = getTable(table);
    if (!isRecord(req.body)) return res.status(400).json({ error: 'A record object is required' });
    const keyValues = getKeyValues(config, req);
    if (keyValues.some((value) => value === undefined || value === null || value === '')) {
      return res.status(400).json({ error: 'Primary-key values are required' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    const existing = await findRow(connection, table, config, keyValues);
    if (!existing) {
      await connection.rollback();
      return res.status(404).json({ error: 'Record not found' });
    }

    const columns = pickColumns(req.body, config.columns).filter((column) => !config.primaryKey.includes(column));
    if (columns.length) {
      await connection.query(
        `UPDATE ${quote(table)} SET ${columns.map((column) => `${quote(column)} = ?`).join(', ')} WHERE ${keyWhere(config)}`,
        [...columns.map((column) => req.body[column]), ...keyValues]
      );
    }
    const parentId = config.primaryKey.length === 1 ? keyValues[0] : undefined;
    await insertDetails(connection, table, config, req.body.details, parentId);
    const row = await findRow(connection, table, config, keyValues);
    if (config.children) row.details = await findDetails(connection, table, config, parentId);
    await connection.commit();
    return res.json(row);
  } catch (error) {
    if (connection) await connection.rollback();
    return next(error);
  } finally {
    if (connection) connection.release();
  }
}

app.put('/api/:table', updateRecord);
app.put('/api/:table/:id', updateRecord);

app.delete('/api/:table', async (req, res, next) => {
  try {
    const table = req.params.table;
    const config = getTable(table);
    const keyValues = getKeyValues(config, req);
    if (keyValues.some((value) => value === undefined || value === null || value === '')) {
      return res.status(400).json({ error: 'Primary-key values are required' });
    }
    const [result] = await pool.query(`DELETE FROM ${quote(table)} WHERE ${keyWhere(config)}`, keyValues);
    if (!result.affectedRows) return res.status(404).json({ error: 'Record not found' });
    return res.json({ deleted: true });
  } catch (error) {
    return next(error);
  }
});

app.delete('/api/:table/:id', async (req, res, next) => {
  try {
    const table = req.params.table;
    const config = getTable(table);
    if (config.primaryKey.length !== 1) {
      return res.status(400).json({ error: 'Use primary-key body fields for composite-key records' });
    }
    const [result] = await pool.query(`DELETE FROM ${quote(table)} WHERE ${keyWhere(config)}`, [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Record not found' });
    return res.json({ deleted: true });
  } catch (error) {
    return next(error);
  }
});

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const clientErrors = new Set([
    'ER_NO_REFERENCED_ROW_2', 'ER_ROW_IS_REFERENCED_2', 'ER_CHECK_CONSTRAINT_VIOLATED',
    'ER_BAD_NULL_ERROR', 'ER_TRUNCATED_WRONG_VALUE', 'ER_DATA_TOO_LONG'
  ]);
  const status = error.status || (error.code === 'ER_DUP_ENTRY' ? 409 : clientErrors.has(error.code) ? 400 : 500);
  const message = status === 500 ? 'Internal server error' : status === 400 && error.code ? 'Invalid data or related records prevent this operation' : error.message;
  console.error(error);
  return res.status(status).json({ error: message });
});

async function waitForDatabase() {
  for (;;) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (error) {
      console.error(`Database unavailable; retrying: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

async function start() {
  await waitForDatabase();
  const port = Number(process.env.PORT || 5000);
  app.listen(port, '0.0.0.0', () => console.log(`Rice Mill API listening on ${port}`));
}

start().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});