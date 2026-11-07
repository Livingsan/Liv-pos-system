package com.smartpos.backend.controller;

import com.smartpos.backend.model.Product;
import com.smartpos.backend.repository.ProductRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

@RestController
@RequestMapping("/api/products")
public class ProductController {
    private final ProductRepository productRepository;

    public ProductController(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    @GetMapping("/barcode/{barcode}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public ResponseEntity<Product> getProductByBarcode(@PathVariable String barcode) {
        List<Product> products = productRepository.findByBarcode(barcode);
        if (!products.isEmpty()) {
            return ResponseEntity.ok(products.get(0));
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<?> createProduct(@RequestBody Product product) {
        return saveProduct(null, product);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<?> updateProduct(@PathVariable String id, @RequestBody Product details) {
        return saveProduct(id, details);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<?> deleteProduct(@PathVariable String id) {
        return productRepository.findById(id).map(product -> {
            productRepository.delete(product);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }

    private ResponseEntity<?> saveProduct(String existingId, Product incoming) {
        String validationError = validate(incoming, existingId);
        if (validationError != null) {
            return ResponseEntity.badRequest().body(validationError);
        }

        Product product = existingId != null
            ? productRepository.findById(existingId).orElse(new Product())
            : new Product();

        applyFields(product, incoming);
        return ResponseEntity.ok(productRepository.save(product));
    }

    private String validate(Product product, String existingId) {
        if (product == null) return "Product payload is required";
        if (safe(product.getBarcode()).isEmpty()) return "Barcode is required";
        if (safe(product.getName()).isEmpty()) return "Product name is required";
        if (product.getCostPrice() < 0 || product.getSellingPrice() < 0) return "Prices cannot be negative";
        if (product.getStockQuantity() < 0) return "Stock quantity cannot be negative";
        if (product.getMinimumStockLevel() < 0) return "Minimum stock alert cannot be negative";
        if (product.getDiscountValue() < 0) return "Discount value cannot be negative";
        if ("PERCENTAGE".equalsIgnoreCase(safe(product.getDiscountType())) && product.getDiscountValue() > 100) {
            return "Percentage discount cannot exceed 100%";
        }
        if ("FIXED".equalsIgnoreCase(safe(product.getDiscountType())) && product.getDiscountValue() > product.getSellingPrice()) {
            return "Fixed discount cannot exceed selling price";
        }

        String pricingType = normalizePricingType(product.getPricingType(), product.getUnit());
        if (pricingType == null) return "Pricing type must be UNIT or WEIGHT";
        if ("UNIT".equals(pricingType) && !isWholeNumber(product.getStockQuantity())) {
            return "Unit products must use whole-number stock values";
        }

        String status = normalizeStatus(product.getStatus());
        if (status == null) return "Status must be ACTIVE or INACTIVE";
        if (normalizeUnit(pricingType, safe(product.getUnit())) == null) return "Invalid unit for the selected pricing type";

        List<Product> existingMatches = productRepository.findByBarcode(safe(product.getBarcode()));
        boolean barcodeInUse = existingMatches.stream().anyMatch(p -> existingId == null || !Objects.equals(p.getId(), existingId));
        return barcodeInUse ? "Barcode must be unique" : null;
    }

    private void applyFields(Product target, Product source) {
        String pricingType = normalizePricingType(source.getPricingType(), source.getUnit());
        target.setProductCode(safe(source.getProductCode()));
        target.setBarcode(safe(source.getBarcode()));
        target.setName(safe(source.getName()));
        target.setCategoryId(safe(source.getCategoryId()));
        target.setBrand(safe(source.getBrand()));
        target.setSupplierId(safe(source.getSupplierId()));
        target.setSupplierName(safe(source.getSupplierName()));
        target.setPricingType(pricingType);
        target.setUnit(normalizeUnit(pricingType, safe(source.getUnit())));
        target.setCostPrice(source.getCostPrice());
        target.setSellingPrice(source.getSellingPrice());
        target.setDiscountType(normalizeDiscountType(source.getDiscountType()));
        target.setDiscountValue(source.getDiscountValue());
        target.setStockQuantity(source.getStockQuantity());
        target.setMinimumStockLevel(Math.max(0, source.getMinimumStockLevel()));
        target.setStatus(normalizeStatus(source.getStatus()));
        target.setImageUrl(safe(source.getImageUrl()));
        if (target.getBranchStocks() == null) {
            target.setBranchStocks(new HashMap<>());
        }
    }

    private String normalizePricingType(String pricingType, String unit) {
        String value = safe(pricingType).toUpperCase(Locale.ROOT);
        if (value.isEmpty()) {
            String normalizedUnit = safe(unit);
            if ("Kg".equalsIgnoreCase(normalizedUnit) || "Gram".equalsIgnoreCase(normalizedUnit)) {
                return "WEIGHT";
            }
            return "UNIT";
        }
        return ("UNIT".equals(value) || "WEIGHT".equals(value)) ? value : null;
    }

    private String normalizeUnit(String pricingType, String unit) {
        if ("WEIGHT".equals(pricingType)) {
            if (unit.isEmpty() || "Kg".equalsIgnoreCase(unit)) return "Kg";
            if ("Gram".equalsIgnoreCase(unit)) return "Gram";
            if ("Litre".equalsIgnoreCase(unit)) return "Litre";
            if ("ml".equalsIgnoreCase(unit)) return "ml";
            return null;
        }
        return "Piece";
    }

    private String normalizeDiscountType(String discountType) {
        String value = safe(discountType).toUpperCase(Locale.ROOT);
        if (value.isEmpty()) return "NONE";
        switch (value) {
            case "PERCENTAGE":
            case "%":
                return "PERCENTAGE";
            case "FIXED":
            case "FIXED AMOUNT":
            case "AMOUNT":
                return "FIXED";
            default:
                return "NONE";
        }
    }

    private String normalizeStatus(String status) {
        String value = safe(status).toUpperCase(Locale.ROOT);
        if (value.isEmpty()) return "ACTIVE";
        return ("ACTIVE".equals(value) || "INACTIVE".equals(value)) ? value : null;
    }

    private boolean isWholeNumber(double value) {
        return Math.abs(value - Math.rint(value)) < 0.0000001;
    }

    private String safe(String value) {
        return value == null ? "" : value.trim();
    }
}
