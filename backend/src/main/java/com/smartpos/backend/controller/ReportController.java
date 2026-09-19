package com.smartpos.backend.controller;

import com.smartpos.backend.model.Product;
import com.smartpos.backend.model.Sale;
import com.smartpos.backend.repository.CategoryRepository;
import com.smartpos.backend.repository.ProductRepository;
import com.smartpos.backend.repository.SaleRepository;
import com.smartpos.backend.repository.UserRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final SaleRepository saleRepository;
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    public ReportController(SaleRepository saleRepository, ProductRepository productRepository,
                            CategoryRepository categoryRepository, UserRepository userRepository) {
        this.saleRepository = saleRepository;
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public Map<String, Object> getDashboardStats() {
        Map<String, Object> stats = new HashMap<>();

        stats.put("totalProducts", productRepository.count());
        stats.put("totalCategories", categoryRepository.count());
        stats.put("totalEmployees", userRepository.count());

        List<Sale> allSales = saleRepository.findAll();
        stats.put("totalSales", allSales.size());
        stats.put("totalRevenue", allSales.stream().mapToDouble(Sale::getTotalAmount).sum());

        LocalDate today = LocalDate.now();
        List<Sale> todaySales = allSales.stream()
            .filter(s -> s.getDateTime() != null && s.getDateTime().toLocalDate().equals(today))
            .collect(Collectors.toList());
        stats.put("todaySales", todaySales.size());
        stats.put("todayRevenue", todaySales.stream().mapToDouble(Sale::getTotalAmount).sum());

        List<Product> allProducts = productRepository.findAll();
        stats.put("lowStockCount", allProducts.stream().filter(p -> p.getStockQuantity() < 10).count());
        stats.put("lowStockProducts", allProducts.stream()
            .filter(p -> p.getStockQuantity() < 10)
            .map(p -> {
                Map<String, Object> item = new HashMap<>();
                item.put("id", p.getId());
                item.put("name", p.getName());
                item.put("stockQuantity", p.getStockQuantity());
                item.put("unit", p.getUnit());
                item.put("pricingType", p.getPricingType());
                return item;
            })
            .collect(Collectors.toList()));

        stats.put("recentSales", allSales.stream()
            .sorted(Comparator.comparing(Sale::getDateTime, Comparator.nullsLast(Comparator.reverseOrder())))
            .limit(5)
            .map(s -> {
                Map<String, Object> item = new HashMap<>();
                item.put("id", s.getId());
                item.put("invoiceNumber", s.getInvoiceNumber());
                item.put("totalAmount", s.getTotalAmount());
                item.put("cashierName", s.getCashierName());
                item.put("dateTime", s.getDateTime() != null ? s.getDateTime().toString() : null);
                item.put("itemCount", s.getItems() != null ? s.getItems().size() : 0);
                return item;
            })
            .collect(Collectors.toList()));

        Map<String, Double> soldQuantity = new HashMap<>();
        Map<String, Double> revenueByProduct = new HashMap<>();
        Map<String, String> names = new HashMap<>();
        Map<String, String> units = new HashMap<>();
        Map<String, String> pricingTypes = new HashMap<>();
        Map<String, Product> productMap = allProducts.stream().collect(Collectors.toMap(Product::getId, p -> p));

        for (Sale sale : allSales) {
            if (sale.getItems() == null) continue;
            for (var item : sale.getItems()) {
                if (item.getProductId() == null) continue;
                soldQuantity.merge(item.getProductId(), item.getQuantity(), Double::sum);
                revenueByProduct.merge(item.getProductId(), item.getTotalPrice() > 0 ? item.getTotalPrice() : item.getUnitPrice() * item.getQuantity(), Double::sum);
                names.put(item.getProductId(), item.getProductName());

                Product product = productMap.get(item.getProductId());
                if (product != null) {
                    units.put(item.getProductId(), product.getUnit() == null ? "Piece" : product.getUnit());
                    pricingTypes.put(item.getProductId(), product.getPricingType() == null ? "UNIT" : product.getPricingType());
                } else {
                    units.putIfAbsent(item.getProductId(), item.getUnit() == null ? "Piece" : item.getUnit());
                    pricingTypes.putIfAbsent(item.getProductId(), item.getPricingType() == null ? "UNIT" : item.getPricingType());
                }
            }
        }

        stats.put("topProducts", soldQuantity.entrySet().stream()
            .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
            .limit(5)
            .map(entry -> {
                String productId = entry.getKey();
                Product product = productMap.get(productId);
                String unit = product != null && product.getUnit() != null ? product.getUnit() : units.getOrDefault(productId, "Piece");
                String pricingType = product != null && product.getPricingType() != null ? product.getPricingType() : pricingTypes.getOrDefault(productId, "UNIT");
                Map<String, Object> item = new HashMap<>();
                item.put("productId", productId);
                item.put("productName", names.getOrDefault(productId, "Unknown"));
                item.put("totalSold", entry.getValue());
                item.put("unit", unit);
                item.put("pricingType", pricingType);
                item.put("displaySold", formatSold(entry.getValue(), unit, pricingType));
                item.put("revenue", revenueByProduct.getOrDefault(productId, 0.0));
                return item;
            })
            .collect(Collectors.toList()));

        List<Map<String, Object>> chartData = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate date = today.minusDays(i);
            double dayRevenue = allSales.stream()
                .filter(s -> s.getDateTime() != null && s.getDateTime().toLocalDate().equals(date))
                .mapToDouble(Sale::getTotalAmount)
                .sum();
            Map<String, Object> day = new HashMap<>();
            day.put("date", date.toString());
            day.put("label", date.getDayOfWeek().toString().substring(0, 3));
            day.put("revenue", dayRevenue);
            chartData.add(day);
        }
        stats.put("chartData", chartData);

        return stats;
    }

    private String formatSold(double quantity, String unit, String pricingType) {
        String quantityText = isWholeNumber(quantity) ? String.valueOf((long) Math.round(quantity)) : BigDecimal.valueOf(quantity).stripTrailingZeros().toPlainString();
        if ("WEIGHT".equalsIgnoreCase(pricingType)) {
            return quantityText + " " + unit;
        }
        return quantityText + " " + ("Piece".equalsIgnoreCase(unit) ? (quantity == 1 ? "Piece" : "Pieces") : unit);
    }

    private boolean isWholeNumber(double value) {
        return Math.abs(value - Math.rint(value)) < 0.0000001;
    }
}
