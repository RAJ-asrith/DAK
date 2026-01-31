package com.example.dak.repository;

import com.example.dak.entity.DakTracking;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DakTrackingRepository extends JpaRepository<DakTracking, Long> {

    // 🔧 EXISTING: Find all active DAKs with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d WHERE d.deleteFlag = 'N' OR d.deleteFlag IS NULL")
    List<DakTracking> findAllActive();

    // 🔧 EXISTING: Find by ID with full relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT d FROM DakTracking d WHERE d.dakId = :id")
    DakTracking findWithRelationsById(@Param("id") Long id);

    // 🆕 NEW: Find all soft deleted DAKs with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d WHERE d.deleteFlag = 'Y'")
    List<DakTracking> findAllDeleted();

    // 🆕 NEW: Find active DAK by ID with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT d FROM DakTracking d WHERE d.dakId = :dakId AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    Optional<DakTracking> findActiveDakById(@Param("dakId") Long dakId);

    // 🆕 NEW: Find deleted DAK by ID with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT d FROM DakTracking d WHERE d.dakId = :dakId AND d.deleteFlag = 'Y'")
    Optional<DakTracking> findDeletedDakById(@Param("dakId") Long dakId);

    // 🆕 NEW: Count active DAKs
    @Query("SELECT COUNT(d) FROM DakTracking d WHERE d.deleteFlag = 'N' OR d.deleteFlag IS NULL")
    long countActiveDaks();

    // 🆕 NEW: Count deleted DAKs
    @Query("SELECT COUNT(d) FROM DakTracking d WHERE d.deleteFlag = 'Y'")
    long countDeletedDaks();

    // 🆕 NEW: Find DAKs by status (only active ones) with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d WHERE d.status = :status AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    List<DakTracking> findByStatusAndActive(@Param("status") String status);

    // 🆕 NEW: Find DAKs by responsible officer (only active ones) with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d WHERE d.responsibleOfficer.id = :officerId AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    List<DakTracking> findByResponsibleOfficerAndActive(@Param("officerId") Long officerId);

    // 🆕 NEW: Find DAKs by coordinator (only active ones) with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d WHERE d.coordinator.id = :coordinatorId AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    List<DakTracking> findByCoordinatorAndActive(@Param("coordinatorId") Long coordinatorId);

    // 🆕 NEW: Find DAKs by monitoring officer (only active ones) with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d JOIN d.otherResponsibleOfficers oro WHERE oro.officer.id = :officerId AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    List<DakTracking> findByMonitoringOfficerAndActive(@Param("officerId") Long officerId);

    // 🆕 NEW: Find DAKs by DAK number (only active ones) with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT d FROM DakTracking d WHERE d.dakNo = :dakNo AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    Optional<DakTracking> findByDakNoAndActive(@Param("dakNo") String dakNo);

    // 🆕 NEW: Find DAKs by nomenclature search (only active ones) with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d WHERE LOWER(d.nomenclature) LIKE LOWER(CONCAT('%', :nomenclature, '%')) AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    List<DakTracking> findByNomenclatureContainingAndActive(@Param("nomenclature") String nomenclature);

    // 🆕 NEW: Find DAKs by organization/correspondence search (only active ones) with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d WHERE LOWER(d.orgOrCorresp) LIKE LOWER(CONCAT('%', :orgOrCorresp, '%')) AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    List<DakTracking> findByOrgOrCorrespContainingAndActive(@Param("orgOrCorresp") String orgOrCorresp);

    // 🆕 NEW: Find pending DAKs (only active ones) with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d WHERE LOWER(d.status) = 'pending' AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    List<DakTracking> findAllPendingAndActive();

    // 🆕 NEW: Find completed DAKs (only active ones) with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d WHERE LOWER(d.status) = 'completed' AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    List<DakTracking> findAllCompletedAndActive();

    // 🆕 NEW: Find DAKs with attachments (only active ones) with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d WHERE d.dakAttachmentPath IS NOT NULL AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    List<DakTracking> findAllWithAttachmentsAndActive();

    // 🆕 NEW: Find DAKs without attachments (only active ones) with relationships
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d WHERE d.dakAttachmentPath IS NULL AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    List<DakTracking> findAllWithoutAttachmentsAndActive();

    // 🆕 NEW: Find all DAKs (including deleted) - for admin purposes
    @EntityGraph(attributePaths = {
        "responsibleOfficer",
        "coordinator",
        "otherResponsibleOfficers",
        "otherResponsibleOfficers.officer"
    })
    @Query("SELECT DISTINCT d FROM DakTracking d")
    List<DakTracking> findAllIncludingDeleted();

    // 🆕 NEW: Check if DAK number exists (active only)
    @Query("SELECT COUNT(d) > 0 FROM DakTracking d WHERE d.dakNo = :dakNo AND (d.deleteFlag = 'N' OR d.deleteFlag IS NULL)")
    boolean existsByDakNoAndActive(@Param("dakNo") String dakNo);

    // 🆕 NEW: Check if DAK number exists (including deleted) - for preventing duplicates
    @Query("SELECT COUNT(d) > 0 FROM DakTracking d WHERE d.dakNo = :dakNo")
    boolean existsByDakNoIncludingDeleted(@Param("dakNo") String dakNo);

    // 🆕 NEW: Get statistics for dashboard
    @Query("SELECT " +
           "COUNT(CASE WHEN d.deleteFlag = 'N' OR d.deleteFlag IS NULL THEN 1 END) as active, " +
           "COUNT(CASE WHEN d.deleteFlag = 'Y' THEN 1 END) as deleted, " +
           "COUNT(CASE WHEN (d.deleteFlag = 'N' OR d.deleteFlag IS NULL) AND LOWER(d.status) = 'pending' THEN 1 END) as pending, " +
           "COUNT(CASE WHEN (d.deleteFlag = 'N' OR d.deleteFlag IS NULL) AND LOWER(d.status) = 'completed' THEN 1 END) as completed " +
           "FROM DakTracking d")
    Object[] getDakStatistics();

	int countByDakNoStartingWith(String prefix);
}
