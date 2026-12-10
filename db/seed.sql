USE rice_mill;

INSERT INTO admin (username, password_hash) VALUES
('admin', '$2a$10$7JB720yubVSZvUI0rEqK/.VqGOZTH.ulu33dHOiBE8ByOhJIrdAu2');

INSERT INTO department (id, name, description) VALUES
(1, 'Production', 'Rice milling and processing'),
(2, 'Administration', 'Office and management'),
(3, 'Sales', 'Customer sales and dispatch');

INSERT INTO shift (id, name, start_time, end_time) VALUES
(1, 'Morning', '06:00:00', '14:00:00'),
(2, 'Evening', '14:00:00', '22:00:00'),
(3, 'Night', '22:00:00', '06:00:00');

INSERT INTO employee (id, employee_code, first_name, last_name, email, phone, hire_date, salary, department_id, shift_id, manager_id) VALUES
(1, 'EMP-001', 'Muhammad', 'Aslam', 'aslam@ricemill.local', '03001234567', '2022-01-10', 85000, 2, 1, NULL),
(2, 'EMP-002', 'Rashid', 'Ali', 'rashid@ricemill.local', '03001234568', '2023-03-15', 52000, 1, 1, 1),
(3, 'EMP-003', 'Sana', 'Khan', 'sana@ricemill.local', '03001234569', '2023-06-01', 48000, 3, 2, 1);

INSERT INTO employee_phone (employee_id, phone) VALUES
(1, '03001234567'),
(2, '03001234568'),
(3, '03001234569');

INSERT INTO farmer (id, name, phone, national_id, address) VALUES
(1, 'Abdul Rehman', '03111222333', '35202-1234567-1', 'Hafizabad'),
(2, 'Ghulam Mustafa', '03111222334', '35202-1234568-1', 'Gujranwala'),
(3, 'Naveed Ahmed', '03111222335', '35202-1234569-1', 'Sheikhupura');

INSERT INTO customer (id, name, phone, email, address) VALUES
(1, 'Al-Noor Traders', '03221234567', 'orders@alnoor.local', 'Lahore'),
(2, 'City Rice Depot', '03221234568', 'sales@cityrice.local', 'Gujranwala'),
(3, 'Green Market Foods', '03221234569', 'buying@greenmarket.local', 'Faisalabad');

INSERT INTO godown (id, name, location, capacity_kg) VALUES
(1, 'Main Godown', 'Mill Site - North Wing', 250000),
(2, 'Finished Goods Store', 'Mill Site - South Wing', 150000);

INSERT INTO machine (id, name, machine_type, serial_number, capacity_kg_per_hour, status) VALUES
(1, 'Milling Line 1', 'Rice Mill', 'RM-ML-001', 5000, 'Active'),
(2, 'Polisher 1', 'Rice Polisher', 'RM-PL-001', 3000, 'Active');

INSERT INTO vehicle (id, registration_number, make, model, capacity_kg) VALUES
(1, 'LEA-1234', 'Isuzu', 'NPR', 8000),
(2, 'LEB-5678', 'Hino', '300 Series', 12000);

INSERT INTO product (id, name, category, unit, sale_price) VALUES
(1, 'Basmati', 'Rice', 'kg', 180),
(2, 'IRRI-6', 'Rice', 'kg', 125),
(3, 'Bran', 'By-product', 'kg', 45),
(4, 'Husk', 'By-product', 'kg', 18),
(5, 'Broken Rice', 'Rice', 'kg', 85);

INSERT INTO supplier (id, name, phone, email, address) VALUES
(1, 'Mill Parts Supply', '03331234567', 'parts@millsupply.local', 'Lahore'),
(2, 'Agri Tools & Motors', '03331234568', 'service@agritools.local', 'Gujranwala');

INSERT INTO paddy_purchase (id, purchase_no, farmer_id, purchase_date, gross_kg, net_kg, rate_per_kg, total_amount, status) VALUES
(1, 'PUR-2026-001', 1, '2026-12-01', 12000, 11760, 75, 882000, 'Completed'),
(2, 'PUR-2026-002', 2, '2026-12-03', 9500, 9310, 73, 679630, 'Processing'),
(3, 'PUR-2026-003', 3, '2026-12-05', 8000, 7840, 74, 580160, 'Received');

INSERT INTO purchase_detail (paddy_purchase_id, line_no, product_id, quantity_kg, rate_per_kg, line_total) VALUES
(1, 1, 1, 11760, 75, 882000),
(2, 1, 2, 9310, 73, 679630),
(3, 1, 2, 7840, 74, 580160);

INSERT INTO quality_test (id, paddy_purchase_id, test_date, moisture_pct, foreign_matter_pct, grade, remarks) VALUES
(1, 1, '2026-12-01', 12.5, 1.2, 'A', 'Good quality'),
(2, 2, '2026-12-03', 13.1, 1.8, 'B', 'Accepted for processing'),
(3, 3, '2026-12-05', 12.8, 1.4, 'A', 'Good quality');

INSERT INTO milling_batch (id, batch_no, godown_id, machine_id, batch_date, status, notes) VALUES
(1, 'BATCH-2026-001', 1, 1, '2026-12-02', 'Completed', 'Basmati production run'),
(2, 'BATCH-2026-002', 1, 2, '2026-12-06', 'Running', 'IRRI-6 production run');

INSERT INTO milling_input (milling_batch_id, line_no, material_name, quantity_kg) VALUES
(1, 1, 'Basmati Paddy', 10000),
(2, 1, 'IRRI-6 Paddy', 9000);

INSERT INTO milling_output (milling_batch_id, line_no, product_id, quantity_kg) VALUES
(1, 1, 1, 6200),
(1, 2, 3, 1400),
(1, 3, 4, 1800),
(1, 4, 5, 400),
(2, 1, 2, 5400),
(2, 2, 3, 1350),
(2, 3, 4, 1700),
(2, 4, 5, 350);

INSERT INTO sale_invoice (id, invoice_no, customer_id, invoice_date, total_amount, paid_amount, status) VALUES
(1, 'INV-2026-001', 1, '2026-12-04', 450000, 300000, 'Partial'),
(2, 'INV-2026-002', 2, '2026-12-07', 275000, 275000, 'Paid'),
(3, 'INV-2026-003', 3, '2026-12-09', 165000, 0, 'Unpaid');

INSERT INTO sale_detail (sale_invoice_id, line_no, product_id, quantity_kg, unit_price, line_total) VALUES
(1, 1, 1, 2500, 180, 450000),
(2, 1, 2, 2200, 125, 275000),
(3, 1, 5, 1200, 85, 102000),
(3, 2, 3, 1400, 45, 63000);

INSERT INTO payment (id, receipt_no, sale_invoice_id, farmer_id, payment_type, amount, payment_method, paid_at, notes) VALUES
(1, 'PAY-2026-001', 1, NULL, 'IN', 300000, 'Bank Transfer', '2026-12-04 11:30:00', 'Part payment for INV-2026-001'),
(2, 'PAY-2026-002', 2, NULL, 'IN', 275000, 'Cash', '2026-12-07 15:00:00', 'Full payment for INV-2026-002'),
(3, 'PAY-2026-003', NULL, 1, 'OUT', 500000, 'Bank Transfer', '2026-12-02 10:00:00', 'Advance against PUR-2026-001'),
(4, 'PAY-2026-004', NULL, 2, 'OUT', 250000, 'Cash', '2026-12-03 14:00:00', 'Part payment against PUR-2026-002');

INSERT INTO inventory (godown_id, product_id, quantity_kg, reorder_level_kg) VALUES
(2, 1, 6200, 1000),
(2, 2, 5400, 1000),
(2, 3, 2750, 500),
(2, 4, 3500, 500),
(2, 5, 750, 300);

INSERT INTO maintenance (id, machine_id, supplier_id, maintenance_date, description, cost, status) VALUES
(1, 2, 1, '2026-12-08', 'Polisher belt inspection', 18000, 'Completed');

INSERT INTO transport_trip (id, trip_no, vehicle_id, driver_id, trip_date, origin, destination, freight_cost, status) VALUES
(1, 'TRIP-2026-001', 1, 3, '2026-12-07', 'Finished Goods Store', 'Lahore', 12000, 'Completed');

INSERT INTO expense (id, category, description, expense_date, amount, payment_method) VALUES
(1, 'Utilities', 'Electricity bill', '2026-12-06', 68000, 'Bank Transfer'),
(2, 'Transport', 'Local delivery fuel', '2026-12-07', 9500, 'Cash');