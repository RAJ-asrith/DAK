package com.example.dak.controller;

import com.example.dak.entity.DakTracking;
import com.example.dak.entity.OtherResponsibleOfficer;
import com.example.dak.entity.ScientistMaster;
import com.example.dak.repository.DakTrackingRepository;
import com.example.dak.repository.OtherResponsibleOfficerRepository;
import com.example.dak.repository.ScientistMasterRepository;
import com.example.dak.service.DakDirectorService;
import com.example.dak.service.DakService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;

import jakarta.servlet.http.HttpServletRequest;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.text.SimpleDateFormat;
import java.util.*;
import java.util.stream.Collectors;
import java.time.LocalDate;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;


@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173", "http://localhost:5174"})
public class DakController {

    private final DakTrackingRepository dakRepository;
    private final ScientistMasterRepository scientistRepository;
    private final OtherResponsibleOfficerRepository otherResponsibleOfficerRepository;

    // 🌍 Universal File Storage Configuration
    @Value("${file.storage.path:/shared/dak-files}")
    private String fileStoragePath;

    @Value("${file.storage.base-url:http://localhost:8080/api/files}")
    private String fileBaseUrl;

    // File validation settings
    private static final long MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
    private static final String[] ALLOWED_FILE_TYPES = {
        ".pdf", ".doc", ".docx", ".txt", ".jpg", ".jpeg", ".png", ".xls", ".xlsx", ".ppt", ".pptx"
    };

    public DakController(
            DakTrackingRepository dakRepository,
            ScientistMasterRepository scientistRepository,
            OtherResponsibleOfficerRepository otherResponsibleOfficerRepository
    ) {
        this.dakRepository = dakRepository;
        this.scientistRepository = scientistRepository;
        this.otherResponsibleOfficerRepository = otherResponsibleOfficerRepository;
    }

    @Autowired
    private DakDirectorService dakDirectorService;

    @Autowired
    private DakService dakService;


    // ================================ EXISTING CRUD OPERATIONS ================================

    @GetMapping("/daks")
    public ResponseEntity<List<DakTracking>> getAllDaks() {
        try {
            List<DakTracking> daks = dakRepository.findAllActive();
            return ResponseEntity.ok(daks);
        } catch (Exception e) {
            System.err.println("Error fetching all DAKs: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/daks/{id}")
    public ResponseEntity<DakTracking> getDakById(@PathVariable Long id) {
        try {
            return dakRepository.findById(id)
                    .map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (Exception e) {
            System.err.println("Error fetching DAK by ID " + id + ": " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // 🆕 NEW ENDPOINT: Remove file attachment from DAK
    @DeleteMapping("/daks/{dakId}/attachment")
    public ResponseEntity<?> removeAttachment(@PathVariable Long dakId) {
        System.out.println("=== REMOVE DAK ATTACHMENT REQUEST ===");
        System.out.println("🗑️ Attempting to remove attachment for DAK ID: " + dakId);
        
        try {
            // Find the DAK
            Optional<DakTracking> dakOpt = dakRepository.findById(dakId);
            if (!dakOpt.isPresent()) {
                System.out.println("❌ DAK not found with ID: " + dakId);
                return ResponseEntity.notFound().build();
            }
            
            DakTracking dak = dakOpt.get();
            String attachmentPath = dak.getDakAttachmentPath();
            String originalName = dak.getOriginalDakAttachmentName();
            
            System.out.println("📋 Current attachment info:");
            System.out.println("  - Path: " + attachmentPath);
            System.out.println("  - Original Name: " + originalName);
            
            // Delete physical file if it exists
            if (attachmentPath != null && !attachmentPath.startsWith("blob:")) {
                try {
                    Path filePath = Paths.get(fileStoragePath).resolve(attachmentPath).normalize();
                    
                    // Security check: ensure the path is within the allowed directory
                    if (filePath.startsWith(Paths.get(fileStoragePath).normalize())) {
                        boolean fileDeleted = Files.deleteIfExists(filePath);
                        System.out.println(fileDeleted ? "✅ Physical file deleted successfully" : "⚠️ Physical file not found");
                    } else {
                        System.err.println("⚠️ Security violation: Invalid file path");
                    }
                } catch (IOException e) {
                    // Log but don't fail - continue with database update
                    System.err.println("⚠️ Failed to delete physical file: " + attachmentPath + " - " + e.getMessage());
                }
            }
            
            // Update database - set attachment fields to null
            dak.setDakAttachmentPath(null);
            dak.setOriginalDakAttachmentName(null);
            dak.setLastUpdatedDate(LocalDate.now());
            
            DakTracking updatedDak = dakRepository.save(dak);
            
            System.out.println("✅ Attachment removed successfully from DAK: " + dakId);
            
            Map<String, Object> response = new HashMap<>();
            response.put("message", "File attachment removed successfully");
            response.put("dakId", dakId);
            response.put("removedFile", originalName);
            response.put("removedAt", LocalDate.now());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            System.err.println("💥 Error removing attachment from DAK " + dakId + ": " + e.getMessage());
            e.printStackTrace();
            
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "Failed to remove attachment: " + e.getMessage());
            errorResponse.put("dakId", dakId);
            errorResponse.put("timestamp", LocalDateTime.now());
            
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }

    // 🆕 NEW ENDPOINT: Soft Delete DAK (Set DELETE_FLAG to 'Y')
    @DeleteMapping("/daks/{id}")
    public ResponseEntity<?> softDeleteDak(@PathVariable Long id) {
        System.out.println("=== SOFT DELETE DAK REQUEST ===");
        System.out.println("🗑️ Attempting to soft delete DAK with ID: " + id);
        
        try {
            Optional<DakTracking> dakOpt = dakRepository.findById(id);
            if (!dakOpt.isPresent()) {
                System.out.println("❌ DAK not found with ID: " + id);
                return ResponseEntity.notFound().build();
            }
            
            DakTracking dak = dakOpt.get();
            
            // Check if already deleted
            if ("Y".equals(dak.getDeleteFlag())) {
                System.out.println("⚠️ DAK already marked as deleted: " + id);
                Map<String, Object> response = new HashMap<>();
                response.put("message", "DAK is already marked as deleted");
                response.put("dakId", id);
                response.put("dakNo", dak.getDakNo());
                response.put("status", "already_deleted");
                return ResponseEntity.ok(response);
            }
            
            System.out.println("📋 Found DAK to soft delete:");
            System.out.println("  - DAK ID: " + dak.getDakId());
            System.out.println("  - DAK No: " + dak.getDakNo());
            System.out.println("  - Current DELETE_FLAG: " + dak.getDeleteFlag());
            System.out.println("  - Status: " + dak.getStatus());
            
            // 🔧 SOFT DELETE: Set DELETE_FLAG to 'Y' instead of physically deleting
            dak.setDeleteFlag("Y");
            
            // Optional: Set additional deletion metadata
            dak.setLastUpdatedDate(LocalDate.now());
            // Note: You may want to add a deletedBy field if you have user context
            
            // Save the updated DAK
            DakTracking updatedDak = dakRepository.save(dak);
            
            System.out.println("✅ DAK soft deleted successfully:");
            System.out.println("  - DAK ID: " + updatedDak.getDakId());
            System.out.println("  - DAK No: " + updatedDak.getDakNo());
            System.out.println("  - DELETE_FLAG set to: " + updatedDak.getDeleteFlag());
            System.out.println("  - Last Updated: " + updatedDak.getLastUpdatedDate());
            
            // Create response
            Map<String, Object> response = new HashMap<>();
            response.put("message", "DAK soft deleted successfully");
            response.put("dakId", updatedDak.getDakId());
            response.put("dakNo", updatedDak.getDakNo());
            response.put("deleteFlag", updatedDak.getDeleteFlag());
            response.put("deletedAt", updatedDak.getLastUpdatedDate());
            response.put("status", "soft_deleted");
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            System.err.println("💥 Error during soft delete of DAK " + id + ": " + e.getMessage());
            e.printStackTrace();
            
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "Soft delete failed: " + e.getMessage());
            errorResponse.put("dakId", id);
            errorResponse.put("timestamp", LocalDateTime.now());
            
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }

    // 🆕 NEW ENDPOINT: Restore soft deleted DAK (Set DELETE_FLAG to 'N')
    @PostMapping("/daks/{id}/restore")
    public ResponseEntity<?> restoreDak(@PathVariable Long id) {
        System.out.println("=== RESTORE DAK REQUEST ===");
        System.out.println("🔄 Attempting to restore DAK with ID: " + id);
        
        try {
            Optional<DakTracking> dakOpt = dakRepository.findById(id);
            if (!dakOpt.isPresent()) {
                System.out.println("❌ DAK not found with ID: " + id);
                return ResponseEntity.notFound().build();
            }
            
            DakTracking dak = dakOpt.get();
            
            // Check if not deleted
            if (!"Y".equals(dak.getDeleteFlag())) {
                System.out.println("⚠️ DAK is not marked as deleted: " + id);
                Map<String, Object> response = new HashMap<>();
                response.put("message", "DAK is not marked as deleted");
                response.put("dakId", id);
                response.put("dakNo", dak.getDakNo());
                response.put("status", "not_deleted");
                return ResponseEntity.ok(response);
            }
            
            System.out.println("📋 Found DAK to restore:");
            System.out.println("  - DAK ID: " + dak.getDakId());
            System.out.println("  - DAK No: " + dak.getDakNo());
            System.out.println("  - Current DELETE_FLAG: " + dak.getDeleteFlag());
            
            // 🔧 RESTORE: Set DELETE_FLAG to 'N'
            dak.setDeleteFlag("N");
            dak.setLastUpdatedDate(LocalDate.now());
            
            // Save the updated DAK
            DakTracking restoredDak = dakRepository.save(dak);
            
            System.out.println("✅ DAK restored successfully:");
            System.out.println("  - DAK ID: " + restoredDak.getDakId());
            System.out.println("  - DAK No: " + restoredDak.getDakNo());
            System.out.println("  - DELETE_FLAG set to: " + restoredDak.getDeleteFlag());
            
            // Create response
            Map<String, Object> response = new HashMap<>();
            response.put("message", "DAK restored successfully");
            response.put("dakId", restoredDak.getDakId());
            response.put("dakNo", restoredDak.getDakNo());
            response.put("deleteFlag", restoredDak.getDeleteFlag());
            response.put("restoredAt", restoredDak.getLastUpdatedDate());
            response.put("status", "restored");
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            System.err.println("💥 Error during restore of DAK " + id + ": " + e.getMessage());
            e.printStackTrace();
            
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "Restore failed: " + e.getMessage());
            errorResponse.put("dakId", id);
            errorResponse.put("timestamp", LocalDateTime.now());
            
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }

    // 🆕 NEW ENDPOINT: Get all soft deleted DAKs
    @GetMapping("/daks/deleted")
    public ResponseEntity<List<DakTracking>> getAllDeletedDaks() {
        try {
            System.out.println("📋 Fetching all soft deleted DAKs...");
            List<DakTracking> deletedDaks = dakRepository.findAllDeleted();
            System.out.println("✅ Found " + deletedDaks.size() + " soft deleted DAKs");
            return ResponseEntity.ok(deletedDaks);
        } catch (Exception e) {
            System.err.println("Error fetching deleted DAKs: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

@GetMapping("/daks/generate-number")
public ResponseEntity<?> generateDakNumber() {
    try {
        String dakNo = dakService.generateDakNumber();

        Map<String, Object> response = new HashMap<>();
        response.put("dakNo", dakNo);
        response.put("generatedAt", LocalDate.now());

        return ResponseEntity.ok(response);

    } catch (Exception e) {

        Map<String, Object> error = new HashMap<>();
        error.put("error", "Failed to generate DAK number");
        error.put("details", e.getMessage());
        error.put("timestamp", LocalDate.now());

        return ResponseEntity.status(500).body(error);
    }
}



    // 🆕 NEW ENDPOINT: DAK-specific attachment access (for blob URL issues)
    @GetMapping("/daks/{dakId}/attachment")
    public ResponseEntity<Resource> getDakAttachment(@PathVariable Long dakId) {
        try {
            System.out.println("🔍 Attempting to fetch attachment for DAK ID: " + dakId);
            
            Optional<DakTracking> dakOpt = dakRepository.findById(dakId);
            if (!dakOpt.isPresent()) {
                System.out.println("❌ No DAK found with ID: " + dakId);
                return ResponseEntity.notFound().build();
            }
            
            DakTracking dak = dakOpt.get();
            String attachmentPath = dak.getDakAttachmentPath();
            String originalName = dak.getOriginalDakAttachmentName();
            
            System.out.println("📁 Found attachment path: " + attachmentPath);
            System.out.println("📝 Original filename: " + originalName);
            
            // Check if path is valid (not a blob URL)
            if (attachmentPath == null || attachmentPath.startsWith("blob:")) {
                System.out.println("⚠️ Invalid attachment path (blob URL or null)");
                return ResponseEntity.notFound().build();
            }
            
            // Try to find the actual file
            Path filePath = Paths.get(fileStoragePath).resolve(attachmentPath).normalize();
            System.out.println("🔍 Looking for file at: " + filePath.toAbsolutePath());
            
            // Security check: ensure the path is within the allowed directory
            if (!filePath.startsWith(Paths.get(fileStoragePath).normalize())) {
                System.err.println("Security violation: Path traversal attempt detected");
                return ResponseEntity.badRequest().build();
            }
            
            if (!Files.exists(filePath)) {
                System.out.println("❌ File not found at path: " + filePath.toAbsolutePath());
                return ResponseEntity.notFound().build();
            }
            
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                System.out.println("❌ Resource not accessible");
                return ResponseEntity.notFound().build();
            }
            
            // Determine content type
            String contentType = Files.probeContentType(filePath);
            if (contentType == null) {
                contentType = "application/octet-stream";
            }
            
            System.out.println("✅ File found and accessible");
            
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, 
                           "attachment; filename=\"" + (originalName != null ? originalName : "attachment") + "\"")
                    .header("X-DAK-ID", dakId.toString())
                    .header("X-Access-Time", new Date().toString())
                    .body(resource);
            
        } catch (Exception e) {
            System.err.println("💥 Error fetching DAK attachment: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }

    // 🆕 NEW ENDPOINT: Handle DAK-specific response attachment access
    @GetMapping("/daks/{dakId}/response-attachment")
    public ResponseEntity<Resource> getDakResponseAttachment(@PathVariable Long dakId) {
        try {
            System.out.println("🔍 Attempting to fetch response attachment for DAK ID: " + dakId);
            
            Optional<DakTracking> dakOpt = dakRepository.findById(dakId);
            if (!dakOpt.isPresent()) {
                System.out.println("❌ No DAK found with ID: " + dakId);
                return ResponseEntity.notFound().build();
            }
            
            DakTracking dak = dakOpt.get();
            String attachmentPath = dak.getResAttachmentPath();
            String originalName = dak.getOriginalResAttachmentName();
            
            System.out.println("📁 Found response attachment path: " + attachmentPath);
            System.out.println("📝 Original filename: " + originalName);
            
            // Check if path is valid (not a blob URL)
            if (attachmentPath == null || attachmentPath.startsWith("blob:")) {
                System.out.println("⚠️ Invalid response attachment path (blob URL or null)");
                return ResponseEntity.notFound().build();
            }
            
            // Try to find the actual file
            Path filePath = Paths.get(fileStoragePath).resolve(attachmentPath).normalize();
            System.out.println("🔍 Looking for response file at: " + filePath.toAbsolutePath());
            
            // Security check: ensure the path is within the allowed directory
            if (!filePath.startsWith(Paths.get(fileStoragePath).normalize())) {
                System.err.println("Security violation: Path traversal attempt detected");
                return ResponseEntity.badRequest().build();
            }
            
            if (!Files.exists(filePath)) {
                System.out.println("❌ Response file not found at path: " + filePath.toAbsolutePath());
                return ResponseEntity.notFound().build();
            }
            
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                System.out.println("❌ Response resource not accessible");
                return ResponseEntity.notFound().build();
            }
            
            // Determine content type
            String contentType = Files.probeContentType(filePath);
            if (contentType == null) {
                contentType = "application/octet-stream";
            }
            
            System.out.println("✅ Response file found and accessible");
            
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, 
                           "attachment; filename=\"" + (originalName != null ? originalName : "response-attachment") + "\"")
                    .header("X-DAK-ID", dakId.toString())
                    .header("X-Access-Time", new Date().toString())
                    .body(resource);
            
        } catch (Exception e) {
            System.err.println("💥 Error fetching DAK response attachment: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }

    // 🆕 NEW ENDPOINT: Clean up blob URLs in database
    @PostMapping("/daks/cleanup-blob-urls")
    public ResponseEntity<Map<String, Object>> cleanupBlobUrls() {
        try {
            System.out.println("🧹 Starting blob URL cleanup...");
            
            // Find all DAKs with blob URLs
            List<DakTracking> allDaks = dakRepository.findAll();
            List<DakTracking> blobDaks = allDaks.stream()
                    .filter(dak -> dak.getDakAttachmentPath() != null && 
                                  dak.getDakAttachmentPath().startsWith("blob:"))
                    .collect(Collectors.toList());
            
            System.out.println("🔍 Found " + blobDaks.size() + " DAKs with blob URLs");
            
            Map<String, Object> result = new HashMap<>();
            result.put("totalDaksChecked", allDaks.size());
            result.put("blobUrlsFound", blobDaks.size());
            
            if (blobDaks.isEmpty()) {
                result.put("message", "No blob URLs found in database");
                return ResponseEntity.ok(result);
            }
            
            // Log the problematic records
            List<Map<String, Object>> problematicRecords = new ArrayList<>();
            for (DakTracking dak : blobDaks) {
                Map<String, Object> record = new HashMap<>();
                record.put("dakId", dak.getDakId());
                record.put("dakNo", dak.getDakNo());
                record.put("blobUrl", dak.getDakAttachmentPath());
                record.put("originalName", dak.getOriginalDakAttachmentName());
                problematicRecords.add(record);
                
                System.out.println("📋 DAK ID: " + dak.getDakId() + 
                                 ", DAK No: " + dak.getDakNo() + 
                                 ", Blob URL: " + dak.getDakAttachmentPath());
            }
            
            result.put("problematicRecords", problematicRecords);
            
            // Clear blob URLs (set to null - requires manual re-upload)
            int updatedCount = 0;
            for (DakTracking dak : blobDaks) {
                dak.setDakAttachmentPath(null);
                // Keep original name but mark it as needing re-upload
                if (dak.getOriginalDakAttachmentName() != null && 
                    !dak.getOriginalDakAttachmentName().contains("(needs re-upload)")) {
                    dak.setOriginalDakAttachmentName(dak.getOriginalDakAttachmentName() + " (needs re-upload)");
                }
                dakRepository.save(dak);
                updatedCount++;
            }
            
            System.out.println("✅ Updated " + updatedCount + " records");
            
            result.put("updatedCount", updatedCount);
            result.put("message", "Cleaned up " + updatedCount + " blob URLs. Files need to be re-uploaded.");
            
            return ResponseEntity.ok(result);
            
        } catch (Exception e) {
            System.err.println("💥 Error during cleanup: " + e.getMessage());
            e.printStackTrace();
            
            Map<String, Object> errorResult = new HashMap<>();
            errorResult.put("error", "Cleanup failed: " + e.getMessage());
            errorResult.put("timestamp", new Date());
            
            return ResponseEntity.internalServerError().body(errorResult);
        }
    }

    // 🆕 NEW ENDPOINT: Check file system vs database consistency
    @GetMapping("/daks/check-file-consistency")
    public ResponseEntity<Map<String, Object>> checkFileConsistency() {
        try {
            System.out.println("🔍 Checking file system consistency...");
            
            List<DakTracking> allDaks = dakRepository.findAll();
            List<DakTracking> daksWithFiles = allDaks.stream()
                    .filter(dak -> dak.getDakAttachmentPath() != null)
                    .collect(Collectors.toList());
            
            int totalFiles = daksWithFiles.size();
            int validFiles = 0;
            int blobUrls = 0;
            int missingFiles = 0;
            
            List<Map<String, Object>> fileReport = new ArrayList<>();
            
            for (DakTracking dak : daksWithFiles) {
                Map<String, Object> fileInfo = new HashMap<>();
                fileInfo.put("dakId", dak.getDakId());
                fileInfo.put("dakNo", dak.getDakNo());
                fileInfo.put("path", dak.getDakAttachmentPath());
                fileInfo.put("originalName", dak.getOriginalDakAttachmentName());
                
                if (dak.getDakAttachmentPath().startsWith("blob:")) {
                    blobUrls++;
                    fileInfo.put("status", "BLOB_URL");
                    fileInfo.put("message", "Invalid blob URL - needs re-upload");
                } else {
                    Path filePath = Paths.get(fileStoragePath).resolve(dak.getDakAttachmentPath()).normalize();
                    if (Files.exists(filePath)) {
                        validFiles++;
                        fileInfo.put("status", "VALID");
                        fileInfo.put("message", "File exists and accessible");
                        try {
                            fileInfo.put("fileSize", Files.size(filePath));
                        } catch (IOException e) {
                            fileInfo.put("fileSize", "Unknown");
                        }
                    } else {
                        missingFiles++;
                        fileInfo.put("status", "MISSING");
                        fileInfo.put("message", "File not found on disk");
                    }
                }
                
                fileReport.add(fileInfo);
            }
            
            Map<String, Object> summary = new HashMap<>();
            summary.put("totalDaks", allDaks.size());
            summary.put("daksWithFiles", totalFiles);
            summary.put("validFiles", validFiles);
            summary.put("blobUrls", blobUrls);
            summary.put("missingFiles", missingFiles);
            summary.put("fileReport", fileReport);
            summary.put("checkTime", new Date());
            
            System.out.println("📊 Consistency check completed:");
            System.out.println("  Total DAKs: " + allDaks.size());
            System.out.println("  DAKs with files: " + totalFiles);
            System.out.println("  Valid files: " + validFiles);
            System.out.println("  Blob URLs: " + blobUrls);
            System.out.println("  Missing files: " + missingFiles);
            
            return ResponseEntity.ok(summary);
            
        } catch (Exception e) {
            System.err.println("💥 Error during consistency check: " + e.getMessage());
            e.printStackTrace();
            
            Map<String, Object> errorResult = new HashMap<>();
            errorResult.put("error", "Consistency check failed: " + e.getMessage());
            errorResult.put("timestamp", new Date());
            
            return ResponseEntity.internalServerError().body(errorResult);
        }
    }

    @PostMapping("/daks")
    public ResponseEntity<?> createDak(@RequestBody DakTracking dak) {
        System.out.println("=== CREATE DAK REQUEST ===");
        System.out.println("Received DAK data: " + dak);
        
        try {
            // Validate and set responsible officer
            if (dak.getResponsibleOfficer() != null && dak.getResponsibleOfficer().getId() != null) {
                Optional<ScientistMaster> respOfficer = scientistRepository.findById(dak.getResponsibleOfficer().getId());
                if (!respOfficer.isPresent()) {
                    return ResponseEntity.badRequest()
                            .body(createErrorResponse("Invalid Responsible Officer ID: " + dak.getResponsibleOfficer().getId()));
                }
                dak.setResponsibleOfficer(respOfficer.get());
            }

            // Validate and set coordinator
            if (dak.getCoordinator() != null && dak.getCoordinator().getId() != null) {
                Optional<ScientistMaster> coordinator = scientistRepository.findById(dak.getCoordinator().getId());
                if (!coordinator.isPresent()) {
                    return ResponseEntity.badRequest()
                            .body(createErrorResponse("Invalid Coordinator ID: " + dak.getCoordinator().getId()));
                }
                dak.setCoordinator(coordinator.get());
            }

            // Save the main DAK entity first
            DakTracking savedDak = dakRepository.save(dak);
            System.out.println("DAK saved with ID: " + savedDak.getDakId());

            // Handle other responsible officers
            if (dak.getOtherResponsibleOfficers() != null && !dak.getOtherResponsibleOfficers().isEmpty()) {
                Set<OtherResponsibleOfficer> savedOfficers = new HashSet<>();
                for (OtherResponsibleOfficer officer : dak.getOtherResponsibleOfficers()) {
                    if (officer.getOfficer() == null || officer.getOfficer().getId() == null) {
                        return ResponseEntity.badRequest()
                                .body(createErrorResponse("Invalid officer in otherResponsibleOfficers"));
                    }
                    
                    Optional<ScientistMaster> scientistOpt = scientistRepository.findById(officer.getOfficer().getId());
                    if (!scientistOpt.isPresent()) {
                        return ResponseEntity.badRequest()
                                .body(createErrorResponse("Invalid Other Officer ID: " + officer.getOfficer().getId()));
                    }
                    
                    officer.setDakTracking(savedDak);
                    officer.setOfficer(scientistOpt.get());
                    OtherResponsibleOfficer savedOfficer = otherResponsibleOfficerRepository.save(officer);
                    savedOfficers.add(savedOfficer);
                }
                savedDak.setOtherResponsibleOfficers(savedOfficers);
            }

            System.out.println("DAK created successfully with ID: " + savedDak.getDakId());
            return ResponseEntity.ok(savedDak);
            
        } catch (IllegalArgumentException e) {
            System.err.println("Validation error during DAK creation: " + e.getMessage());
            return ResponseEntity.badRequest()
                    .body(createErrorResponse("Validation error: " + e.getMessage()));
        } catch (Exception e) {
            System.err.println("Unexpected error during DAK creation: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(createErrorResponse("Internal server error: " + e.getMessage()));
        }
    }

    // 🆕 NEW ENDPOINT: Create DAK with file upload
    @PostMapping("/daks/with-file")
    public ResponseEntity<?> createDakWithFile(
            @RequestParam("dakData") String dakDataJson,
            @RequestParam("file") MultipartFile file) {
        
        System.out.println("=== CREATE DAK WITH FILE ===");
        System.out.println("File: " + file.getOriginalFilename());
        System.out.println("DAK Data: " + dakDataJson);
        
        try {
            // Validate file
            if (!isValidFile(file)) {
                return ResponseEntity.badRequest()
                        .body(createErrorResponse("Invalid file. Please check file type and size limits."));
            }

            // Parse DAK data from JSON
            ObjectMapper mapper = new ObjectMapper();
            mapper.registerModule(new JavaTimeModule());
            DakTracking dakRequest = mapper.readValue(dakDataJson, DakTracking.class);
            
            System.out.println("Parsed DAK request: " + dakRequest);

            // Validate and set responsible officer
            if (dakRequest.getResponsibleOfficer() != null && dakRequest.getResponsibleOfficer().getId() != null) {
                Optional<ScientistMaster> respOfficer = scientistRepository.findById(dakRequest.getResponsibleOfficer().getId());
                if (!respOfficer.isPresent()) {
                    return ResponseEntity.badRequest()
                            .body(createErrorResponse("Invalid Responsible Officer ID: " + dakRequest.getResponsibleOfficer().getId()));
                }
                dakRequest.setResponsibleOfficer(respOfficer.get());
            }

            // Validate and set coordinator
            if (dakRequest.getCoordinator() != null && dakRequest.getCoordinator().getId() != null) {
                Optional<ScientistMaster> coordinator = scientistRepository.findById(dakRequest.getCoordinator().getId());
                if (!coordinator.isPresent()) {
                    return ResponseEntity.badRequest()
                            .body(createErrorResponse("Invalid Coordinator ID: " + dakRequest.getCoordinator().getId()));
                }
                dakRequest.setCoordinator(coordinator.get());
            }

            // Save the main DAK entity first
            DakTracking savedDak = dakRepository.save(dakRequest);
            System.out.println("DAK saved with ID: " + savedDak.getDakId());

            // Handle file upload
            String filePath = generateUniversalFilePath(savedDak, file.getOriginalFilename(), "director");
            String savedPath = saveFileToUniversalStorage(file, filePath);
            
            // Update DAK with file path
            savedDak.setDakAttachmentPath(savedPath);
            savedDak.setOriginalDakAttachmentName(file.getOriginalFilename());
            savedDak = dakRepository.save(savedDak);

            // Handle other responsible officers
            if (dakRequest.getOtherResponsibleOfficers() != null && !dakRequest.getOtherResponsibleOfficers().isEmpty()) {
                Set<OtherResponsibleOfficer> savedOfficers = new HashSet<>();
                for (OtherResponsibleOfficer officer : dakRequest.getOtherResponsibleOfficers()) {
                    if (officer.getOfficer() == null || officer.getOfficer().getId() == null) {
                        return ResponseEntity.badRequest()
                                .body(createErrorResponse("Invalid officer in otherResponsibleOfficers"));
                    }
                    
                    Optional<ScientistMaster> scientistOpt = scientistRepository.findById(officer.getOfficer().getId());
                    if (!scientistOpt.isPresent()) {
                        return ResponseEntity.badRequest()
                                .body(createErrorResponse("Invalid Other Officer ID: " + officer.getOfficer().getId()));
                    }
                    
                    officer.setDakTracking(savedDak);
                    officer.setOfficer(scientistOpt.get());
                    OtherResponsibleOfficer savedOfficer = otherResponsibleOfficerRepository.save(officer);
                    savedOfficers.add(savedOfficer);
                }
                savedDak.setOtherResponsibleOfficers(savedOfficers);
            }

            System.out.println("DAK created with file successfully: " + savedDak.getDakId());
            
            Map<String, Object> response = new HashMap<>();
            response.put("message", "DAK created with file successfully");
            response.put("dakId", savedDak.getDakId());
            response.put("filePath", savedPath);
            response.put("fileName", file.getOriginalFilename());
            
            return ResponseEntity.ok(savedDak);
            
        } catch (Exception e) {
            System.err.println("Error creating DAK with file: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(createErrorResponse("DAK creation with file failed: " + e.getMessage()));
        }
    }

    // 🆕 NEW ENDPOINT: Temporary file upload (fallback)
    @PostMapping("/daks/upload-temp-file")
    public ResponseEntity<?> uploadTempFile(@RequestParam("file") MultipartFile file) {
        System.out.println("=== TEMP FILE UPLOAD ===");
        System.out.println("File: " + file.getOriginalFilename());
        
        try {
            // Validate file
            if (!isValidFile(file)) {
                return ResponseEntity.badRequest()
                        .body(createErrorResponse("Invalid file. Please check file type and size limits."));
            }

            // Create a temporary DAK-like structure for file path generation
            LocalDate today = LocalDate.now();
            String year = String.valueOf(today.getYear());
            String month = String.format("%02d", today.getMonthValue());
            
            // Generate unique filename
            String fileExtension = "";
            String originalFileName = file.getOriginalFilename();
            int lastDotIndex = originalFileName.lastIndexOf('.');
            if (lastDotIndex > 0) {
                fileExtension = originalFileName.substring(lastDotIndex);
            }
            
            String uniqueFileName = "temp_" + System.currentTimeMillis() + fileExtension;
            String tempFilePath = year + "/" + month + "/temp/" + uniqueFileName;
            
            // Save file
            String savedPath = saveFileToUniversalStorage(file, tempFilePath);
            
            System.out.println("✅ Temporary file uploaded successfully: " + savedPath);
            
            Map<String, Object> response = new HashMap<>();
            response.put("message", "File uploaded temporarily");
            response.put("filePath", savedPath);
            response.put("originalName", originalFileName);
            response.put("tempFileName", uniqueFileName);
            response.put("uploadTime", new Date());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            System.err.println("Error uploading temp file: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(createErrorResponse("Temporary file upload failed: " + e.getMessage()));
        }
    }

    @PutMapping("/daks/{id}")
    public ResponseEntity<?> updateDak(@PathVariable Long id, @RequestBody DakTracking dakUpdates) {
        System.out.println("=== UPDATE DAK REQUEST ===");
        System.out.println("DAK ID: " + id);
        System.out.println("Updates: " + dakUpdates);
        
        try {
            Optional<DakTracking> existingDakOpt = dakRepository.findById(id);
            if (!existingDakOpt.isPresent()) {
                return ResponseEntity.notFound().build();
            }

            DakTracking existingDak = existingDakOpt.get();
            
            // Update fields
            if (dakUpdates.getOrgOrCorresp() != null) {
                existingDak.setOrgOrCorresp(dakUpdates.getOrgOrCorresp());
            }
            if (dakUpdates.getNomenclature() != null) {
                existingDak.setNomenclature(dakUpdates.getNomenclature());
            }
            if (dakUpdates.getRecDate() != null) {
                existingDak.setRecDate(dakUpdates.getRecDate());
            }
            if (dakUpdates.getDateOfComp() != null) {
                existingDak.setDateOfComp(dakUpdates.getDateOfComp());
            }
            if (dakUpdates.getDirectorRemarks() != null) {
                existingDak.setDirectorRemarks(dakUpdates.getDirectorRemarks());
            }
            
            // 🆕 ENHANCED: Handle actDateOfComp field update
            if (dakUpdates.getActDateOfComp() != null) {
                System.out.println("📅 Updating actDateOfComp to: " + dakUpdates.getActDateOfComp());
                existingDak.setActDateOfComp(dakUpdates.getActDateOfComp());
            }
            
            // Handle status update
            if (dakUpdates.getStatus() != null) {
                existingDak.setStatus(dakUpdates.getStatus());
            }
            
            // Handle other fields that might be updated
            if (dakUpdates.getIonLetterNo() != null) {
                existingDak.setIonLetterNo(dakUpdates.getIonLetterNo());
            }
            if (dakUpdates.getIonLetterDate() != null) {
                existingDak.setIonLetterDate(dakUpdates.getIonLetterDate());
            }
            if (dakUpdates.getModeOfReply() != null) {
                existingDak.setModeOfReply(dakUpdates.getModeOfReply());
            }
            if (dakUpdates.getRemarks() != null) {
                existingDak.setRemarks(dakUpdates.getRemarks());
            }
            if (dakUpdates.getResAttachmentPath() != null) {
                existingDak.setResAttachmentPath(dakUpdates.getResAttachmentPath());
            }

            // Handle file attachment updates
            if (dakUpdates.getDakAttachmentPath() != null) {
                existingDak.setDakAttachmentPath(dakUpdates.getDakAttachmentPath());
            }
            if (dakUpdates.getOriginalDakAttachmentName() != null) {
                existingDak.setOriginalDakAttachmentName(dakUpdates.getOriginalDakAttachmentName());
            }

            // Validate and set responsible officer if provided
            if (dakUpdates.getResponsibleOfficer() != null && dakUpdates.getResponsibleOfficer().getId() != null) {
                Optional<ScientistMaster> respOfficer = scientistRepository.findById(dakUpdates.getResponsibleOfficer().getId());
                if (!respOfficer.isPresent()) {
                    return ResponseEntity.badRequest()
                            .body(createErrorResponse("Invalid Responsible Officer ID: " + dakUpdates.getResponsibleOfficer().getId()));
                }
                existingDak.setResponsibleOfficer(respOfficer.get());
            }

            // Validate and set coordinator if provided
            if (dakUpdates.getCoordinator() != null && dakUpdates.getCoordinator().getId() != null) {
                Optional<ScientistMaster> coordinator = scientistRepository.findById(dakUpdates.getCoordinator().getId());
                if (!coordinator.isPresent()) {
                    return ResponseEntity.badRequest()
                            .body(createErrorResponse("Invalid Coordinator ID: " + dakUpdates.getCoordinator().getId()));
                }
                existingDak.setCoordinator(coordinator.get());
            }

            // Update last modified timestamp
            existingDak.setLastUpdatedDate(LocalDate.now());
            
            // Save the updated DAK
            DakTracking updatedDak = dakRepository.save(existingDak);

            // Handle other responsible officers if provided
            if (dakUpdates.getOtherResponsibleOfficers() != null) {
                // Remove existing other responsible officers
                otherResponsibleOfficerRepository.deleteByDakTracking(existingDak);
                
                // Add new other responsible officers
                Set<OtherResponsibleOfficer> newOfficers = new HashSet<>();
                for (OtherResponsibleOfficer officer : dakUpdates.getOtherResponsibleOfficers()) {
                    if (officer.getOfficer() != null && officer.getOfficer().getId() != null) {
                        Optional<ScientistMaster> scientistOpt = scientistRepository.findById(officer.getOfficer().getId());
                        if (scientistOpt.isPresent()) {
                            officer.setDakTracking(updatedDak);
                            officer.setOfficer(scientistOpt.get());
                            OtherResponsibleOfficer savedOfficer = otherResponsibleOfficerRepository.save(officer);
                            newOfficers.add(savedOfficer);
                        }
                    }
                }
                updatedDak.setOtherResponsibleOfficers(newOfficers);
            }

            System.out.println("✅ DAK updated successfully:");
            System.out.println("  - DAK ID: " + updatedDak.getDakId());
            System.out.println("  - Status: " + updatedDak.getStatus());
            System.out.println("  - ActDateOfComp: " + updatedDak.getActDateOfComp());
            System.out.println("  - Last Updated: " + updatedDak.getLastUpdatedDate());

            return ResponseEntity.ok(updatedDak);
            
        } catch (Exception e) {
            System.err.println("Error updating DAK: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(createErrorResponse("DAK update failed: " + e.getMessage()));
        }
    }

    // 🆕 NEW ENDPOINT: Update DAK with file upload
// ✅ NEW ENDPOINT: Update DAK with file upload
@PutMapping("/daks/{id}/with-file")
public ResponseEntity<?> updateDakWithFile(
        @PathVariable Long id,
        @RequestParam("dakData") String dakDataJson,
        @RequestParam(value = "responseFile", required = false) MultipartFile responseFile) {
    
    System.out.println("=== UPDATE DAK WITH FILE ===");
    System.out.println("DAK ID: " + id);
    System.out.println("Response File: " + (responseFile != null ? responseFile.getOriginalFilename() : "None"));
    System.out.println("DAK Data: " + dakDataJson);
    
    try {
        Optional<DakTracking> existingDakOpt = dakRepository.findById(id);
        if (!existingDakOpt.isPresent()) {
            return ResponseEntity.notFound().build();
        }

        DakTracking existingDak = existingDakOpt.get();

        // Parse DAK updates from JSON
        ObjectMapper mapper = new ObjectMapper();
        mapper.registerModule(new JavaTimeModule());
        DakTracking dakUpdates = mapper.readValue(dakDataJson, DakTracking.class);
        
        System.out.println("Parsed DAK updates: " + dakUpdates);

        // Update basic fields
        if (dakUpdates.getOrgOrCorresp() != null) {
            existingDak.setOrgOrCorresp(dakUpdates.getOrgOrCorresp());
        }
        if (dakUpdates.getNomenclature() != null) {
            existingDak.setNomenclature(dakUpdates.getNomenclature());
        }
        if (dakUpdates.getRecDate() != null) {
            existingDak.setRecDate(dakUpdates.getRecDate());
        }
        if (dakUpdates.getDateOfComp() != null) {
            existingDak.setDateOfComp(dakUpdates.getDateOfComp());
        }
        if (dakUpdates.getDirectorRemarks() != null) {
            existingDak.setDirectorRemarks(dakUpdates.getDirectorRemarks());
        }
        
        // Handle status update
        if (dakUpdates.getStatus() != null) {
            existingDak.setStatus(dakUpdates.getStatus());
        }
        
        // Handle actDateOfComp
        if (dakUpdates.getActDateOfComp() != null) {
            System.out.println("📅 Updating actDateOfComp to: " + dakUpdates.getActDateOfComp());
            existingDak.setActDateOfComp(dakUpdates.getActDateOfComp());
        }

        // ✅✅✅ ADD THESE MISSING FIELD UPDATES ✅✅✅
        if (dakUpdates.getIonLetterNo() != null) {
            System.out.println("📝 Updating ionLetterNo to: " + dakUpdates.getIonLetterNo());
            existingDak.setIonLetterNo(dakUpdates.getIonLetterNo());
        }

        if (dakUpdates.getIonLetterDate() != null) {
            System.out.println("📅 Updating ionLetterDate to: " + dakUpdates.getIonLetterDate());
            existingDak.setIonLetterDate(dakUpdates.getIonLetterDate());
        }

        if (dakUpdates.getModeOfReply() != null) {
            System.out.println("📧 Updating modeOfReply to: " + dakUpdates.getModeOfReply());
            existingDak.setModeOfReply(dakUpdates.getModeOfReply());
        }

        if (dakUpdates.getRemarks() != null) {
            System.out.println("💬 Updating remarks to: " + dakUpdates.getRemarks());
            existingDak.setRemarks(dakUpdates.getRemarks());
        }
        // ✅✅✅ END OF NEW FIELDS ✅✅✅

        // ✅ Handle response file upload with UNIQUE FILENAME
        if (responseFile != null && !responseFile.isEmpty()) {
            if (!isValidFile(responseFile)) {
                return ResponseEntity.badRequest()
                        .body(createErrorResponse("Invalid response file. Please check file type and size limits."));
            }

            // Generate unique filename (handles duplicates with (1), (2), etc.)
            String uniqueFileName = dakDirectorService.generateUniqueFileName(
                responseFile.getOriginalFilename(), 
                "2025/11"
            );
            
            String responseFilePath = "2025/11/" + uniqueFileName;
            String savedResponsePath = saveFileToUniversalStorage(responseFile, responseFilePath);
            
            existingDak.setResAttachmentPath(savedResponsePath);
            existingDak.setOriginalResAttachmentName(responseFile.getOriginalFilename());
            
            System.out.println("✅ Response file saved with unique name: " + uniqueFileName);
        }

        // Validate and set responsible officer if provided
        if (dakUpdates.getResponsibleOfficer() != null && dakUpdates.getResponsibleOfficer().getId() != null) {
            Optional<ScientistMaster> respOfficer = scientistRepository.findById(dakUpdates.getResponsibleOfficer().getId());
            if (!respOfficer.isPresent()) {
                return ResponseEntity.badRequest()
                        .body(createErrorResponse("Invalid Responsible Officer ID: " + dakUpdates.getResponsibleOfficer().getId()));
            }
            existingDak.setResponsibleOfficer(respOfficer.get());
        }

        // Validate and set coordinator if provided
        if (dakUpdates.getCoordinator() != null && dakUpdates.getCoordinator().getId() != null) {
            Optional<ScientistMaster> coordinator = scientistRepository.findById(dakUpdates.getCoordinator().getId());
            if (!coordinator.isPresent()) {
                return ResponseEntity.badRequest()
                        .body(createErrorResponse("Invalid Coordinator ID: " + dakUpdates.getCoordinator().getId()));
            }
            existingDak.setCoordinator(coordinator.get());
        }

        // Update last modified timestamp
        existingDak.setLastUpdatedDate(LocalDate.now());
        
        // Save the updated DAK
        DakTracking updatedDak = dakRepository.save(existingDak);

        // Handle other responsible officers if provided
        if (dakUpdates.getOtherResponsibleOfficers() != null && !dakUpdates.getOtherResponsibleOfficers().isEmpty()) {
            existingDak.getOtherResponsibleOfficers().clear();

            Set<OtherResponsibleOfficer> newOfficers = new HashSet<>();
            for (OtherResponsibleOfficer officer : dakUpdates.getOtherResponsibleOfficers()) {
                if (officer.getOfficer() != null && officer.getOfficer().getId() != null) {
                    Optional<ScientistMaster> scientistOpt = scientistRepository.findById(officer.getOfficer().getId());
                    if (scientistOpt.isPresent()) {
                        officer.setId(null);
                        officer.setDakTracking(existingDak);
                        officer.setOfficer(scientistOpt.get());
                        newOfficers.add(officer);
                    }
                }
            }

            existingDak.getOtherResponsibleOfficers().addAll(newOfficers);
            System.out.println("✅ Updated Other Responsible Officers count: " + newOfficers.size());
        } else {
            System.out.println("🛡 Preserving existing other responsible officers (no changes sent).");
        }

        // Save once more if officers were updated
        updatedDak = dakRepository.save(existingDak);

        System.out.println("✅ DAK updated with file successfully:");
        System.out.println("  - DAK ID: " + updatedDak.getDakId());
        System.out.println("  - Status: " + updatedDak.getStatus());
        System.out.println("  - ION Letter No: " + updatedDak.getIonLetterNo());
        System.out.println("  - Mode of Reply: " + updatedDak.getModeOfReply());
        System.out.println("  - Remarks: " + updatedDak.getRemarks());
        System.out.println("  - Response File: " + (responseFile != null ? responseFile.getOriginalFilename() : "None"));

        return ResponseEntity.ok(updatedDak);
        
    } catch (Exception e) {
        System.err.println("Error updating DAK with file: " + e.getMessage());
        e.printStackTrace();
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(createErrorResponse("DAK update with file failed: " + e.getMessage()));
    }
}

@PutMapping("/daks/{id}/update-attachment")
public ResponseEntity<?> updateDakAttachment(
        @PathVariable Long id,
        @RequestParam("file") MultipartFile file) {

    System.out.println("=== UPDATE DAK ATTACHMENT ===");
    System.out.println("DAK ID: " + id);
    System.out.println("File: " + file.getOriginalFilename());

    try {
        Optional<DakTracking> dakOpt = dakRepository.findById(id);
        if (!dakOpt.isPresent()) {
            return ResponseEntity.notFound().build();
        }

        DakTracking dak = dakOpt.get();

        // Validate file
        if (!isValidFile(file)) {
            return ResponseEntity.badRequest()
                    .body(createErrorResponse("Invalid file. Please check file type and size limits."));
        }

        // Delete old file (if exists)
        if (dak.getDakAttachmentPath() != null) {
            try {
                Path oldPath = Paths.get(fileStoragePath).resolve(dak.getDakAttachmentPath()).normalize();
                Files.deleteIfExists(oldPath);
                System.out.println("🗑 Deleted old attachment: " + oldPath);
            } catch (Exception ex) {
                System.out.println("⚠ Failed to delete old attachment: " + ex.getMessage());
            }
        }

        // Save new file
        String uniqueName = dakDirectorService.generateUniqueFileName(
                file.getOriginalFilename(),
                LocalDate.now().getYear() + "/" + String.format("%02d", LocalDate.now().getMonthValue())
        );

        String saveDir = LocalDate.now().getYear() + "/" +
                String.format("%02d", LocalDate.now().getMonthValue()) + "/" + uniqueName;

        String savedPath = saveFileToUniversalStorage(file, saveDir);

        // Update DB
        dak.setDakAttachmentPath(savedPath);
        dak.setOriginalDakAttachmentName(file.getOriginalFilename());
        dak.setLastUpdatedDate(LocalDate.now());

        dakRepository.save(dak);

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Attachment updated successfully");
        response.put("dakId", dak.getDakId());
        response.put("filePath", savedPath);
        response.put("fileName", file.getOriginalFilename());

        return ResponseEntity.ok(response);

    } catch (Exception e) {
        System.err.println("💥 Error updating attachment: " + e.getMessage());
        e.printStackTrace();
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(createErrorResponse("Attachment update failed: " + e.getMessage()));
    }
}

    // 🆕 NEW ENDPOINT: Link uploaded file to existing DAK
    @PutMapping("/daks/{id}/link-attachment")
    public ResponseEntity<?> linkAttachmentToDak(@PathVariable Long id, @RequestBody Map<String, String> attachmentInfo) {
        System.out.println("=== LINK ATTACHMENT TO DAK ===");
        System.out.println("DAK ID: " + id);
        System.out.println("Attachment Info: " + attachmentInfo);
        
        try {
            Optional<DakTracking> dakOpt = dakRepository.findById(id);
            if (!dakOpt.isPresent()) {
                return ResponseEntity.notFound().build();
            }
            
            DakTracking dak = dakOpt.get();
            
            String attachmentPath = attachmentInfo.get("dakAttachmentPath");
            String originalName = attachmentInfo.get("originalDakAttachmentName");
            
            if (attachmentPath != null) {
                dak.setDakAttachmentPath(attachmentPath);
            }
            if (originalName != null) {
                dak.setOriginalDakAttachmentName(originalName);
            }
            
            dak.setLastUpdatedDate(LocalDate.now());
            DakTracking updatedDak = dakRepository.save(dak);
            
            System.out.println("✅ Attachment linked to DAK successfully");
            
            Map<String, Object> response = new HashMap<>();
            response.put("message", "Attachment linked successfully");
            response.put("dakId", updatedDak.getDakId());
            response.put("attachmentPath", updatedDak.getDakAttachmentPath());
            response.put("originalName", updatedDak.getOriginalDakAttachmentName());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            System.err.println("Error linking attachment to DAK: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(createErrorResponse("Failed to link attachment: " + e.getMessage()));
        }
    }

    // ================================ FILE HANDLING UTILITIES ================================

    private boolean isValidFile(MultipartFile file) {
        if (file.isEmpty() || file.getSize() > MAX_FILE_SIZE) {
            System.out.println("❌ File validation failed: Size check");
            return false;
        }

        String fileName = file.getOriginalFilename();
        if (fileName == null) {
            System.out.println("❌ File validation failed: No filename");
            return false;
        }

        String lowerFileName = fileName.toLowerCase();
        boolean isValidType = Arrays.stream(ALLOWED_FILE_TYPES)
                .anyMatch(lowerFileName::endsWith);

        if (!isValidType) {
            System.out.println("❌ File validation failed: Invalid file type - " + fileName);
        }

        return isValidType;
    }

    private String generateUniversalFilePath(DakTracking dak, String originalFileName, String fileType) {
        // Create a universal file path structure
        LocalDate today = LocalDate.now();
        String year = String.valueOf(today.getYear());
        String month = String.format("%02d", today.getMonthValue());
        
        // Clean the original filename
        String cleanFileName = originalFileName.replaceAll("[^a-zA-Z0-9.-]", "_");
        
        // Generate unique filename with timestamp
        String timestamp = String.valueOf(System.currentTimeMillis());
        String fileExtension = "";
        int lastDotIndex = cleanFileName.lastIndexOf('.');
        if (lastDotIndex > 0) {
            fileExtension = cleanFileName.substring(lastDotIndex);
            cleanFileName = cleanFileName.substring(0, lastDotIndex);
        }
        
        String uniqueFileName = String.format("%s_%s_%s_%s%s", 
                cleanFileName, 
                dak.getDakNo() != null ? dak.getDakNo().replaceAll("[^a-zA-Z0-9]", "_") : "dak_" + dak.getDakId(),
                fileType,
                timestamp,
                fileExtension);
        
        return year + "/" + month + "/" + uniqueFileName;
    }

    private String saveFileToUniversalStorage(MultipartFile file, String relativePath) throws IOException {
        // Create the full directory path
        Path fullPath = Paths.get(fileStoragePath).resolve(relativePath);
        Path parentDir = fullPath.getParent();
        
        // Create directories if they don't exist
        if (!Files.exists(parentDir)) {
            Files.createDirectories(parentDir);
            System.out.println("📁 Created directory: " + parentDir.toAbsolutePath());
        }
        
        // Save the file
        Files.copy(file.getInputStream(), fullPath, StandardCopyOption.REPLACE_EXISTING);
        
        System.out.println("💾 File saved to: " + fullPath.toAbsolutePath());
        return relativePath;
    }

    // ================================ UTILITY METHODS ================================

    private Map<String, Object> createErrorResponse(String message) {
        Map<String, Object> errorResponse = new HashMap<>();
        errorResponse.put("error", message);
        errorResponse.put("timestamp", new Date());
        return errorResponse;
    }

    // ================================ ADDITIONAL ENDPOINTS ================================

    @GetMapping("/scientists")
    public ResponseEntity<List<ScientistMaster>> getAllScientists() {
        try {
            List<ScientistMaster> scientists = scientistRepository.findAll();
            return ResponseEntity.ok(scientists);
        } catch (Exception e) {
            System.err.println("Error fetching scientists: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
@GetMapping("/files/**")
public ResponseEntity<Resource> getFile(HttpServletRequest request,
    @RequestParam(required = false, name = "filename") String originalFilename) {
    try {
        // Extract relative path after "/files/"
        // Use this to decode full path:
        String fullPath = request.getRequestURI().split("/files/")[1];
        fullPath = URLDecoder.decode(fullPath, StandardCharsets.UTF_8);
        Path filePath = Paths.get(fileStoragePath).resolve(fullPath).normalize();

        if (!filePath.startsWith(Paths.get(fileStoragePath).normalize())) {
            return ResponseEntity.badRequest().build();
        }

        Resource resource = new UrlResource(filePath.toUri());
        if (!resource.exists() || !resource.isReadable()) {
            return ResponseEntity.notFound().build();
        }

        // Detect MIME type
        String contentType = Files.probeContentType(filePath);
        if (contentType == null) {
            contentType = "application/octet-stream";
        }

        // Always inline for PDF or images
        boolean viewInline = contentType.startsWith("application/pdf")
                || contentType.startsWith("image/")
                || contentType.startsWith("text/");

        String dispositionType = viewInline ? "inline" : "attachment";
        
        // Use original filename from query param if provided
        String downloadFilename = (originalFilename != null && !originalFilename.isEmpty()) 
            ? originalFilename 
            : filePath.getFileName().toString().replaceAll("[\\r\\n\"]", "_");

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        String.format("%s; filename=\"%s\"", dispositionType, downloadFilename))
                .body(resource);

    } catch (Exception e) {
        e.printStackTrace();
        return ResponseEntity.internalServerError().build();
    }
}
}
