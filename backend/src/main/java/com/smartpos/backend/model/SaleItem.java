package com.smartpos.backend.model;

import lombok.Data;

@Data
public class SaleItem {
    private String productId;
    private String productName;
    private double quantity;
    private String pricingType;
    private String unit;
    private double originalUnitPrice;
    private String discountType;
    private double discountValue;
    private double discountAmount;
    private double unitPrice;
    private double totalPrice;
}
