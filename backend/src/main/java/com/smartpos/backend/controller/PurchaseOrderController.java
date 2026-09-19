package com.smartpos.backend.controller;

import com.smartpos.backend.model.PurchaseOrder;
import com.smartpos.backend.model.Product;
import com.smartpos.backend.repository.PurchaseOrderRepository;
import com.smartpos.backend.repository.ProductRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/purchase-orders")
public class PurchaseOrderController {
    private final PurchaseOrderRepository poRepository;
    private final ProductRepository productRepository;

    public PurchaseOrderController(PurchaseOrderRepository poRepository, ProductRepository productRepository) {
        this.poRepository = poRepository;
        this.productRepository = productRepository;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public List<PurchaseOrder> getAll() {
        return poRepository.findAll();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<?> create(@RequestBody PurchaseOrder po) {
        Product product = po.getProductId() == null ? null : productRepository.findById(po.getProductId()).orElse(null);
        if (product != null && !isQuantityValidForProduct(product, po.getQuantity())) {
            return ResponseEntity.badRequest().body("Quantity must be a whole number for unit products");
        }

        po.setPoNumber("PO-" + (System.currentTimeMillis() % 1000000));
        po.setTotalCost(po.getUnitCost() * po.getQuantity());
        po.setStatus("PENDING");
        po.setCreatedAt(LocalDateTime.now());
        return ResponseEntity.ok(poRepository.save(po));
    }

    @PutMapping("/{id}/receive")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<?> receiveStock(@PathVariable String id) {
        return poRepository.findById(id).map(po -> {
            if (!"RECEIVED".equals(po.getStatus())) {
                Product product = productRepository.findById(po.getProductId()).orElse(null);
                if (product == null) {
                    return ResponseEntity.badRequest().body("Product not found for purchase order");
                }
                if (!isQuantityValidForProduct(product, po.getQuantity())) {
                    return ResponseEntity.badRequest().body("Unit products must receive whole-number quantities");
                }

                po.setStatus("RECEIVED");
                product.setStockQuantity(product.getStockQuantity() + po.getQuantity());
                productRepository.save(product);
                poRepository.save(po);
            }
            return ResponseEntity.ok(po);
        }).orElse(ResponseEntity.notFound().build());
    }

    private boolean isQuantityValidForProduct(Product product, double quantity) {
        if (quantity <= 0) {
            return false;
        }
        String pricingType = product.getPricingType() == null ? "UNIT" : product.getPricingType().trim().toUpperCase(Locale.ROOT);
        if ("UNIT".equals(pricingType)) {
            return Math.abs(quantity - Math.rint(quantity)) < 0.0000001;
        }
        return true;
    }
}
