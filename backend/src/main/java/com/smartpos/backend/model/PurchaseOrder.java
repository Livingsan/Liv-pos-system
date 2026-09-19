package com.smartpos.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Document(collection = "purchase_orders")
public class PurchaseOrder {
    @Id
    private String id;
    private String poNumber;
    private String supplierId;
    private String supplierName;
    private String productId;
    private String productName;
    private double quantity;
    private double unitCost;
    private double totalCost;
    private String status; // PENDING, RECEIVED
    private LocalDateTime createdAt;
}
