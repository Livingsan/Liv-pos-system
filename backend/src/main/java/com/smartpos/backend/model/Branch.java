package com.smartpos.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Document(collection = "branches")
public class Branch {
    @Id
    private String id;
    private String name;
    private String code;
    private String location;
    private String phone;
    private String status;
}
