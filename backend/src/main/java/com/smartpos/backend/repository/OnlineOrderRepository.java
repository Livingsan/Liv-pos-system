package com.smartpos.backend.repository;

import com.smartpos.backend.model.OnlineOrder;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface OnlineOrderRepository extends MongoRepository<OnlineOrder, String> {
}
