package com.smartpos.backend.controller;

import com.smartpos.backend.model.Branch;
import com.smartpos.backend.model.Product;
import com.smartpos.backend.model.Sale;
import com.smartpos.backend.model.StockTransfer;
import com.smartpos.backend.repository.BranchRepository;
import com.smartpos.backend.repository.ProductRepository;
import com.smartpos.backend.repository.SaleRepository;
import com.smartpos.backend.repository.StockTransferRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/branches")
public class BranchController {
    private final BranchRepository branchRepository;
    private final ProductRepository productRepository;
    private final SaleRepository saleRepository;
    private final StockTransferRepository stockTransferRepository;

    public BranchController(BranchRepository branchRepository,
                            ProductRepository productRepository,
                            SaleRepository saleRepository,
                            StockTransferRepository stockTransferRepository) {
        this.branchRepository = branchRepository;
        this.productRepository = productRepository;
        this.saleRepository = saleRepository;
        this.stockTransferRepository = stockTransferRepository;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public List<Branch> getAll() {
        return branchRepository.findAll();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<Branch> create(@RequestBody Branch branch) {
        if (branch.getStatus() == null) branch.setStatus("ACTIVE");
        return ResponseEntity.ok(branchRepository.save(branch));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<Branch> update(@PathVariable String id, @RequestBody Branch details) {
        return branchRepository.findById(id).map(b -> {
            b.setName(details.getName());
            b.setCode(details.getCode());
            b.setLocation(details.getLocation());
            b.setPhone(details.getPhone());
            if (details.getStatus() != null) b.setStatus(details.getStatus());
            return ResponseEntity.ok(branchRepository.save(b));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> delete(@PathVariable String id) {
        return branchRepository.findById(id).map(b -> {
            branchRepository.delete(b);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/transfer")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<?> transferStock(@RequestBody StockTransfer req) {
        Optional<Product> optionalProduct = productRepository.findById(req.getProductId());
        if (optionalProduct.isEmpty()) {
            return ResponseEntity.badRequest().body("Product not found");
        }

        Product product = optionalProduct.get();
        double transferQty = req.getQuantity();
        if (transferQty <= 0) {
            return ResponseEntity.badRequest().body("Transfer quantity must be greater than zero");
        }
        if (isUnitProduct(product) && !isWholeNumber(transferQty)) {
            return ResponseEntity.badRequest().body("Unit products can only be transferred in whole quantities");
        }

        Map<String, Double> stocks = product.getBranchStocks();
        if (stocks == null) stocks = new HashMap<>();

        double fromStock = stocks.getOrDefault(req.getFromBranch(), product.getStockQuantity());
        if (fromStock + 0.0000001 < transferQty) {
            return ResponseEntity.badRequest().body("Insufficient stock at " + req.getFromBranch() + ". Available: " + formatQuantity(fromStock));
        }

        stocks.put(req.getFromBranch(), fromStock - transferQty);
        double toStock = stocks.getOrDefault(req.getToBranch(), 0.0);
        stocks.put(req.getToBranch(), toStock + transferQty);

        product.setBranchStocks(stocks);
        productRepository.save(product);

        req.setProductName(product.getName());
        req.setTransferDate(LocalDateTime.now());
        req.setStatus("COMPLETED");
        return ResponseEntity.ok(stockTransferRepository.save(req));
    }

    @GetMapping("/transfers")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public List<StockTransfer> getTransfers() {
        return stockTransferRepository.findAll();
    }

    @GetMapping("/sales-report")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public List<Map<String, Object>> getBranchSalesReport() {
        List<Sale> sales = saleRepository.findAll();
        List<Branch> branches = branchRepository.findAll();

        Map<String, List<Sale>> salesByBranch = sales.stream()
                .filter(s -> s.getBranchName() != null)
                .collect(Collectors.groupingBy(Sale::getBranchName));

        List<Map<String, Object>> report = new ArrayList<>();
        for (Branch b : branches) {
            List<Sale> bSales = salesByBranch.getOrDefault(b.getName(), Collections.emptyList());
            double totalRevenue = bSales.stream().mapToDouble(Sale::getTotalAmount).sum();

            Map<String, Object> item = new HashMap<>();
            item.put("branchId", b.getId());
            item.put("branchName", b.getName());
            item.put("branchCode", b.getCode());
            item.put("location", b.getLocation());
            item.put("totalSalesCount", bSales.size());
            item.put("totalRevenue", totalRevenue);
            report.add(item);
        }
        return report;
    }

    private boolean isUnitProduct(Product product) {
        return product.getPricingType() == null || "UNIT".equalsIgnoreCase(product.getPricingType());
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
