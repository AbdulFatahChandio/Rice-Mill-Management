CREATE DATABASE IF NOT EXISTS rice_mill CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE rice_mill;

CREATE TABLE department (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE shift (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE employee (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_code VARCHAR(30) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE,
    phone VARCHAR(30),
    hire_date DATE NOT NULL,
    salary DECIMAL(12, 2) NOT NULL DEFAULT 0,
    department_id INT NOT NULL,
    shift_id INT NOT NULL,
    manager_id INT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (salary >= 0),
    FOREIGN KEY (department_id) REFERENCES department(id),
    FOREIGN KEY (shift_id) REFERENCES shift(id),
    FOREIGN KEY (manager_id) REFERENCES employee(id) ON DELETE SET NULL
);

CREATE TABLE farmer (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    phone VARCHAR(30) NOT NULL UNIQUE,
    national_id VARCHAR(50) UNIQUE,
    address VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE customer (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    phone VARCHAR(30) NOT NULL UNIQUE,
    email VARCHAR(150) UNIQUE,
    address VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE godown (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    location VARCHAR(255) NOT NULL,
    capacity_kg DECIMAL(14, 2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (capacity_kg > 0)
);

CREATE TABLE machine (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    machine_type VARCHAR(100) NOT NULL,
    serial_number VARCHAR(80) NOT NULL UNIQUE,
    capacity_kg_per_hour DECIMAL(12, 2) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (capacity_kg_per_hour > 0),
    CHECK (status IN ('Active', 'Maintenance', 'Inactive'))
);

CREATE TABLE vehicle (
    id INT AUTO_INCREMENT PRIMARY KEY,
    registration_number VARCHAR(40) NOT NULL UNIQUE,
    make VARCHAR(80),
    model VARCHAR(80),
    capacity_kg DECIMAL(12, 2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (capacity_kg > 0)
);

CREATE TABLE product (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    category VARCHAR(60) NOT NULL,
    unit VARCHAR(20) NOT NULL DEFAULT 'kg',
    sale_price DECIMAL(12, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (sale_price >= 0)
);

CREATE TABLE supplier (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    phone VARCHAR(30) NOT NULL UNIQUE,
    email VARCHAR(150) UNIQUE,
    address VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE paddy_purchase (
    id INT AUTO_INCREMENT PRIMARY KEY,
    purchase_no VARCHAR(40) NOT NULL UNIQUE,
    farmer_id INT NOT NULL,
    purchase_date DATE NOT NULL,
    gross_kg DECIMAL(14, 2) NOT NULL,
    net_kg DECIMAL(14, 2) NOT NULL,
    rate_per_kg DECIMAL(12, 2) NOT NULL,
    total_amount DECIMAL(14, 2) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Received',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (gross_kg > 0 AND net_kg > 0 AND net_kg <= gross_kg),
    CHECK (rate_per_kg >= 0 AND total_amount >= 0),
    CHECK (status IN ('Received', 'Processing', 'Completed')),
    FOREIGN KEY (farmer_id) REFERENCES farmer(id)
);

CREATE TABLE quality_test (
    id INT AUTO_INCREMENT PRIMARY KEY,
    paddy_purchase_id INT NOT NULL,
    test_date DATE NOT NULL,
    moisture_pct DECIMAL(5, 2) NOT NULL,
    foreign_matter_pct DECIMAL(5, 2) NOT NULL DEFAULT 0,
    grade VARCHAR(30) NOT NULL,
    remarks VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (moisture_pct BETWEEN 0 AND 100),
    CHECK (foreign_matter_pct BETWEEN 0 AND 100),
    FOREIGN KEY (paddy_purchase_id) REFERENCES paddy_purchase(id) ON DELETE CASCADE
);

CREATE TABLE milling_batch (
    id INT AUTO_INCREMENT PRIMARY KEY,
    batch_no VARCHAR(40) NOT NULL UNIQUE,
    godown_id INT NOT NULL,
    machine_id INT NOT NULL,
    batch_date DATE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Planned',
    notes VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (status IN ('Planned', 'Running', 'Completed', 'Cancelled')),
    FOREIGN KEY (godown_id) REFERENCES godown(id),
    FOREIGN KEY (machine_id) REFERENCES machine(id)
);

CREATE TABLE sale_invoice (
    id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_no VARCHAR(40) NOT NULL UNIQUE,
    customer_id INT NOT NULL,
    invoice_date DATE NOT NULL,
    total_amount DECIMAL(14, 2) NOT NULL,
    paid_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'Unpaid',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (total_amount >= 0 AND paid_amount >= 0 AND paid_amount <= total_amount),
    CHECK (status IN ('Unpaid', 'Partial', 'Paid')),
    FOREIGN KEY (customer_id) REFERENCES customer(id)
);

CREATE TABLE payment (
    id INT AUTO_INCREMENT PRIMARY KEY,
    receipt_no VARCHAR(40) NOT NULL UNIQUE,
    sale_invoice_id INT,
    farmer_id INT,
    payment_type VARCHAR(10) NOT NULL,
    amount DECIMAL(14, 2) NOT NULL,
    payment_method VARCHAR(40) NOT NULL DEFAULT 'Cash',
    paid_at DATETIME NOT NULL,
    notes VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (payment_type IN ('IN', 'OUT')),
    CHECK (amount > 0),
    CHECK (
        (payment_type = 'IN' AND sale_invoice_id IS NOT NULL AND farmer_id IS NULL)
        OR (payment_type = 'OUT' AND sale_invoice_id IS NULL AND farmer_id IS NOT NULL)
    ),
    FOREIGN KEY (sale_invoice_id) REFERENCES sale_invoice(id),
    FOREIGN KEY (farmer_id) REFERENCES farmer(id)
);

CREATE TABLE maintenance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    machine_id INT NOT NULL,
    supplier_id INT,
    maintenance_date DATE NOT NULL,
    description VARCHAR(255) NOT NULL,
    cost DECIMAL(12, 2) NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'Scheduled',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (cost >= 0),
    CHECK (status IN ('Scheduled', 'In Progress', 'Completed')),
    FOREIGN KEY (machine_id) REFERENCES machine(id),
    FOREIGN KEY (supplier_id) REFERENCES supplier(id) ON DELETE SET NULL
);

CREATE TABLE inventory (
    id INT AUTO_INCREMENT PRIMARY KEY,
    godown_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity_kg DECIMAL(14, 2) NOT NULL DEFAULT 0,
    reorder_level_kg DECIMAL(14, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (godown_id, product_id),
    CHECK (quantity_kg >= 0 AND reorder_level_kg >= 0),
    FOREIGN KEY (godown_id) REFERENCES godown(id),
    FOREIGN KEY (product_id) REFERENCES product(id)
);

CREATE TABLE transport_trip (
    id INT AUTO_INCREMENT PRIMARY KEY,
    trip_no VARCHAR(40) NOT NULL UNIQUE,
    vehicle_id INT NOT NULL,
    driver_id INT NOT NULL,
    trip_date DATE NOT NULL,
    origin VARCHAR(150) NOT NULL,
    destination VARCHAR(150) NOT NULL,
    freight_cost DECIMAL(12, 2) NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'Scheduled',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (freight_cost >= 0),
    CHECK (status IN ('Scheduled', 'In Transit', 'Completed', 'Cancelled')),
    FOREIGN KEY (vehicle_id) REFERENCES vehicle(id),
    FOREIGN KEY (driver_id) REFERENCES employee(id)
);

CREATE TABLE expense (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category VARCHAR(100) NOT NULL,
    description VARCHAR(255) NOT NULL,
    expense_date DATE NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    payment_method VARCHAR(40) NOT NULL DEFAULT 'Cash',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (amount > 0)
);

CREATE TABLE purchase_detail (
    paddy_purchase_id INT NOT NULL,
    line_no INT NOT NULL,
    product_id INT NOT NULL,
    quantity_kg DECIMAL(14, 2) NOT NULL,
    rate_per_kg DECIMAL(12, 2) NOT NULL,
    line_total DECIMAL(14, 2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (paddy_purchase_id, line_no),
    CHECK (line_no > 0 AND quantity_kg > 0 AND rate_per_kg >= 0 AND line_total >= 0),
    FOREIGN KEY (paddy_purchase_id) REFERENCES paddy_purchase(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(id)
);

CREATE TABLE sale_detail (
    sale_invoice_id INT NOT NULL,
    line_no INT NOT NULL,
    product_id INT NOT NULL,
    quantity_kg DECIMAL(14, 2) NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    line_total DECIMAL(14, 2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (sale_invoice_id, line_no),
    CHECK (line_no > 0 AND quantity_kg > 0 AND unit_price >= 0 AND line_total >= 0),
    FOREIGN KEY (sale_invoice_id) REFERENCES sale_invoice(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(id)
);

CREATE TABLE milling_input (
    milling_batch_id INT NOT NULL,
    line_no INT NOT NULL,
    material_name VARCHAR(120) NOT NULL,
    quantity_kg DECIMAL(14, 2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (milling_batch_id, line_no),
    CHECK (line_no > 0 AND quantity_kg > 0),
    FOREIGN KEY (milling_batch_id) REFERENCES milling_batch(id) ON DELETE CASCADE
);

CREATE TABLE milling_output (
    milling_batch_id INT NOT NULL,
    line_no INT NOT NULL,
    product_id INT NOT NULL,
    quantity_kg DECIMAL(14, 2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (milling_batch_id, line_no),
    CHECK (line_no > 0 AND quantity_kg > 0),
    FOREIGN KEY (milling_batch_id) REFERENCES milling_batch(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(id)
);

CREATE TABLE employee_phone (
    employee_id INT NOT NULL,
    phone VARCHAR(30) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (employee_id, phone),
    FOREIGN KEY (employee_id) REFERENCES employee(id) ON DELETE CASCADE
);

CREATE TABLE admin (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);