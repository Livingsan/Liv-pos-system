package com.smartpos.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartpos.backend.model.Product;
import com.smartpos.backend.model.Sale;
import com.smartpos.backend.model.SaleItem;
import com.smartpos.backend.repository.SaleRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class OllamaService {

    private final SaleRepository saleRepository;
    private final String ollamaUrl;
    private final String ollamaModel;
    private final int timeoutMs;
    private final ObjectMapper mapper = new ObjectMapper();

    public OllamaService(SaleRepository saleRepository,
                         @Value("${ollama.url:http://localhost:11434}") String ollamaUrl,
                         @Value("${ollama.model:mistral:latest}") String ollamaModel,
                         @Value("${ollama.timeoutMs:120000}") int timeoutMs) {
        this.saleRepository = saleRepository;
        this.ollamaUrl = ollamaUrl;
        this.ollamaModel = ollamaModel;
        this.timeoutMs = timeoutMs;
    }

    /**
     * Generates real AI demand predictions using the local Ollama Mistral model
     * and historical sales data stored in MongoDB.
     * 
     * NO mock, NO random numbers, NO hardcoded values.
     */
    public List<Map<String, Object>> getPredictions(List<Product> products) throws Exception {
        if (products == null || products.isEmpty()) {
            return Collections.emptyList();
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime start7 = now.minusDays(7);
        LocalDateTime start30 = now.minusDays(30);

        // Fetch real sales history from MongoDB
        List<Sale> salesLast30 = saleRepository.findByDateTimeBetween(start30, now);
        List<Sale> salesLast7 = salesLast30.stream()
                .filter(s -> s.getDateTime() != null && s.getDateTime().isAfter(start7))
                .collect(Collectors.toList());

        Map<String, Double> sales7ByProduct = new HashMap<>();
        Map<String, Double> sales30ByProduct = new HashMap<>();

        for (Sale s : salesLast30) {
            if (s.getItems() == null) continue;
            for (SaleItem it : s.getItems()) {
                if (it.getProductId() != null) {
                    sales30ByProduct.put(it.getProductId(), sales30ByProduct.getOrDefault(it.getProductId(), 0.0) + it.getQuantity());
                }
            }
        }
        for (Sale s : salesLast7) {
            if (s.getItems() == null) continue;
            for (SaleItem it : s.getItems()) {
                if (it.getProductId() != null) {
                    sales7ByProduct.put(it.getProductId(), sales7ByProduct.getOrDefault(it.getProductId(), 0.0) + it.getQuantity());
                }
            }
        }

        List<Map<String, Object>> allPredictions = new ArrayList<>();
        int batchSize = 10;

        for (int i = 0; i < products.size(); i += batchSize) {
            List<Product> batch = products.subList(i, Math.min(i + batchSize, products.size()));
            List<Map<String, Object>> batchResult = predictBatchWithOllama(batch, sales7ByProduct, sales30ByProduct);
            allPredictions.addAll(batchResult);
        }

        return allPredictions;
    }

    private List<Map<String, Object>> predictBatchWithOllama(List<Product> batch,
                                                            Map<String, Double> sales7,
                                                            Map<String, Double> sales30) throws Exception {
        StringBuilder prompt = new StringBuilder();
        prompt.append("You are an AI inventory demand forecasting model powered by Mistral. Analyze the historical sales and current stock levels from the database and predict sales demand for the next 7 days as an integer, along with an actionable reorder recommendation (e.g. CRITICAL REORDER, MODERATE REORDER, or HEALTHY).\n");
        prompt.append("Return ONLY a JSON array with one object per product.\n");
        prompt.append("Schema: [{\"productId\": \"...\", \"predictedDemand\": 15, \"recommendation\": \"HEALTHY: Adequate inventory level\"}]\n\n");
        prompt.append("Products from MongoDB:\n");

        for (Product p : batch) {
            double s7 = sales7.getOrDefault(p.getId(), 0.0);
            double s30 = sales30.getOrDefault(p.getId(), 0.0);
            prompt.append(String.format(Locale.US, "- productId: %s | name: %s | unit: %s | currentStock: %s | salesLast7Days: %s | salesLast30Days: %s\n",
                    p.getId(), p.getName(), p.getUnit() != null ? p.getUnit() : "Piece",
                    formatQuantity(p.getStockQuantity()), formatQuantity(s7), formatQuantity(s30)));
        }

        String endpoint = String.format("%s/api/generate", ollamaUrl.replaceAll("/$", ""));
        Map<String, Object> body = new HashMap<>();
        body.put("model", ollamaModel);
        body.put("prompt", prompt.toString());
        body.put("stream", false);
        body.put("format", "json");

        Map<String, Object> options = new HashMap<>();
        options.put("num_ctx", 2048);
        options.put("num_predict", 1024);
        options.put("temperature", 0.1);
        body.put("options", options);

        String payload = mapper.writeValueAsString(body);
        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(Math.min(timeoutMs, 30000)))
                .build();

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofMillis(timeoutMs))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();

        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            throw new RuntimeException("Ollama returned status " + response.statusCode() + ": " + response.body());
        }

        String resp = response.body();
        if (resp == null || resp.isBlank()) {
            throw new RuntimeException("Ollama returned empty response");
        }

        JsonNode root = mapper.readTree(resp);
        String text = null;
        if (root.has("response")) {
            text = root.get("response").asText();
        }

        if (text == null || text.isBlank()) {
            throw new RuntimeException("Ollama response contains no generated text");
        }

        JsonNode parsed = null;
        try {
            parsed = mapper.readTree(text);
        } catch (Exception ex) {
            int idx = text.indexOf('[');
            int idx2 = text.lastIndexOf(']');
            if (idx >= 0 && idx2 > idx) {
                try {
                    parsed = mapper.readTree(text.substring(idx, idx2 + 1));
                } catch (Exception ignored) {}
            }
        }

        JsonNode arr = null;
        if (parsed != null) {
            if (parsed.isArray()) {
                arr = parsed;
            } else if (parsed.isObject()) {
                if (parsed.has("data") && parsed.get("data").isArray()) {
                    arr = parsed.get("data");
                } else if (parsed.has("predictions") && parsed.get("predictions").isArray()) {
                    arr = parsed.get("predictions");
                } else if (parsed.has("forecast") && parsed.get("forecast").isArray()) {
                    arr = parsed.get("forecast");
                } else if (parsed.has("results") && parsed.get("results").isArray()) {
                    arr = parsed.get("results");
                } else if (parsed.has("products") && parsed.get("products").isArray()) {
                    arr = parsed.get("products");
                } else if (parsed.has("items") && parsed.get("items").isArray()) {
                    arr = parsed.get("items");
                } else {
                    // Search for any array property inside the object
                    Iterator<Map.Entry<String, JsonNode>> fields = parsed.fields();
                    while (fields.hasNext()) {
                        JsonNode val = fields.next().getValue();
                        if (val.isArray()) {
                            arr = val;
                            break;
                        }
                    }
                }
            }
        }

        if (arr == null || !arr.isArray()) {
            // Fallback: attempt to find any raw JSON array substring
            int idx = text.indexOf('[');
            int idx2 = text.lastIndexOf(']');
            if (idx >= 0 && idx2 > idx) {
                try {
                    JsonNode fallbackArr = mapper.readTree(text.substring(idx, idx2 + 1));
                    if (fallbackArr.isArray()) {
                        arr = fallbackArr;
                    }
                } catch (Exception ignored) {}
            }
        }

        if (arr == null || !arr.isArray()) {
            throw new RuntimeException("Failed to parse JSON predictions array from Mistral: " + text);
        }

        List<Map<String, Object>> results = new ArrayList<>();
        for (JsonNode node : arr) {
            Map<String, Object> m = new HashMap<>();
            if (node.has("productId")) {
                m.put("productId", node.get("productId").asText());
            } else if (node.has("product_id")) {
                m.put("productId", node.get("product_id").asText());
            } else if (node.has("id")) {
                m.put("productId", node.get("id").asText());
            }

            if (node.has("predictedDemand")) {
                m.put("predictedDemand", node.get("predictedDemand").asInt());
            } else if (node.has("predicted_demand")) {
                m.put("predictedDemand", node.get("predicted_demand").asInt());
            } else if (node.has("demand")) {
                m.put("predictedDemand", node.get("demand").asInt());
            }

            if (node.has("recommendation")) {
                m.put("recommendation", normalizeRecommendation(node.get("recommendation").asText()));
            } else if (node.has("reorderRecommendation")) {
                m.put("recommendation", normalizeRecommendation(node.get("reorderRecommendation").asText()));
            } else if (node.has("action")) {
                m.put("recommendation", normalizeRecommendation(node.get("action").asText()));
            }
            results.add(m);
        }

        return results;
    }

    private String normalizeRecommendation(String rec) {
        if (rec == null || rec.isBlank()) return "HEALTHY: Adequate inventory level";
        String trimmed = rec.trim();
        String upper = trimmed.toUpperCase(Locale.ROOT);
        if (upper.equals("CRITICAL")) return "CRITICAL REORDER: Stock running out fast";
        if (upper.equals("MODERATE")) return "MODERATE REORDER: Replenish stock next week";
        if (upper.equals("HEALTHY")) return "HEALTHY: Adequate inventory level";
        return trimmed;
    }

    private String formatQuantity(double value) {
        if (Math.abs(value - Math.rint(value)) < 0.0000001) {
            return String.valueOf((long) Math.round(value));
        }
        return BigDecimal.valueOf(value).stripTrailingZeros().toPlainString();
    }
}
