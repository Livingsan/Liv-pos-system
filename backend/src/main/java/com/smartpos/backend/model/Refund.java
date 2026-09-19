package com.smartpos.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Document(collection = "refunds")
public class Refund {
    @Id
    private String id;
    private String invoiceNumber;
    private String productId;
    private String productName;
    private double quantity;
    private double refundAmount;
    private String reason;
    private LocalDateTime createdAt;
}
