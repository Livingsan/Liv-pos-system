package com.smartpos.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Document(collection = "online_orders")
public class OnlineOrder {
    @Id
    private String id;
    private String orderNumber;
    private String customerName;
    private String customerPhone;
    private String address;
    private double totalAmount;
    private String status; // PENDING, PREPARING, DELIVERED, CANCELLED
    private LocalDateTime orderDate;
    private List<SaleItem> items;
}
