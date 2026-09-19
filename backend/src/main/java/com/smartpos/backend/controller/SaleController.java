package com.smartpos.backend.controller;

import com.smartpos.backend.model.Customer;
import com.smartpos.backend.model.Product;
import com.smartpos.backend.model.Sale;
import com.smartpos.backend.model.SaleItem;
import com.smartpos.backend.repository.CustomerRepository;
import com.smartpos.backend.repository.ProductRepository;
import com.smartpos.backend.repository.SaleRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/sales")
public class SaleController {
    private final SaleRepository saleRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;

    public SaleController(SaleRepository saleRepository, ProductRepository productRepository, CustomerRepository customerRepository) {
        this.saleRepository = saleRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public List<Sale> getAllSales() {
        return saleRepository.findAll();
    }

    @PostMapping
    @PreAuthorize("hasRole('CASHIER') or hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<?> createSale(@RequestBody Sale sale) {
        sale.setDateTime(LocalDateTime.now());

        if (sale.getInvoiceNumber() == null || sale.getInvoiceNumber().isEmpty()) {
            sale.setInvoiceNumber("INV-" + (System.currentTimeMillis() % 1000000));
        }
        if (sale.getBranchName() == null || sale.getBranchName().isEmpty()) {
            sale.setBranchName("Colombo Main Branch");
        }
        if (sale.getItems() == null || sale.getItems().isEmpty()) {
            return ResponseEntity.badRequest().body("Sale must contain at least one item");
        }

        Customer customer = null;
        if (sale.getCustomerId() != null && !sale.getCustomerId().isBlank()) {
            customer = customerRepository.findById(sale.getCustomerId()).orElse(null);
        }
        if (customer == null && sale.getCustomerPhone() != null && !sale.getCustomerPhone().isBlank()) {
            customer = customerRepository.findByPhone(sale.getCustomerPhone().trim()).orElse(null);
        }

        double total = 0.0;
        double productDiscountTotal = 0.0;
        Map<String, Product> productsToSave = new HashMap<>();

        for (SaleItem item : sale.getItems()) {
            if (item.getProductId() == null || item.getProductId().isBlank()) {
                return ResponseEntity.badRequest().body("Each sale item must include a productId");
            }
            if (item.getQuantity() <= 0) {
                return ResponseEntity.badRequest().body("Item quantity must be greater than zero");
            }

            Product product = productRepository.findById(item.getProductId()).orElse(null);
            if (product == null) {
                return ResponseEntity.badRequest().body("Product not found: " + item.getProductId());
            }

            Product stagedProduct = productsToSave.get(product.getId());
            if (stagedProduct != null) {
                product = stagedProduct;
            }

            String pricingType = normalizePricingType(product.getPricingType());
            if ("UNIT".equals(pricingType) && !isWholeNumber(item.getQuantity())) {
                return ResponseEntity.badRequest().body("Unit products can only be sold in whole quantities");
            }

            double currentStock = product.getStockQuantity();
            if (item.getQuantity() > currentStock + 0.0000001) {
                return ResponseEntity.badRequest().body("Insufficient stock for " + product.getName() + ". Available: " + formatQuantity(currentStock));
            }

            double originalPrice = product.getSellingPrice();
            double discountAmount = product.getDiscountAmount();
            double unitPrice = originalPrice - discountAmount;
            if (unitPrice < 0) unitPrice = 0.0;
            double itemTotal = unitPrice * item.getQuantity();
            total += itemTotal;
            productDiscountTotal += discountAmount * item.getQuantity();

            item.setProductName(product.getName());
            item.setPricingType(pricingType);
            item.setUnit(normalizeUnit(pricingType, product.getUnit()));
            item.setOriginalUnitPrice(originalPrice);
            item.setDiscountType(product.getDiscountType());
            item.setDiscountValue(product.getDiscountValue());
            item.setDiscountAmount(discountAmount);
            item.setUnitPrice(unitPrice);
            item.setTotalPrice(itemTotal);

            product.setStockQuantity(currentStock - item.getQuantity());
            Map<String, Double> bStocks = product.getBranchStocks();
            if (bStocks == null) bStocks = new HashMap<>();
            if (bStocks.containsKey(sale.getBranchName())) {
                bStocks.put(sale.getBranchName(), Math.max(0.0, bStocks.getOrDefault(sale.getBranchName(), 0.0) - item.getQuantity()));
            }
            product.setBranchStocks(bStocks);
            productsToSave.put(product.getId(), product);
        }

        if (sale.getLoyaltyPointsRedeemed() < 0 || sale.getLoyaltyDiscount() < 0) {
            return ResponseEntity.badRequest().body("Loyalty redemption values cannot be negative");
        }
        if (sale.getLoyaltyPointsRedeemed() > 0 || sale.getLoyaltyDiscount() > 0) {
            if (customer == null) {
                return ResponseEntity.badRequest().body("Customer must be selected to redeem loyalty points");
            }
            if (sale.getLoyaltyPointsRedeemed() != Math.round(sale.getLoyaltyDiscount())) {
                return ResponseEntity.badRequest().body("Loyalty discount must match redeemed points");
            }
            if (sale.getLoyaltyPointsRedeemed() > customer.getLoyaltyPoints()) {
                return ResponseEntity.badRequest().body("Customer does not have enough loyalty points");
            }
            if (sale.getLoyaltyDiscount() > total) {
                return ResponseEntity.badRequest().body("Loyalty discount cannot exceed sale total");
            }
            total -= sale.getLoyaltyDiscount();
            if (total < 0.0) total = 0.0;
        }

        productsToSave.values().forEach(productRepository::save);
        sale.setProductDiscountTotal(productDiscountTotal);
        if (sale.getCustomerId() == null && customer != null) {
            sale.setCustomerId(customer.getId());
        }
        if (customer != null) {
            sale.setCustomerName(customer.getName());
            sale.setCustomerPhone(customer.getPhone());
        }
        if (sale.getTotalAmount() <= 0.0) {
            sale.setTotalAmount(total);
        }

        if (customer != null) {
            int earnedPoints = (int) Math.floor(sale.getTotalAmount() / 100.0);
            int redeemedPoints = sale.getLoyaltyPointsRedeemed();
            customer.setLoyaltyPoints(Math.max(0, customer.getLoyaltyPoints() - redeemedPoints + earnedPoints));
            customer.setTotalSpent(customer.getTotalSpent() + sale.getTotalAmount());
            customerRepository.save(customer);
        }

        return ResponseEntity.ok(saleRepository.save(sale));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public ResponseEntity<Sale> getSaleById(@PathVariable String id) {
        return saleRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    private String normalizePricingType(String pricingType) {
        if (pricingType == null || pricingType.isBlank()) return "UNIT";
        String normalized = pricingType.trim().toUpperCase(Locale.ROOT);
        return ("UNIT".equals(normalized) || "WEIGHT".equals(normalized)) ? normalized : "UNIT";
    }

    private String normalizeUnit(String pricingType, String unit) {
        if ("WEIGHT".equals(pricingType)) {
            if (unit == null || unit.isBlank()) return "Kg";
            String trimmed = unit.trim();
            if ("Gram".equalsIgnoreCase(trimmed)) return "Gram";
            if ("Litre".equalsIgnoreCase(trimmed)) return "Litre";
            if ("ml".equalsIgnoreCase(trimmed)) return "ml";
            return "Kg";
        }
        return "Piece";
    }

    private boolean isWholeNumber(double value) {
        return Math.abs(value - Math.rint(value)) < 0.0000001;
    }

    private String formatQuantity(double value) {
        if (isWholeNumber(value)) {
            return String.valueOf((long) Math.round(value));
        }
        return String.format(Locale.US, "%.3f", value);
    }
}

