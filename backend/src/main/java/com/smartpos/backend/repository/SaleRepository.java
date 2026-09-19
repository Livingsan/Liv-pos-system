package com.smartpos.backend.repository;

import com.smartpos.backend.model.Sale;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.time.LocalDateTime;
import java.util.List;

public interface SaleRepository extends MongoRepository<Sale, String> {
    List<Sale> findByDateTimeBetween(LocalDateTime start, LocalDateTime end);
    List<Sale> findByCashierId(String cashierId);
}
