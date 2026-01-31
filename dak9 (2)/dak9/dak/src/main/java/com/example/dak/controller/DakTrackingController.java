package com.example.dak.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.dak.service.DakTrackingService;

@RestController
@RequestMapping("/api/daks")
public class DakTrackingController {

    @Autowired
    private DakTrackingService dakTrackingService;

    // DELETE API to remove original DAK attachment
@DeleteMapping("/original-attachment/{dakId}")
public ResponseEntity<String> deleteDakAttachment(@PathVariable Long dakId) {
    dakTrackingService.deleteDakAttachment(dakId);
    return ResponseEntity.ok("Original DAK attachment deleted successfully.");
}

    // DELETE API to remove response attachment
    @DeleteMapping("/{dakId}/response-attachment")
    public ResponseEntity<String> deleteResponseAttachment(@PathVariable Long dakId) {
        dakTrackingService.deleteResponseAttachment(dakId);
        return ResponseEntity.ok("Response attachment deleted successfully.");
    }
}
