package com.smartpos.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDate;

@Data
@Document(collection = "expenses")
public class Expense {
    @Id
    private String id;
    private String category; // Electricity, Rent, Salary, Supplier, Maintenance
    private String description;
    private double amount;
    private LocalDate date;
}
