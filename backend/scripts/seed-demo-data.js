// SmartPOS demo data seeder — run with:
// mongosh "mongodb://localhost:27017/smartpos" --file backend/scripts/seed-demo-data.js

const dbName = 'smartpos';
const db = db.getSiblingDB(dbName);

function upsertCategory(name, description) {
  let cat = db.categories.findOne({ name: name });
  if (!cat) {
    db.categories.insertOne({
      name: name,
      description: description || name + ' products section',
      _class: 'com.smartpos.backend.model.Category'
    });
    cat = db.categories.findOne({ name: name });
    print('  + category: ' + name);
  }
  return cat;
}

function upsertBranch(name, code, location, phone) {
  let branch = db.branches.findOne({ code: code });
  if (!branch) {
    db.branches.insertOne({
      name: name,
      code: code,
      location: location,
      phone: phone,
      status: 'ACTIVE',
      _class: 'com.smartpos.backend.model.Branch'
    });
    branch = db.branches.findOne({ code: code });
    print('  + branch: ' + name);
  }
  return branch;
}

function upsertSupplier(name, phone, email, address) {
  let supplier = db.suppliers.findOne({ name: name });
  if (!supplier) {
    db.suppliers.insertOne({
      name: name,
      phone: phone,
      email: email,
      address: address,
      _class: 'com.smartpos.backend.model.Supplier'
    });
    supplier = db.suppliers.findOne({ name: name });
    print('  + supplier: ' + name);
  }
  return supplier;
}

function upsertProduct(data) {
  // Support new fields: pricingType (UNIT/WEIGHT), unit (Piece/Kg/Gram), supplierId, status, imageUrl
  const pricingType = data.pricingType === 'WEIGHT' ? 'WEIGHT' : 'UNIT';
  const unit = pricingType === 'WEIGHT' ? (data.unit === 'Gram' ? 'Gram' : 'Kg') : 'Piece';

  let product = db.products.findOne({ barcode: data.barcode });
  if (!product) {
    db.products.insertOne({
      productCode: data.productCode,
      barcode: data.barcode,
      name: data.name,
      categoryId: data.categoryId,
      brand: data.brand || '',
      costPrice: Number(data.costPrice || 0),
      sellingPrice: Number(data.sellingPrice || 0),
      pricingType: pricingType,
      unit: unit,
      stockQuantity: Number(data.stockQuantity || 0),
      minimumStockLevel: data.minimumStockLevel || 5,
      supplierId: data.supplierId || null,
      status: data.status || 'ACTIVE',
      imageUrl: data.imageUrl || '',
      branchStocks: data.branchStocks || {},
      _class: 'com.smartpos.backend.model.Product'
    });
    product = db.products.findOne({ barcode: data.barcode });
    print('  + product: ' + data.name);
  } else {
    // If product exists, ensure new fields are present (non-destructive update)
    const update = {};
    if (!product.pricingType && data.pricingType) update.pricingType = pricingType;
    if (!product.unit && data.unit) update.unit = unit;
    if (product.costPrice === undefined && data.costPrice !== undefined) update.costPrice = Number(data.costPrice);
    if (product.sellingPrice === undefined && data.sellingPrice !== undefined) update.sellingPrice = Number(data.sellingPrice);
    if (product.stockQuantity === undefined && data.stockQuantity !== undefined) update.stockQuantity = Number(data.stockQuantity);
    if (!product.minimumStockLevel && data.minimumStockLevel) update.minimumStockLevel = data.minimumStockLevel;
    if (!product.supplierId && data.supplierId) update.supplierId = data.supplierId;
    if (!product.status && data.status) update.status = data.status;
    if (!product.imageUrl && data.imageUrl) update.imageUrl = data.imageUrl;
    if (Object.keys(update).length > 0) {
      db.products.updateOne({ _id: product._id }, { $set: update });
      product = db.products.findOne({ barcode: data.barcode });
      print('  ~ updated product meta: ' + data.name);
    }
  }
  return product;
}

function upsertCustomer(name, phone, email, address, loyaltyPoints, totalSpent) {
  let customer = db.customers.findOne({ phone: phone });
  if (!customer) {
    db.customers.insertOne({
      name: name,
      phone: phone,
      email: email,
      address: address,
      loyaltyPoints: loyaltyPoints || 0,
      totalSpent: totalSpent || 0,
      _class: 'com.smartpos.backend.model.Customer'
    });
    customer = db.customers.findOne({ phone: phone });
    print('  + customer: ' + name);
  }
  return customer;
}

print('=== Seeding SmartPOS demo data ===');

// --- Categories ---
print('\nCategories:');
const catBooks = upsertCategory('Books', 'Books, novels, and educational titles');
const catDairy = upsertCategory('Dairy', 'Milk, cheese, and dairy products');
const catBakery = upsertCategory('Bakery', 'Bread, cakes, and baked goods');
const catBeverages = upsertCategory('Beverages', 'Soft drinks, tea, and coffee');
const catSnacks = upsertCategory('Snacks', 'Chips, biscuits, and snacks');
const catGrocery = upsertCategory('Grocery', 'Rice, dhal, sugar, and staples');
const catHousehold = upsertCategory('Household', 'Cleaning and household items');
const catStationery = upsertCategory('Stationery', 'Pens, notebooks, and office supplies');

// --- Branches ---
print('\nBranches:');
const branchColombo = upsertBranch('Colombo Main Branch', 'CMB-01', 'Colombo 03', '+94 11 2345678');
const branchNegombo = upsertBranch('Negombo Supermarket', 'NGB-02', 'Negombo City', '+94 31 2233445');
const branchKandy = upsertBranch('Kandy City Branch', 'KDY-03', 'Kandy Commercial Hub', '+94 81 2221100');

const branchNames = [branchColombo.name, branchNegombo.name, branchKandy.name];

// --- Suppliers ---
print('\nSuppliers:');
const supNestle = upsertSupplier('Nestlé Lanka PLC', '+94 11 2699999', 'sales@nestle.lk', 'Colombo 02, Sri Lanka');
const supUnilever = upsertSupplier('Unilever Sri Lanka', '+94 11 2300000', 'orders@unilever.com', 'Colombo 14, Sri Lanka');
const supBookWorld = upsertSupplier('Book World Distributors', '+94 11 2788888', 'orders@bookworld.lk', 'Colombo 07, Sri Lanka');
const supMDGunasinha = upsertSupplier('M.D. Gunasena & Co.', '+94 11 2434567', 'sales@mdgunasena.lk', 'Colombo 10, Sri Lanka');
const supCargills = upsertSupplier('Cargills Ceylon PLC', '+94 11 2300123', 'procurement@cargills.lk', 'Colombo 03, Sri Lanka');

// --- Products (inventory) ---
print('\nProducts:');
const products = [
  // Books
  { productCode: 'BK-001', barcode: '9789552100011', name: 'Madol Doova - Martin Wickramasinghe', categoryId: catBooks._id.str, brand: 'MD Gunasena', costPrice: 450, sellingPrice: 650, stockQuantity: 40, branchStocks: { [branchNames[0]]: 15, [branchNames[1]]: 10, [branchNames[2]]: 15 } },
  { productCode: 'BK-002', barcode: '9789552100028', name: 'Gamperaliya - Martin Wickramasinghe', categoryId: catBooks._id.str, brand: 'MD Gunasena', costPrice: 500, sellingPrice: 750, stockQuantity: 30, branchStocks: { [branchNames[0]]: 10, [branchNames[1]]: 10, [branchNames[2]]: 10 } },
  { productCode: 'BK-003', barcode: '9789552100035', name: 'African Child - Camara Laye', categoryId: catBooks._id.str, brand: 'Book World', costPrice: 380, sellingPrice: 550, stockQuantity: 25, branchStocks: { [branchNames[0]]: 10, [branchNames[1]]: 8, [branchNames[2]]: 7 } },
  { productCode: 'BK-004', barcode: '9789552100042', name: 'O/L Mathematics Past Papers 2025', categoryId: catBooks._id.str, brand: 'Educational Pub', costPrice: 600, sellingPrice: 850, stockQuantity: 50, branchStocks: { [branchNames[0]]: 20, [branchNames[1]]: 15, [branchNames[2]]: 15 } },
  { productCode: 'BK-005', barcode: '9789552100059', name: 'A/L Combined Mathematics Textbook', categoryId: catBooks._id.str, brand: 'Educational Pub', costPrice: 1200, sellingPrice: 1650, stockQuantity: 20, branchStocks: { [branchNames[0]]: 8, [branchNames[1]]: 6, [branchNames[2]]: 6 } },
  // Dairy
  { productCode: 'MILK-001', barcode: '4791001001', name: 'Fresh Milk 1L', categoryId: catDairy._id.str, brand: 'Local', costPrice: 210, sellingPrice: 240, stockQuantity: 75, branchStocks: { [branchNames[0]]: 20, [branchNames[1]]: 40, [branchNames[2]]: 15 } },
  { productCode: 'MILK-002', barcode: '4791001010', name: 'Yoghurt 80g Strawberry', categoryId: catDairy._id.str, brand: 'Nestlé', costPrice: 55, sellingPrice: 70, stockQuantity: 100, branchStocks: { [branchNames[0]]: 35, [branchNames[1]]: 40, [branchNames[2]]: 25 } },
  // Bakery
  { productCode: 'BRD-001', barcode: '4791001002', name: 'White Bread 400g', categoryId: catBakery._id.str, brand: 'Local Bakery', costPrice: 130, sellingPrice: 160, stockQuantity: 50, branchStocks: { [branchNames[0]]: 15, [branchNames[1]]: 25, [branchNames[2]]: 10 } },
  { productCode: 'BRD-002', barcode: '4791001011', name: 'Butter Cake 500g', categoryId: catBakery._id.str, brand: 'Local Bakery', costPrice: 450, sellingPrice: 580, stockQuantity: 20, branchStocks: { [branchNames[0]]: 8, [branchNames[1]]: 7, [branchNames[2]]: 5 } },
  // Beverages
  { productCode: 'BEV-001', barcode: '4791001003', name: 'Ceylon Black Tea 200g', categoryId: catBeverages._id.str, brand: 'Dilmah', costPrice: 380, sellingPrice: 450, stockQuantity: 60, branchStocks: { [branchNames[0]]: 30, [branchNames[1]]: 20, [branchNames[2]]: 10 } },
  { productCode: 'BEV-002', barcode: '5449000000996', name: 'Coca Cola 1.5L', categoryId: catBeverages._id.str, brand: 'Coca-Cola', costPrice: 320, sellingPrice: 380, stockQuantity: 45, branchStocks: { [branchNames[0]]: 20, [branchNames[1]]: 15, [branchNames[2]]: 10 } },
  // Snacks
  { productCode: 'SNK-001', barcode: '4791001008', name: 'Munchi Cream Cracker 190g', categoryId: catSnacks._id.str, brand: 'Munchee', costPrice: 170, sellingPrice: 210, stockQuantity: 75, branchStocks: { [branchNames[0]]: 30, [branchNames[1]]: 25, [branchNames[2]]: 20 } },
  { productCode: 'SNK-002', barcode: '4791001012', name: 'Lemon Puff 200g', categoryId: catSnacks._id.str, brand: 'Munchee', costPrice: 160, sellingPrice: 195, stockQuantity: 60, branchStocks: { [branchNames[0]]: 25, [branchNames[1]]: 20, [branchNames[2]]: 15 } },
  // Grocery
  { productCode: 'GRC-001', barcode: '4791001005', name: 'Basmati Rice 5kg', categoryId: catGrocery._id.str, brand: 'Local', costPrice: 1550, sellingPrice: 1850, stockQuantity: 30, branchStocks: { [branchNames[0]]: 10, [branchNames[1]]: 12, [branchNames[2]]: 8 } },
  { productCode: 'GRC-002', barcode: '4791001006', name: 'Red Dhal 1kg', categoryId: catGrocery._id.str, brand: 'Local', costPrice: 270, sellingPrice: 320, stockQuantity: 50, branchStocks: { [branchNames[0]]: 20, [branchNames[1]]: 20, [branchNames[2]]: 10 } },
  { productCode: 'GRC-003', barcode: '4791001007', name: 'White Sugar 1kg', categoryId: catGrocery._id.str, brand: 'Local', costPrice: 240, sellingPrice: 280, stockQuantity: 35, branchStocks: { [branchNames[0]]: 15, [branchNames[1]]: 12, [branchNames[2]]: 8 } },
  // Household
  { productCode: 'HHD-001', barcode: '4791001020', name: 'Sunlight Soap 100g', categoryId: catHousehold._id.str, brand: 'Unilever', costPrice: 45, sellingPrice: 55, stockQuantity: 120, branchStocks: { [branchNames[0]]: 40, [branchNames[1]]: 45, [branchNames[2]]: 35 } },
  { productCode: 'HHD-002', barcode: '4791001021', name: 'Floor Cleaner 750ml', categoryId: catHousehold._id.str, brand: 'Local', costPrice: 280, sellingPrice: 350, stockQuantity: 40, branchStocks: { [branchNames[0]]: 15, [branchNames[1]]: 15, [branchNames[2]]: 10 } },
  // Stationery
  { productCode: 'STN-001', barcode: '4791001030', name: 'A4 Exercise Book 80 Pages', categoryId: catStationery._id.str, brand: 'Atlas', costPrice: 85, sellingPrice: 120, stockQuantity: 200, branchStocks: { [branchNames[0]]: 80, [branchNames[1]]: 70, [branchNames[2]]: 50 } },
  { productCode: 'STN-002', barcode: '4791001031', name: 'Blue Ballpoint Pen (Pack of 10)', categoryId: catStationery._id.str, brand: 'Pilot', costPrice: 250, sellingPrice: 320, stockQuantity: 80, branchStocks: { [branchNames[0]]: 30, [branchNames[1]]: 30, [branchNames[2]]: 20 } },
  // Fresh produce (weight-based)
  { productCode: 'FRP-001', barcode: 'WP-BAN-001', name: 'Banana (Loose)', categoryId: catGrocery._id.str, brand: 'Local', costPrice: 60, sellingPrice: 220, pricingType: 'WEIGHT', unit: 'Kg', stockQuantity: 82.5, minimumStockLevel: 10, branchStocks: { [branchNames[0]]: 30.5, [branchNames[1]]: 32.0, [branchNames[2]]: 20.0 } },
  { productCode: 'FRP-002', barcode: 'WP-POT-001', name: 'Potatoes (Loose)', categoryId: catGrocery._id.str, brand: 'Local', costPrice: 45, sellingPrice: 120, pricingType: 'WEIGHT', unit: 'Kg', stockQuantity: 150.75, minimumStockLevel: 20, branchStocks: { [branchNames[0]]: 50.25, [branchNames[1]]: 60.0, [branchNames[2]]: 40.5 } },
  { productCode: 'FRP-003', barcode: 'WP-TOM-001', name: 'Tomato (Loose)', categoryId: catGrocery._id.str, brand: 'Local', costPrice: 55, sellingPrice: 180, pricingType: 'WEIGHT', unit: 'Kg', stockQuantity: 60.4, minimumStockLevel: 8, branchStocks: { [branchNames[0]]: 20.0, [branchNames[1]]: 25.4, [branchNames[2]]: 15.0 } }
];

const savedProducts = products.map(p => upsertProduct(p));

// --- Customers ---
print('\nCustomers:');
const cust1 = upsertCustomer('Kamal Perera', '+94771234567', 'kamal@email.com', '123 Galle Road, Colombo', 150, 12500);
const cust2 = upsertCustomer('Nimal Silva', '+94719876543', 'nimal@email.com', '45 Kandy Road, Peradeniya', 80, 6800);
const cust3 = upsertCustomer('Sanduni Fernando', '+94776655443', 'sanduni@email.com', '78 Negombo Road, Wattala', 220, 18900);
const cust4 = upsertCustomer('Ravi Jayawardena', '+94771122334', 'ravi@email.com', '12 Temple Road, Kandy', 45, 4200);

// --- Cashier for sales ---
const cashier = db.users.findOne({ email: 'cashier@smartpos.com' });
const cashierId = cashier ? cashier._id.str : '';
const cashierName = cashier ? cashier.name : 'John Cashier';

// --- Sales ---
print('\nSales:');
const milk = savedProducts.find(p => p.barcode === '4791001001');
const bread = savedProducts.find(p => p.barcode === '4791001002');
const book1 = savedProducts.find(p => p.barcode === '9789552100011');
const notebook = savedProducts.find(p => p.barcode === '4791001030');

if (db.sales.countDocuments({ invoiceNumber: 'INV-DEMO-001' }) === 0 && milk && bread) {
  db.sales.insertOne({
    invoiceNumber: 'INV-DEMO-001',
    dateTime: new Date('2026-07-28T10:30:00Z'),
    cashierId: cashierId,
    cashierName: cashierName,
    branchName: branchColombo.name,
    totalAmount: 560,
    paidAmount: 600,
    change: 40,
    items: [
      { productId: milk._id.str, productName: milk.name, quantity: 1, unitPrice: 240, totalPrice: 240 },
      { productId: bread._id.str, productName: bread.name, quantity: 2, unitPrice: 160, totalPrice: 320 }
    ],
    _class: 'com.smartpos.backend.model.Sale'
  });
  print('  + sale: INV-DEMO-001');
}

if (db.sales.countDocuments({ invoiceNumber: 'INV-DEMO-002' }) === 0 && book1 && notebook) {
  db.sales.insertOne({
    invoiceNumber: 'INV-DEMO-002',
    dateTime: new Date('2026-07-28T14:15:00Z'),
    cashierId: cashierId,
    cashierName: cashierName,
    branchName: branchKandy.name,
    totalAmount: 890,
    paidAmount: 1000,
    change: 110,
    items: [
      { productId: book1._id.str, productName: book1.name, quantity: 1, unitPrice: 650, totalPrice: 650 },
      { productId: notebook._id.str, productName: notebook.name, quantity: 2, unitPrice: 120, totalPrice: 240 }
    ],
    _class: 'com.smartpos.backend.model.Sale'
  });
  print('  + sale: INV-DEMO-002');
}

// --- Purchase Orders ---
print('\nPurchase Orders:');
if (db.purchase_orders.countDocuments({ poNumber: 'PO-DEMO-001' }) === 0 && milk) {
  db.purchase_orders.insertOne({
    poNumber: 'PO-DEMO-001',
    supplierId: supNestle._id.str,
    supplierName: supNestle.name,
    productId: milk._id.str,
    productName: milk.name,
    quantity: 50,
    unitCost: 210,
    totalCost: 10500,
    status: 'PENDING',
    createdAt: new Date('2026-07-27T09:00:00Z'),
    _class: 'com.smartpos.backend.model.PurchaseOrder'
  });
  print('  + PO: PO-DEMO-001');
}

if (db.purchase_orders.countDocuments({ poNumber: 'PO-DEMO-002' }) === 0 && book1) {
  db.purchase_orders.insertOne({
    poNumber: 'PO-DEMO-002',
    supplierId: supMDGunasinha._id.str,
    supplierName: supMDGunasinha.name,
    productId: book1._id.str,
    productName: book1.name,
    quantity: 30,
    unitCost: 450,
    totalCost: 13500,
    status: 'RECEIVED',
    createdAt: new Date('2026-07-25T11:00:00Z'),
    _class: 'com.smartpos.backend.model.PurchaseOrder'
  });
  print('  + PO: PO-DEMO-002');
}

// --- Stock Transfers ---
print('\nStock Transfers:');
if (db.stock_transfers.countDocuments({ productId: book1._id.str, fromBranch: branchColombo.name, toBranch: branchKandy.name }) === 0 && book1) {
  db.stock_transfers.insertOne({
    productId: book1._id.str,
    productName: book1.name,
    fromBranch: branchColombo.name,
    toBranch: branchKandy.name,
    quantity: 5,
    transferDate: new Date('2026-07-26T08:00:00Z'),
    status: 'COMPLETED',
    _class: 'com.smartpos.backend.model.StockTransfer'
  });
  print('  + transfer: ' + book1.name);
}

// --- Expenses ---
print('\nExpenses:');
const expenses = [
  { category: 'Rent', description: 'Monthly store rent - Colombo', amount: 85000, date: new Date('2026-07-01') },
  { category: 'Electricity', description: 'CEB bill - July 2026', amount: 12500, date: new Date('2026-07-05') },
  { category: 'Salary', description: 'Staff salaries - July 2026', amount: 180000, date: new Date('2026-07-10') },
  { category: 'Maintenance', description: 'AC repair - Negombo branch', amount: 8500, date: new Date('2026-07-15') },
  { category: 'Supplier', description: 'Book World advance payment', amount: 25000, date: new Date('2026-07-20') }
];

expenses.forEach(exp => {
  if (db.expenses.countDocuments({ description: exp.description }) === 0) {
    db.expenses.insertOne(Object.assign({}, exp, { _class: 'com.smartpos.backend.model.Expense' }));
    print('  + expense: ' + exp.description);
  }
});

// --- Online Orders ---
print('\nOnline Orders:');
if (db.online_orders.countDocuments({ orderNumber: 'ORD-DEMO-001' }) === 0 && bread && book1) {
  db.online_orders.insertOne({
    orderNumber: 'ORD-DEMO-001',
    customerName: cust2.name,
    customerPhone: cust2.phone,
    address: cust2.address,
    totalAmount: 810,
    status: 'PENDING',
    orderDate: new Date('2026-07-29T08:00:00Z'),
    items: [
      { productId: bread._id.str, productName: bread.name, quantity: 1, unitPrice: 160, totalPrice: 160 },
      { productId: book1._id.str, productName: book1.name, quantity: 1, unitPrice: 650, totalPrice: 650 }
    ],
    _class: 'com.smartpos.backend.model.OnlineOrder'
  });
  print('  + online order: ORD-DEMO-001');
}

if (db.online_orders.countDocuments({ orderNumber: 'ORD-DEMO-002' }) === 0 && notebook) {
  db.online_orders.insertOne({
    orderNumber: 'ORD-DEMO-002',
    customerName: cust3.name,
    customerPhone: cust3.phone,
    address: cust3.address,
    totalAmount: 600,
    status: 'DELIVERED',
    orderDate: new Date('2026-07-27T16:00:00Z'),
    items: [
      { productId: notebook._id.str, productName: notebook.name, quantity: 5, unitPrice: 120, totalPrice: 600 }
    ],
    _class: 'com.smartpos.backend.model.OnlineOrder'
  });
  print('  + online order: ORD-DEMO-002');
}

// --- Refunds ---
print('\nRefunds:');
if (db.refunds.countDocuments({ invoiceNumber: 'INV-DEMO-001' }) === 0 && milk) {
  db.refunds.insertOne({
    invoiceNumber: 'INV-DEMO-001',
    productId: milk._id.str,
    productName: milk.name,
    quantity: 1,
    refundAmount: 240,
    reason: 'Product expired',
    createdAt: new Date('2026-07-28T11:00:00Z'),
    _class: 'com.smartpos.backend.model.Refund'
  });
  print('  + refund for INV-DEMO-001');
}

print('\n=== Seeding complete ===');
print('\nCollection counts:');
db.getCollectionNames().forEach(c => print('  ' + c + ': ' + db.getCollection(c).countDocuments()));
