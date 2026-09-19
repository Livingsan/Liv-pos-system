package com.smartpos.backend.repository;

import com.smartpos.backend.model.StockTransfer;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface StockTransferRepository extends MongoRepository<StockTransfer, String> {
}
