const select = (key, label, options, required = false, defaultValue = '') => ({ key, label, type: 'select', options, required, defaultValue });
const relation = (key, label, resource, labelKey = 'name', required = false) => ({ key, label, type: 'relation', resource, labelKey, required });
const number = (key, label, required = false) => ({ key, label, type: 'number', required });
const date = (key, label, required = false) => ({ key, label, type: 'date', required });
const text = (key, label, required = false) => ({ key, label, type: 'text', required });

export const TABLES = {
  farmers: {
    table: 'farmer', title: 'Farmers', columns: [['name', 'Name'], ['phone', 'Phone'], ['national_id', 'National ID'], ['address', 'Address']],
    fields: [text('name', 'Name', true), text('phone', 'Phone', true), text('national_id', 'National ID'), text('address', 'Address')]
  },
  customers: {
    table: 'customer', title: 'Customers', columns: [['name', 'Name'], ['phone', 'Phone'], ['email', 'Email'], ['address', 'Address']],
    fields: [text('name', 'Name', true), text('phone', 'Phone', true), { ...text('email', 'Email'), type: 'email' }, text('address', 'Address')]
  },
  employees: {
    table: 'employee', title: 'Employees', columns: [['employee_code', 'Code'], ['first_name', 'First name'], ['last_name', 'Last name'], ['department_name', 'Department'], ['shift_name', 'Shift'], ['phone', 'Phone']],
    fields: [text('employee_code', 'Employee code', true), text('first_name', 'First name', true), text('last_name', 'Last name', true), { ...text('email', 'Email'), type: 'email' }, text('phone', 'Phone'), date('hire_date', 'Hire date', true), number('salary', 'Salary', true), relation('department_id', 'Department', 'department', 'name', true), relation('shift_id', 'Shift', 'shift', 'name', true), relation('manager_id', 'Manager', 'employee', ['first_name', 'last_name'])],
    details: [{ table: 'employee_phone', title: 'Additional phone numbers', fields: [text('phone', 'Phone', true)] }]
  },
  departments: {
    table: 'department', title: 'Departments', columns: [['name', 'Name'], ['description', 'Description']],
    fields: [text('name', 'Name', true), text('description', 'Description')]
  },
  shifts: {
    table: 'shift', title: 'Shifts', columns: [['name', 'Name'], ['start_time', 'Start'], ['end_time', 'End']],
    fields: [text('name', 'Name', true), { key: 'start_time', label: 'Start time', type: 'time', required: true }, { key: 'end_time', label: 'End time', type: 'time', required: true }]
  },
  godowns: {
    table: 'godown', title: 'Godowns', columns: [['name', 'Name'], ['location', 'Location'], ['capacity_kg', 'Capacity (kg)']],
    fields: [text('name', 'Name', true), text('location', 'Location', true), number('capacity_kg', 'Capacity (kg)', true)]
  },
  machines: {
    table: 'machine', title: 'Machines', columns: [['name', 'Name'], ['machine_type', 'Type'], ['serial_number', 'Serial'], ['status', 'Status']],
    fields: [text('name', 'Name', true), text('machine_type', 'Machine type', true), text('serial_number', 'Serial number', true), number('capacity_kg_per_hour', 'Capacity (kg/hour)', true), select('status', 'Status', ['Active', 'Maintenance', 'Inactive'], true)]
  },
  vehicles: {
    table: 'vehicle', title: 'Vehicles', columns: [['registration_number', 'Registration'], ['make', 'Make'], ['model', 'Model'], ['capacity_kg', 'Capacity (kg)']],
    fields: [text('registration_number', 'Registration number', true), text('make', 'Make'), text('model', 'Model'), number('capacity_kg', 'Capacity (kg)', true)]
  },
  products: {
    table: 'product', title: 'Products', columns: [['name', 'Name'], ['category', 'Category'], ['unit', 'Unit'], ['sale_price', 'Sale price']],
    fields: [text('name', 'Name', true), select('category', 'Category', ['Rice', 'By-product'], true), text('unit', 'Unit', true), number('sale_price', 'Sale price', true)]
  },
  suppliers: {
    table: 'supplier', title: 'Suppliers', columns: [['name', 'Name'], ['phone', 'Phone'], ['email', 'Email'], ['address', 'Address']],
    fields: [text('name', 'Name', true), text('phone', 'Phone', true), { ...text('email', 'Email'), type: 'email' }, text('address', 'Address')]
  },
  purchases: {
    table: 'paddy_purchase', title: 'Paddy Purchases', columns: [['purchase_no', 'Purchase #'], ['farmer_name', 'Farmer'], ['purchase_date', 'Date'], ['net_kg', 'Net kg'], ['total_amount', 'Total'], ['status', 'Status']],
    fields: [text('purchase_no', 'Purchase number', true), relation('farmer_id', 'Farmer', 'farmer', 'name', true), date('purchase_date', 'Purchase date', true), number('gross_kg', 'Gross kg', true), number('net_kg', 'Net kg', true), number('rate_per_kg', 'Rate per kg', true), number('total_amount', 'Total amount', true), select('status', 'Status', ['Received', 'Processing', 'Completed'], true)],
    details: [{ table: 'purchase_detail', title: 'Purchase details', fields: [relation('product_id', 'Product', 'product', 'name', true), number('quantity_kg', 'Quantity kg', true), number('rate_per_kg', 'Rate per kg', true), number('line_total', 'Line total', true)] }]
  },
  qualityTests: {
    table: 'quality_test', title: 'Quality Tests', columns: [['purchase_no', 'Purchase #'], ['test_date', 'Test date'], ['moisture_pct', 'Moisture %'], ['grade', 'Grade']],
    fields: [relation('paddy_purchase_id', 'Paddy purchase', 'paddy_purchase', 'purchase_no', true), date('test_date', 'Test date', true), number('moisture_pct', 'Moisture %', true), number('foreign_matter_pct', 'Foreign matter %', true), text('grade', 'Grade', true), text('remarks', 'Remarks')]
  },
  batches: {
    table: 'milling_batch', title: 'Milling Batches', columns: [['batch_no', 'Batch #'], ['godown_name', 'Godown'], ['machine_name', 'Machine'], ['batch_date', 'Date'], ['status', 'Status']],
    fields: [text('batch_no', 'Batch number', true), relation('godown_id', 'Godown', 'godown', 'name', true), relation('machine_id', 'Machine', 'machine', 'name', true), date('batch_date', 'Batch date', true), select('status', 'Status', ['Planned', 'Running', 'Completed', 'Cancelled'], true), text('notes', 'Notes')],
    details: [
      { table: 'milling_input', title: 'Milling inputs', fields: [text('material_name', 'Material', true), number('quantity_kg', 'Quantity kg', true)] },
      { table: 'milling_output', title: 'Milling outputs', fields: [relation('product_id', 'Product', 'product', 'name', true), number('quantity_kg', 'Quantity kg', true)] }
    ]
  },
  sales: {
    table: 'sale_invoice', title: 'Sale Invoices', columns: [['invoice_no', 'Invoice #'], ['customer_name', 'Customer'], ['invoice_date', 'Date'], ['total_amount', 'Total'], ['paid_amount', 'Paid'], ['status', 'Status']],
    fields: [text('invoice_no', 'Invoice number', true), relation('customer_id', 'Customer', 'customer', 'name', true), date('invoice_date', 'Invoice date', true), number('total_amount', 'Total amount', true), number('paid_amount', 'Paid amount', true), select('status', 'Status', ['Unpaid', 'Partial', 'Paid'], true)],
    details: [{ table: 'sale_detail', title: 'Sale details', fields: [relation('product_id', 'Product', 'product', 'name', true), number('quantity_kg', 'Quantity kg', true), number('unit_price', 'Unit price', true), number('line_total', 'Line total', true)] }]
  },
  payments: {
    table: 'payment', title: 'Payments', columns: [['receipt_no', 'Receipt #'], ['payment_type', 'Type'], ['invoice_no', 'Invoice'], ['farmer_name', 'Farmer'], ['amount', 'Amount'], ['paid_at', 'Paid at']],
    fields: [text('receipt_no', 'Receipt number', true), select('payment_type', 'Payment type', ['IN', 'OUT'], true, 'IN'), relation('sale_invoice_id', 'Sale invoice', 'sale_invoice', 'invoice_no'), relation('farmer_id', 'Farmer', 'farmer', 'name'), number('amount', 'Amount', true), select('payment_method', 'Method', ['Cash', 'Bank Transfer', 'Cheque', 'Other'], true), { key: 'paid_at', label: 'Paid at', type: 'datetime-local', required: true }, text('notes', 'Notes')]
  },
  inventory: {
    table: 'inventory', title: 'Inventory', columns: [['godown_name', 'Godown'], ['product_name', 'Product'], ['quantity_kg', 'Quantity kg'], ['reorder_level_kg', 'Reorder level kg']],
    fields: [relation('godown_id', 'Godown', 'godown', 'name', true), relation('product_id', 'Product', 'product', 'name', true), number('quantity_kg', 'Quantity kg', true), number('reorder_level_kg', 'Reorder level kg', true)]
  },
  maintenance: {
    table: 'maintenance', title: 'Maintenance', columns: [['machine_name', 'Machine'], ['supplier_name', 'Supplier'], ['maintenance_date', 'Date'], ['cost', 'Cost'], ['status', 'Status']],
    fields: [relation('machine_id', 'Machine', 'machine', 'name', true), relation('supplier_id', 'Supplier', 'supplier', 'name'), date('maintenance_date', 'Maintenance date', true), text('description', 'Description', true), number('cost', 'Cost', true), select('status', 'Status', ['Scheduled', 'In Progress', 'Completed'], true)]
  },
  trips: {
    table: 'transport_trip', title: 'Transport Trips', columns: [['trip_no', 'Trip #'], ['vehicle_registration', 'Vehicle'], ['driver_name', 'Driver'], ['trip_date', 'Date'], ['origin', 'Origin'], ['destination', 'Destination'], ['status', 'Status']],
    fields: [text('trip_no', 'Trip number', true), relation('vehicle_id', 'Vehicle', 'vehicle', 'registration_number', true), relation('driver_id', 'Driver', 'employee', ['first_name', 'last_name'], true), date('trip_date', 'Trip date', true), text('origin', 'Origin', true), text('destination', 'Destination', true), number('freight_cost', 'Freight cost', true), select('status', 'Status', ['Scheduled', 'In Transit', 'Completed', 'Cancelled'], true)]
  },
  expenses: {
    table: 'expense', title: 'Expenses', columns: [['category', 'Category'], ['description', 'Description'], ['expense_date', 'Date'], ['amount', 'Amount'], ['payment_method', 'Method']],
    fields: [text('category', 'Category', true), text('description', 'Description', true), date('expense_date', 'Expense date', true), number('amount', 'Amount', true), select('payment_method', 'Method', ['Cash', 'Bank Transfer', 'Cheque', 'Other'], true)]
  }
};

export const TABLE_LIST = Object.entries(TABLES).map(([key, config]) => ({ key, title: config.title }));

export const REPORTS = [
  { key: 'stock', title: 'Stock Report', path: '/reports/stock', columns: [['godown_name', 'Godown'], ['product_name', 'Product'], ['quantity_kg', 'Quantity kg'], ['reorder_level_kg', 'Reorder level kg']] },
  { key: 'pending', title: 'Pending Payments', path: '/reports/pending-payments', columns: [['party_type', 'Type'], ['party_name', 'Name'], ['pending_amount', 'Pending amount']] },
  { key: 'yield', title: 'Batch Yield', path: '/reports/batch-yield', columns: [['batch_no', 'Batch #'], ['batch_date', 'Date'], ['input_kg', 'Input kg'], ['output_kg', 'Output kg'], ['yield_pct', 'Yield %']] }
];