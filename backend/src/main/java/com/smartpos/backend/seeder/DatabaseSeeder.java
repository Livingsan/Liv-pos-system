package com.smartpos.backend.seeder;

import com.smartpos.backend.model.*;
import com.smartpos.backend.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    @Value("${smartpos.seed-demo-data:false}")
    private boolean seedDemoData;

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final BranchRepository branchRepository;
    private final CustomerRepository customerRepository;
    private final SaleRepository saleRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final StockTransferRepository stockTransferRepository;
    private final ExpenseRepository expenseRepository;
    private final OnlineOrderRepository onlineOrderRepository;
    private final RefundRepository refundRepository;
    private final PasswordEncoder passwordEncoder;

    public DatabaseSeeder(UserRepository userRepository,
                          ProductRepository productRepository,
                          CategoryRepository categoryRepository,
                          SupplierRepository supplierRepository,
                          BranchRepository branchRepository,
                          CustomerRepository customerRepository,
                          SaleRepository saleRepository,
                          PurchaseOrderRepository purchaseOrderRepository,
                          StockTransferRepository stockTransferRepository,
                          ExpenseRepository expenseRepository,
                          OnlineOrderRepository onlineOrderRepository,
                          RefundRepository refundRepository,
                          PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.supplierRepository = supplierRepository;
        this.branchRepository = branchRepository;
        this.customerRepository = customerRepository;
        this.saleRepository = saleRepository;
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.stockTransferRepository = stockTransferRepository;
        this.expenseRepository = expenseRepository;
        this.onlineOrderRepository = onlineOrderRepository;
        this.refundRepository = refundRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (!seedDemoData) {
            System.out.println("🔒 Demo data seeding is disabled (smartpos.seed-demo-data=false). Ready for production.");
            return;
        }

        System.out.println("🌱 Demo data seeding is enabled (smartpos.seed-demo-data=true). Seeding development data...");
        seedUsers();
        Map<String, Category> categories = seedCategories();
        Map<String, Branch> branches = seedBranches();
        Map<String, Supplier> suppliers = seedSuppliers();
        List<Product> products = seedProducts(categories, branches);
        seedCustomers();
        seedSales(products, branches);
        seedPurchaseOrders(products, suppliers);
        seedStockTransfers(products, branches);
        seedExpenses();
        seedOnlineOrders(products);
        seedRefunds(products);
        System.out.println("✅ MongoDB Initial Data Seeding Completed Successfully! Database: smartpos");
    }

    private void seedUsers() {
        saveUser("System Admin", "admin@smartpos.com", "admin123", Role.ROLE_ADMIN);
        saveUser("Store Manager", "manager@smartpos.com", "manager123", Role.ROLE_MANAGER);
        saveUser("John Cashier", "cashier@smartpos.com", "cashier123", Role.ROLE_CASHIER);
    }

    private void saveUser(String name, String email, String password, Role role) {
        if (userRepository.findByEmail(email).isPresent()) {
            return;
        }
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        Set<Role> roles = new HashSet<>();
        roles.add(role);
        user.setRoles(roles);
        userRepository.save(user);
    }

    private Map<String, Category> seedCategories() {
        Map<String, Category> map = new LinkedHashMap<>();
        String[][] data = {
            {"Books", "Books, novels, and educational titles"},
            {"Dairy", "Milk, cheese, and dairy products"},
            {"Bakery", "Bread, cakes, and baked goods"},
            {"Beverages", "Soft drinks, tea, and coffee"},
            {"Snacks", "Chips, biscuits, and snacks"},
            {"Grocery", "Rice, dhal, sugar, and staples"},
            {"Household", "Cleaning and household items"},
            {"Stationery", "Pens, notebooks, and office supplies"}
        };
        for (String[] row : data) {
            Category cat = categoryRepository.findAll().stream()
                .filter(c -> row[0].equalsIgnoreCase(c.getName()))
                .findFirst()
                .orElseGet(Category::new);
            cat.setName(row[0]);
            cat.setDescription(row[1]);
            map.put(row[0], categoryRepository.save(cat));
        }
        return map;
    }

    private Map<String, Branch> seedBranches() {
        Map<String, Branch> map = new LinkedHashMap<>();
        Object[][] data = {
            {"Colombo Main Branch", "CMB-01", "Colombo 03", "+94 11 2345678"},
            {"Negombo Supermarket", "NGB-02", "Negombo City", "+94 31 2233445"},
            {"Kandy City Branch", "KDY-03", "Kandy Commercial Hub", "+94 81 2221100"}
        };
        for (Object[] row : data) {
            String code = (String) row[1];
            Branch branch = branchRepository.findAll().stream()
                .filter(b -> code.equals(b.getCode()))
                .findFirst()
                .orElseGet(Branch::new);
            branch.setName((String) row[0]);
            branch.setCode(code);
            branch.setLocation((String) row[2]);
            branch.setPhone((String) row[3]);
            branch.setStatus("ACTIVE");
            map.put((String) row[0], branchRepository.save(branch));
        }
        return map;
    }

    private Map<String, Supplier> seedSuppliers() {
        Map<String, Supplier> map = new LinkedHashMap<>();
        Object[][] data = {
            {"Nestlé Lanka PLC", "+94 11 2699999", "sales@nestle.lk", "Colombo 02, Sri Lanka"},
            {"Unilever Sri Lanka", "+94 11 2300000", "orders@unilever.com", "Colombo 14, Sri Lanka"},
            {"Book World Distributors", "+94 11 2788888", "orders@bookworld.lk", "Colombo 07, Sri Lanka"},
            {"M.D. Gunasena & Co.", "+94 11 2434567", "sales@mdgunasena.lk", "Colombo 10, Sri Lanka"},
            {"Cargills Ceylon PLC", "+94 11 2300123", "procurement@cargills.lk", "Colombo 03, Sri Lanka"}
        };
        for (Object[] row : data) {
            String name = (String) row[0];
            Supplier supplier = supplierRepository.findAll().stream()
                .filter(s -> name.equalsIgnoreCase(s.getName()))
                .findFirst()
                .orElseGet(Supplier::new);
            supplier.setName(name);
            supplier.setPhone((String) row[1]);
            supplier.setEmail((String) row[2]);
            supplier.setAddress((String) row[3]);
            map.put(name, supplierRepository.save(supplier));
        }
        return map;
    }

    private List<Product> seedProducts(Map<String, Category> categories, Map<String, Branch> branches) {
        String colombo = "Colombo Main Branch";
        String negombo = "Negombo Supermarket";
        String kandy = "Kandy City Branch";

        Object[][] items = {
            {"BK-001", "9789552100011", "Madol Doova - Martin Wickramasinghe", "Books", "MD Gunasena", 450.0, 650.0, 40, 15, 10, 15},
            {"BK-002", "9789552100028", "Gamperaliya - Martin Wickramasinghe", "Books", "MD Gunasena", 500.0, 750.0, 30, 10, 10, 10},
            {"BK-003", "9789552100035", "African Child - Camara Laye", "Books", "Book World", 380.0, 550.0, 25, 10, 8, 7},
            {"BK-004", "9789552100042", "O/L Mathematics Past Papers 2025", "Books", "Educational Pub", 600.0, 850.0, 50, 20, 15, 15},
            {"BK-005", "9789552100059", "A/L Combined Mathematics Textbook", "Books", "Educational Pub", 1200.0, 1650.0, 20, 8, 6, 6},
            {"MILK-001", "4791001001", "Fresh Milk 1L", "Dairy", "Local", 210.0, 240.0, 75, 20, 40, 15},
            {"MILK-002", "4791001010", "Yoghurt 80g Strawberry", "Dairy", "Nestlé", 55.0, 70.0, 100, 35, 40, 25},
            {"BRD-001", "4791001002", "White Bread 400g", "Bakery", "Local Bakery", 130.0, 160.0, 50, 15, 25, 10},
            {"BRD-002", "4791001011", "Butter Cake 500g", "Bakery", "Local Bakery", 450.0, 580.0, 20, 8, 7, 5},
            {"BEV-001", "4791001003", "Ceylon Black Tea 200g", "Beverages", "Dilmah", 380.0, 450.0, 60, 30, 20, 10},
            {"BEV-002", "5449000000996", "Coca Cola 1.5L", "Beverages", "Coca-Cola", 320.0, 380.0, 45, 20, 15, 10},
            {"SNK-001", "4791001008", "Munchi Cream Cracker 190g", "Snacks", "Munchee", 170.0, 210.0, 75, 30, 25, 20},
            {"SNK-002", "4791001012", "Lemon Puff 200g", "Snacks", "Munchee", 160.0, 195.0, 60, 25, 20, 15},
            {"GRC-001", "4791001005", "Basmati Rice 5kg", "Grocery", "Local", 1550.0, 1850.0, 30, 10, 12, 8},
            {"GRC-002", "4791001006", "Red Dhal 1kg", "Grocery", "Local", 270.0, 320.0, 50, 20, 20, 10},
            {"GRC-003", "4791001007", "White Sugar 1kg", "Grocery", "Local", 240.0, 280.0, 35, 15, 12, 8},
            {"HHD-001", "4791001020", "Sunlight Soap 100g", "Household", "Unilever", 45.0, 55.0, 120, 40, 45, 35},
            {"HHD-002", "4791001021", "Floor Cleaner 750ml", "Household", "Local", 280.0, 350.0, 40, 15, 15, 10},
            {"STN-001", "4791001030", "A4 Exercise Book 80 Pages", "Stationery", "Atlas", 85.0, 120.0, 200, 80, 70, 50},
            {"STN-002", "4791001031", "Blue Ballpoint Pen (Pack of 10)", "Stationery", "Pilot", 250.0, 320.0, 80, 30, 30, 20}
        };

        List<Product> saved = new ArrayList<>();
        for (Object[] row : items) {
            String barcode = (String) row[1];
            Product product = productRepository.findAll().stream()
                .filter(p -> barcode.equals(p.getBarcode()))
                .findFirst()
                .orElseGet(Product::new);

            Category category = categories.get((String) row[3]);
            product.setProductCode((String) row[0]);
            product.setBarcode(barcode);
            product.setName((String) row[2]);
            product.setCategoryId(category != null ? category.getId() : (String) row[3]);
            product.setBrand((String) row[4]);
            product.setSupplierName((String) row[4]);
            product.setPricingType("UNIT");
            product.setUnit("Piece");
            product.setStatus("ACTIVE");
            product.setCostPrice((Double) row[5]);
            product.setSellingPrice((Double) row[6]);
            product.setStockQuantity(((Number) row[7]).doubleValue());
            product.setMinimumStockLevel(5);

            Map<String, Double> branchStocks = new HashMap<>();
            branchStocks.put(colombo, ((Number) row[8]).doubleValue());
            branchStocks.put(negombo, ((Number) row[9]).doubleValue());
            branchStocks.put(kandy, ((Number) row[10]).doubleValue());
            product.setBranchStocks(branchStocks);

            saved.add(productRepository.save(product));
        }
        return saved;
    }

    private void seedCustomers() {
        if (customerRepository.count() > 0) return;

        Object[][] data = {
            {"Kamal Perera", "+94771234567", "kamal@email.com", "123 Galle Road, Colombo", 150, 12500.0},
            {"Nimal Silva", "+94719876543", "nimal@email.com", "45 Kandy Road, Peradeniya", 80, 6800.0},
            {"Sanduni Fernando", "+94776655443", "sanduni@email.com", "78 Negombo Road, Wattala", 220, 18900.0},
            {"Ravi Jayawardena", "+94771122334", "ravi@email.com", "12 Temple Road, Kandy", 45, 4200.0}
        };
        for (Object[] row : data) {
            Customer c = new Customer();
            c.setName((String) row[0]);
            c.setPhone((String) row[1]);
            c.setEmail((String) row[2]);
            c.setAddress((String) row[3]);
            c.setLoyaltyPoints((Integer) row[4]);
            c.setTotalSpent((Double) row[5]);
            customerRepository.save(c);
        }
    }

    private void seedSales(List<Product> products, Map<String, Branch> branches) {
        if (saleRepository.count() > 0) return;

        User cashier = userRepository.findByEmail("cashier@smartpos.com").orElse(null);
        Product milk = findProduct(products, "4791001001");
        Product bread = findProduct(products, "4791001002");
        Product book = findProduct(products, "9789552100011");
        Product notebook = findProduct(products, "4791001030");

        if (milk != null && bread != null) {
            Sale sale = new Sale();
            sale.setInvoiceNumber("INV-DEMO-001");
            sale.setDateTime(LocalDateTime.of(2026, 7, 28, 10, 30));
            if (cashier != null) {
                sale.setCashierId(cashier.getId());
                sale.setCashierName(cashier.getName());
            }
            sale.setBranchName("Colombo Main Branch");
            sale.setTotalAmount(560);
            sale.setPaidAmount(600);
            sale.setChange(40);
            sale.setItems(Arrays.asList(
                saleItem(milk, 1),
                saleItem(bread, 2)
            ));
            saleRepository.save(sale);
        }

        if (book != null && notebook != null) {
            Sale sale = new Sale();
            sale.setInvoiceNumber("INV-DEMO-002");
            sale.setDateTime(LocalDateTime.of(2026, 7, 28, 14, 15));
            if (cashier != null) {
                sale.setCashierId(cashier.getId());
                sale.setCashierName(cashier.getName());
            }
            sale.setBranchName("Kandy City Branch");
            sale.setTotalAmount(890);
            sale.setPaidAmount(1000);
            sale.setChange(110);
            sale.setItems(Arrays.asList(
                saleItem(book, 1),
                saleItem(notebook, 2)
            ));
            saleRepository.save(sale);
        }
    }

    private void seedPurchaseOrders(List<Product> products, Map<String, Supplier> suppliers) {
        if (purchaseOrderRepository.count() > 0) return;

        Product milk = findProduct(products, "4791001001");
        Product book = findProduct(products, "9789552100011");
        Supplier nestle = suppliers.get("Nestlé Lanka PLC");
        Supplier gunasena = suppliers.get("M.D. Gunasena & Co.");

        if (milk != null && nestle != null) {
            PurchaseOrder po = new PurchaseOrder();
            po.setPoNumber("PO-DEMO-001");
            po.setSupplierId(nestle.getId());
            po.setSupplierName(nestle.getName());
            po.setProductId(milk.getId());
            po.setProductName(milk.getName());
            po.setQuantity(50);
            po.setUnitCost(210);
            po.setTotalCost(10500);
            po.setStatus("PENDING");
            po.setCreatedAt(LocalDateTime.of(2026, 7, 27, 9, 0));
            purchaseOrderRepository.save(po);
        }

        if (book != null && gunasena != null) {
            PurchaseOrder po = new PurchaseOrder();
            po.setPoNumber("PO-DEMO-002");
            po.setSupplierId(gunasena.getId());
            po.setSupplierName(gunasena.getName());
            po.setProductId(book.getId());
            po.setProductName(book.getName());
            po.setQuantity(30);
            po.setUnitCost(450);
            po.setTotalCost(13500);
            po.setStatus("RECEIVED");
            po.setCreatedAt(LocalDateTime.of(2026, 7, 25, 11, 0));
            purchaseOrderRepository.save(po);
        }
    }

    private void seedStockTransfers(List<Product> products, Map<String, Branch> branches) {
        if (stockTransferRepository.count() > 0) return;

        Product book = findProduct(products, "9789552100011");
        if (book == null) return;

        StockTransfer transfer = new StockTransfer();
        transfer.setProductId(book.getId());
        transfer.setProductName(book.getName());
        transfer.setFromBranch("Colombo Main Branch");
        transfer.setToBranch("Kandy City Branch");
        transfer.setQuantity(5);
        transfer.setTransferDate(LocalDateTime.of(2026, 7, 26, 8, 0));
        transfer.setStatus("COMPLETED");
        stockTransferRepository.save(transfer);
    }

    private void seedExpenses() {
        if (expenseRepository.count() > 0) return;

        Object[][] data = {
            {"Rent", "Monthly store rent - Colombo", 85000.0, LocalDate.of(2026, 7, 1)},
            {"Electricity", "CEB bill - July 2026", 12500.0, LocalDate.of(2026, 7, 5)},
            {"Salary", "Staff salaries - July 2026", 180000.0, LocalDate.of(2026, 7, 10)},
            {"Maintenance", "AC repair - Negombo branch", 8500.0, LocalDate.of(2026, 7, 15)},
            {"Supplier", "Book World advance payment", 25000.0, LocalDate.of(2026, 7, 20)}
        };
        for (Object[] row : data) {
            Expense e = new Expense();
            e.setCategory((String) row[0]);
            e.setDescription((String) row[1]);
            e.setAmount((Double) row[2]);
            e.setDate((LocalDate) row[3]);
            expenseRepository.save(e);
        }
    }

    private void seedOnlineOrders(List<Product> products) {
        if (onlineOrderRepository.count() > 0) return;

        Product bread = findProduct(products, "4791001002");
        Product book = findProduct(products, "9789552100011");
        Product notebook = findProduct(products, "4791001030");

        if (bread != null && book != null) {
            OnlineOrder order = new OnlineOrder();
            order.setOrderNumber("ORD-DEMO-001");
            order.setCustomerName("Nimal Silva");
            order.setCustomerPhone("+94719876543");
            order.setAddress("45 Kandy Road, Peradeniya");
            order.setTotalAmount(810);
            order.setStatus("PENDING");
            order.setOrderDate(LocalDateTime.of(2026, 7, 29, 8, 0));
            order.setItems(Arrays.asList(
                saleItem(bread, 1),
                saleItem(book, 1)
            ));
            onlineOrderRepository.save(order);
        }

        if (notebook != null) {
            OnlineOrder order = new OnlineOrder();
            order.setOrderNumber("ORD-DEMO-002");
            order.setCustomerName("Sanduni Fernando");
            order.setCustomerPhone("+94776655443");
            order.setAddress("78 Negombo Road, Wattala");
            order.setTotalAmount(600);
            order.setStatus("DELIVERED");
            order.setOrderDate(LocalDateTime.of(2026, 7, 27, 16, 0));
            order.setItems(List.of(saleItem(notebook, 5)));
            onlineOrderRepository.save(order);
        }
    }

    private void seedRefunds(List<Product> products) {
        if (refundRepository.count() > 0) return;

        Product milk = findProduct(products, "4791001001");
        if (milk == null) return;

        Refund refund = new Refund();
        refund.setInvoiceNumber("INV-DEMO-001");
        refund.setProductId(milk.getId());
        refund.setProductName(milk.getName());
        refund.setQuantity(1);
        refund.setRefundAmount(240);
        refund.setReason("Product expired");
        refund.setCreatedAt(LocalDateTime.of(2026, 7, 28, 11, 0));
        refundRepository.save(refund);
    }

    private Product findProduct(List<Product> products, String barcode) {
        return products.stream()
            .filter(p -> barcode.equals(p.getBarcode()))
            .findFirst()
            .orElse(null);
    }

    private SaleItem saleItem(Product product, double quantity) {
        SaleItem item = new SaleItem();
        item.setProductId(product.getId());
        item.setProductName(product.getName());
        item.setQuantity(quantity);
        item.setPricingType(product.getPricingType());
        item.setUnit(product.getUnit());
        item.setUnitPrice(product.getSellingPrice());
        item.setTotalPrice(product.getSellingPrice() * quantity);
        return item;
    }
}


