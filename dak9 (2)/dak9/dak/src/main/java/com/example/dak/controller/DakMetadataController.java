package com.example.dak.controller;

import com.example.dak.entity.DakMetadata;
import com.example.dak.repository.DakMetadataRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import jakarta.persistence.PersistenceContext;
import jakarta.persistence.EntityManager;

@RestController
@RequestMapping("/api/dak-metadata")  // 🔧 FIXED: Changed from "/api/metadata" to "/api/dak-metadata"
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173", "http://localhost:5174"})
public class DakMetadataController {

    @Autowired
    private DakMetadataRepository metadataRepository;

    @PersistenceContext
    private EntityManager entityManager;

    @GetMapping  // Now maps to /api/dak-metadata (no conflict)
    public List<DakMetadata> getAllMetadata() {
        List<DakMetadata> list = metadataRepository.findAll();
        System.out.println("Fetched " + list.size() + " metadata records");
        return list;
    }
    
    @GetMapping("/count")  // Now maps to /api/dak-metadata/count
    public String count() {
        return "DAK_METADATA Count: " + metadataRepository.count();
    }

    @GetMapping("/test-native")  // Now maps to /api/dak-metadata/test-native
    public List<Object[]> testNative() {
        List<Object[]> result = entityManager.createNativeQuery("SELECT * FROM DAK_METADATA").getResultList();
        System.out.println("Rows fetched: " + result.size());
        return result;
    }

    @GetMapping("/whoami")  // Now maps to /api/dak-metadata/whoami
    public String whoAmI() {
        String user = (String) entityManager.createNativeQuery("SELECT USER FROM DUAL").getSingleResult();
        return "Connected as: " + user;
    }
}
