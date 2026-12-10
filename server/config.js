const TABLES = {
  department: { primaryKey: ['id'], columns: ['name', 'description'], search: ['name', 'description'] },
  shift: { primaryKey: ['id'], columns: ['name', 'start_time', 'end_time'], search: ['name'] },
  employee: {
    primaryKey: ['id'],
    columns: ['employee_code', 'first_name', 'last_name', 'email', 'phone', 'hire_date', 'salary', 'department_id', 'shift_id', 'manager_id'],
    search: ['employee_code', 'first_name', 'last_name', 'email', 'phone'],
    joins: [
      { sql: 'LEFT JOIN department d ON d.id = t.department_id', select: 'd.name', as: 'department_name', search: 'd.name' },
      { sql: 'LEFT JOIN shift s ON s.id = t.shift_id', select: 's.name', as: 'shift_name', search: 's.name' },
      { sql: 'LEFT JOIN employee m ON m.id = t.manager_id', select: "CONCAT(m.first_name, ' ', m.last_name)", as: 'manager_name', search: "CONCAT(m.first_name, ' ', m.last_name)" }
    ],
    children: ['employee_phone']
  },
  farmer: { primaryKey: ['id'], columns: ['name', 'phone', 'national_id', 'address'], search: ['name', 'phone', 'national_id', 'address'] },
  customer: { primaryKey: ['id'], columns: ['name', 'phone', 'email', 'address'], search: ['name', 'phone', 'email', 'address'] },
  godown: { primaryKey: ['id'], columns: ['name', 'location', 'capacity_kg'], search: ['name', 'location'] },
  machine: { primaryKey: ['id'], columns: ['name', 'machine_type', 'serial_number', 'capacity_kg_per_hour', 'status'], search: ['name', 'machine_type', 'serial_number', 'status'] },
  vehicle: { primaryKey: ['id'], columns: ['registration_number', 'make', 'model', 'capacity_kg'], search: ['registration_number', 'make', 'model'] },
  product: { primaryKey: ['id'], columns: ['name', 'category', 'unit', 'sale_price'], search: ['name', 'category', 'unit'] },
  supplier: { primaryKey: ['id'], columns: ['name', 'phone', 'email', 'address'], search: ['name', 'phone', 'email', 'address'] },
  paddy_purchase: {
    primaryKey: ['id'],
    columns: ['purchase_no', 'farmer_id', 'purchase_date', 'gross_kg', 'net_kg', 'rate_per_kg', 'total_amount', 'status'],
    search: ['purchase_no', 'status'],
    joins: [{ sql: 'LEFT JOIN farmer f ON f.id = t.farmer_id', select: 'f.name', as: 'farmer_name', search: 'f.name' }],
    children: ['purchase_detail']
  },
  quality_test: {
    primaryKey: ['id'],
    columns: ['paddy_purchase_id', 'test_date', 'moisture_pct', 'foreign_matter_pct', 'grade', 'remarks'],
    search: ['grade', 'remarks'],
    joins: [{ sql: 'LEFT JOIN paddy_purchase pp ON pp.id = t.paddy_purchase_id', select: 'pp.purchase_no', as: 'purchase_no', search: 'pp.purchase_no' }]
  },
  milling_batch: {
    primaryKey: ['id'],
    columns: ['batch_no', 'godown_id', 'machine_id', 'batch_date', 'status', 'notes'],
    search: ['batch_no', 'status', 'notes'],
    joins: [
      { sql: 'LEFT JOIN godown g ON g.id = t.godown_id', select: 'g.name', as: 'godown_name', search: 'g.name' },
      { sql: 'LEFT JOIN machine m ON m.id = t.machine_id', select: 'm.name', as: 'machine_name', search: 'm.name' }
    ],
    children: ['milling_input', 'milling_output']
  },
  sale_invoice: {
    primaryKey: ['id'],
    columns: ['invoice_no', 'customer_id', 'invoice_date', 'total_amount', 'paid_amount', 'status'],
    search: ['invoice_no', 'status'],
    joins: [{ sql: 'LEFT JOIN customer c ON c.id = t.customer_id', select: 'c.name', as: 'customer_name', search: 'c.name' }],
    children: ['sale_detail']
  },
  payment: {
    primaryKey: ['id'],
    columns: ['receipt_no', 'sale_invoice_id', 'farmer_id', 'payment_type', 'amount', 'payment_method', 'paid_at', 'notes'],
    search: ['receipt_no', 'payment_type', 'payment_method', 'notes'],
    joins: [
      { sql: 'LEFT JOIN sale_invoice si ON si.id = t.sale_invoice_id', select: 'si.invoice_no', as: 'invoice_no', search: 'si.invoice_no' },
      { sql: 'LEFT JOIN farmer f ON f.id = t.farmer_id', select: 'f.name', as: 'farmer_name', search: 'f.name' }
    ]
  },
  maintenance: {
    primaryKey: ['id'],
    columns: ['machine_id', 'supplier_id', 'maintenance_date', 'description', 'cost', 'status'],
    search: ['description', 'status'],
    joins: [
      { sql: 'LEFT JOIN machine m ON m.id = t.machine_id', select: 'm.name', as: 'machine_name', search: 'm.name' },
      { sql: 'LEFT JOIN supplier s ON s.id = t.supplier_id', select: 's.name', as: 'supplier_name', search: 's.name' }
    ]
  },
  inventory: {
    primaryKey: ['id'],
    columns: ['godown_id', 'product_id', 'quantity_kg', 'reorder_level_kg'],
    search: [],
    joins: [
      { sql: 'LEFT JOIN godown g ON g.id = t.godown_id', select: 'g.name', as: 'godown_name', search: 'g.name' },
      { sql: 'LEFT JOIN product p ON p.id = t.product_id', select: 'p.name', as: 'product_name', search: 'p.name' }
    ]
  },
  transport_trip: {
    primaryKey: ['id'],
    columns: ['trip_no', 'vehicle_id', 'driver_id', 'trip_date', 'origin', 'destination', 'freight_cost', 'status'],
    search: ['trip_no', 'origin', 'destination', 'status'],
    joins: [
      { sql: 'LEFT JOIN vehicle v ON v.id = t.vehicle_id', select: 'v.registration_number', as: 'vehicle_registration', search: 'v.registration_number' },
      { sql: 'LEFT JOIN employee e ON e.id = t.driver_id', select: "CONCAT(e.first_name, ' ', e.last_name)", as: 'driver_name', search: "CONCAT(e.first_name, ' ', e.last_name)" }
    ]
  },
  expense: { primaryKey: ['id'], columns: ['category', 'description', 'expense_date', 'amount', 'payment_method'], search: ['category', 'description', 'payment_method'] },
  purchase_detail: {
    primaryKey: ['paddy_purchase_id', 'line_no'],
    columns: ['paddy_purchase_id', 'line_no', 'product_id', 'quantity_kg', 'rate_per_kg', 'line_total'],
    search: [],
    joins: [{ sql: 'LEFT JOIN product p ON p.id = t.product_id', select: 'p.name', as: 'product_name', search: 'p.name' }]
  },
  sale_detail: {
    primaryKey: ['sale_invoice_id', 'line_no'],
    columns: ['sale_invoice_id', 'line_no', 'product_id', 'quantity_kg', 'unit_price', 'line_total'],
    search: [],
    joins: [{ sql: 'LEFT JOIN product p ON p.id = t.product_id', select: 'p.name', as: 'product_name', search: 'p.name' }]
  },
  milling_input: { primaryKey: ['milling_batch_id', 'line_no'], columns: ['milling_batch_id', 'line_no', 'material_name', 'quantity_kg'], search: ['material_name'] },
  milling_output: {
    primaryKey: ['milling_batch_id', 'line_no'],
    columns: ['milling_batch_id', 'line_no', 'product_id', 'quantity_kg'],
    search: [],
    joins: [{ sql: 'LEFT JOIN product p ON p.id = t.product_id', select: 'p.name', as: 'product_name', search: 'p.name' }]
  },
  employee_phone: { primaryKey: ['employee_id', 'phone'], columns: ['employee_id', 'phone'], search: ['phone'] }
};

module.exports = { TABLES };