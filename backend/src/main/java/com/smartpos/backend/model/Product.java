package com.smartpos.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

@Data
@Document(collection = "products")
public class Product {
    @Id
    private String id;
    private String productCode;
    @Indexed(unique = true)
    private String barcode;
    private String name;
    private String categoryId;
    private String brand;
    private String supplierId;
    private String supplierName;
    private String pricingType = "UNIT"; // UNIT or WEIGHT
    private String unit = "Piece";
    private double costPrice;
    private double sellingPrice;
    private double discountValue;
    private String discountType = "NONE"; // NONE, PERCENTAGE, FIXED
    private double stockQuantity;
    private int minimumStockLevel;
    private String status = "ACTIVE";
    private String imageUrl;

    // Multi-Branch Stock Breakdown (Branch Name -> Quantity)
    private Map<String, Double> branchStocks = new HashMap<>();

    public double getDiscountAmount() {
        if (discountType == null) return 0.0;
        switch (discountType.trim().toUpperCase(Locale.ROOT)) {
            case "PERCENTAGE":
                return sellingPrice * discountValue / 100.0;
            case "FIXED":
                return discountValue;
            default:
                return 0.0;
        }
    }

    public double getFinalPrice() {
        double amount = sellingPrice - getDiscountAmount();
        return amount < 0.0 ? 0.0 : amount;
    }
}
