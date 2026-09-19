package com.smartpos.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Document(collection = "suppliers")
public class Supplier {
    @Id
    private String id;
    private String name;
    private String phone;
    private String email;
    private String address;
}
