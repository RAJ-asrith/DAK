package com.example.dak.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.dak.entity.DakTracking;
import com.example.dak.repository.DakTrackingRepository;

@Service
public class DakTrackingService {

    @Autowired
    private DakTrackingRepository dakTrackingRepository;

    public void deleteDakAttachment(Long dakId) {
    DakTracking dakTracking = dakTrackingRepository.findById(dakId)
            .orElseThrow(() -> new RuntimeException("Dak record not found with id: " + dakId));

    System.out.println("🧩 Deleting ORIGINAL_DAK_ATTACHMENT_NAME for DAK ID: " + dakId);

    // Nullify both file name and path columns (adjust to your field names)
    dakTracking.setDakAttachmentPath(null);
    dakTracking.setOriginalDakAttachmentName(null);

    dakTrackingRepository.save(dakTracking);
    System.out.println("✅ DAK attachment fields cleared successfully.");
}


    public void deleteResponseAttachment(Long dakId) {
        DakTracking dakTracking = dakTrackingRepository.findById(dakId)
                .orElseThrow(() -> new RuntimeException("Dak record not found with id: " + dakId));

        // Remove the response attachment fields
        dakTracking.setResAttachmentPath(null);
        dakTracking.setOriginalResAttachmentName(null);

        dakTrackingRepository.save(dakTracking);
    }
}
