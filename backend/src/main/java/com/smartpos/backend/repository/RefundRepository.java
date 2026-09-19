package com.smartpos.backend.repository;

import com.smartpos.backend.model.Refund;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface RefundRepository extends MongoRepository<Refund, String> {
}
