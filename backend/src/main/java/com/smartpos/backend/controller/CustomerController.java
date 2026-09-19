package com.smartpos.backend.controller;

import com.smartpos.backend.model.Customer;
import com.smartpos.backend.repository.CustomerRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/customers")
public class CustomerController {
    private final CustomerRepository customerRepository;

    public CustomerController(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public List<Customer> getAll() {
        return customerRepository.findAll();
    }

    @GetMapping("/phone/{phone}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public ResponseEntity<?> getByPhone(@PathVariable String phone) {
        if (phone == null || phone.isBlank()) {
            return ResponseEntity.badRequest().body("Phone number is required");
        }
        return customerRepository.findByPhone(phone.trim()).map(customer -> ResponseEntity.ok(customer))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER') or hasRole('CASHIER')")
    public ResponseEntity<?> create(@RequestBody Customer customer) {
        if (customer == null || customer.getPhone() == null || customer.getPhone().isBlank()) {
            return ResponseEntity.badRequest().body("Customer phone number is required");
        }
        if (customerRepository.existsByPhone(customer.getPhone())) {
            return ResponseEntity.badRequest().body("Customer phone number must be unique");
        }
        if (customer.getLoyaltyPoints() < 0) customer.setLoyaltyPoints(0);
        if (customer.getTotalSpent() < 0) customer.setTotalSpent(0.0);
        return ResponseEntity.ok(customerRepository.save(customer));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<?> update(@PathVariable String id, @RequestBody Customer details) {
        if (details == null || details.getPhone() == null || details.getPhone().isBlank()) {
            return ResponseEntity.badRequest().body("Customer phone number is required");
        }
        if (customerRepository.existsByPhone(details.getPhone())) {
            Customer existing = customerRepository.findByPhone(details.getPhone()).orElse(null);
            if (existing != null && !existing.getId().equals(id)) {
                return ResponseEntity.badRequest().body("Customer phone number must be unique");
            }
        }
        return customerRepository.findById(id).map(c -> {
            c.setName(details.getName());
            c.setPhone(details.getPhone());
            c.setEmail(details.getEmail());
            c.setAddress(details.getAddress());
            return ResponseEntity.ok(customerRepository.save(c));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<?> delete(@PathVariable String id) {
        return customerRepository.findById(id).map(c -> {
            customerRepository.delete(c);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }
}
