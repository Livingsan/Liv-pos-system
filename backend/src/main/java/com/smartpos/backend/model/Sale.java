package com.smartpos.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Document(collection = "sales")
public class Sale {
    @Id
    private String id;
    private String invoiceNumber;
    private LocalDateTime dateTime;
    private String cashierId;
    private String cashierName;
    private String branchName; // Associated supermarket branch
    private String customerId;
    private String customerName;
    private String customerPhone;
    private double productDiscountTotal;
    private int loyaltyPointsRedeemed;
    private double loyaltyDiscount;
    private double totalAmount;
    private double paidAmount;
    private double change;
    
    private List<SaleItem> items;
}
