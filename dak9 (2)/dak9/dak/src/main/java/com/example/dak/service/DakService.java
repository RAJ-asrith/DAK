

package com.example.dak.service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.dak.repository.DakTrackingRepository;

@Service
public class DakService {

    @Autowired
    private DakTrackingRepository dakTrackingRepository;

    public String generateDakNumber() {

        // Today's date prefix -> yyMMdd
        String prefix = LocalDate.now().format(DateTimeFormatter.ofPattern("yyMMdd"));

        // Count how many DAK numbers already exist for today
        int count = dakTrackingRepository.countByDakNoStartingWith(prefix);

        // Return prefix + incremental 2-digit counter
        return prefix + String.format("%02d", count + 1);
    }
}

