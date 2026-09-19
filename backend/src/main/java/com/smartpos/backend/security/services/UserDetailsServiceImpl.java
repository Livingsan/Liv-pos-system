package com.smartpos.backend.security.services;

import com.smartpos.backend.model.User;
import com.smartpos.backend.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {
    private final UserRepository userRepository;

    public UserDetailsServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        String cleanEmail = username != null ? username.trim().toLowerCase() : "";
        User user = userRepository.findByEmail(cleanEmail)
                .orElseGet(() -> userRepository.findAll().stream()
                        .filter(u -> u.getEmail() != null && u.getEmail().trim().equalsIgnoreCase(cleanEmail))
                        .findFirst()
                        .orElseThrow(() -> new UsernameNotFoundException("User Not Found with email: " + username)));
        return UserDetailsImpl.build(user);
    }
}
