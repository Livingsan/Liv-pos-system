package com.smartpos.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Document(collection = "stock_transfers")
public class StockTransfer {
    @Id
    private String id;
    private String productId;
    private String productName;
    private String fromBranch;
    private String toBranch;
    private double quantity;
    private LocalDateTime transferDate;
    private String status = "COMPLETED";
}
