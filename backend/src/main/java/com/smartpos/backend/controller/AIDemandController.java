package com.smartpos.backend.controller;

import com.smartpos.backend.model.Product;
import com.smartpos.backend.repository.ProductRepository;
import com.smartpos.backend.service.OllamaService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;
import java.util.stream.Collectors;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/ai")
public class AIDemandController {
    private final ProductRepository productRepository;
    private final OllamaService ollamaService;

    public AIDemandController(ProductRepository productRepository, OllamaService ollamaService) {
        this.productRepository = productRepository;
        this.ollamaService = ollamaService;
    }

    @GetMapping("/forecast")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<?> getDemandForecast() {
        List<Product> products = productRepository.findAll();
        if (products.isEmpty()) {
            Map<String, Object> emptyResp = new HashMap<>();
            emptyResp.put("model", "Ollama Mistral (mistral:latest)");
            emptyResp.put("status", "ACTIVE_AI");
            emptyResp.put("predictions", Collections.emptyList());
            return ResponseEntity.ok(emptyResp);
        }

        Map<String, Product> productMap = products.stream().collect(Collectors.toMap(Product::getId, p -> p));

        try {
            // Call the real local Ollama Mistral model
            List<Map<String, Object>> aiPred = ollamaService.getPredictions(products);

            List<Map<String, Object>> finalPredictions = new ArrayList<>();
            for (Map<String, Object> pred : aiPred) {
                Map<String, Object> enriched = new HashMap<>(pred);
                String productId = pred.get("productId") != null ? pred.get("productId").toString() : null;
                if (productId != null && productMap.containsKey(productId)) {
                    Product product = productMap.get(productId);
                    enriched.put("productName", product.getName());
                    enriched.put("currentStock", product.getStockQuantity());
                    enriched.put("unit", product.getUnit() != null ? product.getUnit() : "Piece");
                    enriched.put("pricingType", product.getPricingType() != null ? product.getPricingType() : "UNIT");
                }
                finalPredictions.add(enriched);
            }

            Map<String, Object> response = new HashMap<>();
            response.put("model", "Ollama Mistral (mistral:latest)");
            response.put("status", "ACTIVE_AI");
            response.put("predictions", finalPredictions);
            return ResponseEntity.ok(response);

        } catch (Exception ex) {
            Map<String, Object> errorResp = new HashMap<>();
            errorResp.put("model", "Ollama Mistral (mistral:latest)");
            errorResp.put("status", "ERROR");
            errorResp.put("message", "Ollama Mistral AI service error: " + ex.getMessage());
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(errorResp);
        }
    }
}
