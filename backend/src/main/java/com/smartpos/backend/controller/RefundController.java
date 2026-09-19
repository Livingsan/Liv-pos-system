package com.smartpos.backend.controller;

import com.smartpos.backend.model.Product;
import com.smartpos.backend.model.Refund;
import com.smartpos.backend.repository.ProductRepository;
import com.smartpos.backend.repository.RefundRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/refunds")
public class RefundController {
    private final RefundRepository refundRepository;
    private final ProductRepository productRepository;

    public RefundController(RefundRepository refundRepository, ProductRepository productRepository) {
        this.refundRepository = refundRepository;
        this.productRepository = productRepository;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public List<Refund> getAll() {
        return refundRepository.findAll();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public ResponseEntity<?> createRefund(@RequestBody Refund refund) {
        if (refund.getProductId() == null || refund.getProductId().isBlank()) {
            return ResponseEntity.badRequest().body("Product is required for refunds");
        }
        if (refund.getQuantity() <= 0) {
            return ResponseEntity.badRequest().body("Refund quantity must be greater than zero");
        }

        Product product = productRepository.findById(refund.getProductId()).orElse(null);
        if (product == null) {
            return ResponseEntity.badRequest().body("Product not found");
        }

        String pricingType = product.getPricingType() == null ? "UNIT" : product.getPricingType().trim().toUpperCase(Locale.ROOT);
        if ("UNIT".equals(pricingType) && Math.abs(refund.getQuantity() - Math.rint(refund.getQuantity())) > 0.0000001) {
            return ResponseEntity.badRequest().body("Unit products can only be refunded in whole quantities");
        }

        refund.setProductName(product.getName());
        refund.setCreatedAt(LocalDateTime.now());
        if (refund.getRefundAmount() <= 0) {
            refund.setRefundAmount(product.getSellingPrice() * refund.getQuantity());
        }

        product.setStockQuantity(product.getStockQuantity() + refund.getQuantity());
        productRepository.save(product);

        return ResponseEntity.ok(refundRepository.save(refund));
    }
}
