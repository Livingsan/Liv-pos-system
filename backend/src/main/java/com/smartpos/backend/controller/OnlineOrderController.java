package com.smartpos.backend.controller;

import com.smartpos.backend.model.OnlineOrder;
import com.smartpos.backend.repository.OnlineOrderRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/online-orders")
public class OnlineOrderController {
    private final OnlineOrderRepository orderRepository;

    public OnlineOrderController(OnlineOrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public List<OnlineOrder> getAll() {
        return orderRepository.findAll();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public ResponseEntity<OnlineOrder> create(@RequestBody OnlineOrder order) {
        order.setOrderNumber("ORD-" + (System.currentTimeMillis() % 1000000));
        order.setStatus("PENDING");
        order.setOrderDate(LocalDateTime.now());
        return ResponseEntity.ok(orderRepository.save(order));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public ResponseEntity<OnlineOrder> updateStatus(@PathVariable String id, @RequestParam String status) {
        return orderRepository.findById(id).map(o -> {
            o.setStatus(status);
            return ResponseEntity.ok(orderRepository.save(o));
        }).orElse(ResponseEntity.notFound().build());
    }
}
