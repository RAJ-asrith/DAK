package com.example.dak.repository;

import com.example.dak.entity.DakTracking;
import com.example.dak.entity.OtherResponsibleOfficer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface OtherResponsibleOfficerRepository extends JpaRepository<OtherResponsibleOfficer, Long> {

    // 🔧 EXISTING: Delete all other responsible officers linked to this DAK by DAK ID
    @Transactional
    @Modifying
    void deleteAllByDakTracking_DakId(Long dakId);

    // 🆕 REQUIRED: Delete by DakTracking entity (needed by your controller)
    @Transactional
    @Modifying
    void deleteByDakTracking(DakTracking dakTracking);

    // 🆕 ENHANCED: Find all officers by DakTracking entity
    List<OtherResponsibleOfficer> findByDakTracking(DakTracking dakTracking);

    // 🆕 ENHANCED: Find all officers by DAK ID
    List<OtherResponsibleOfficer> findByDakTracking_DakId(Long dakId);

    // 🆕 ENHANCED: Find officers by scientist/officer ID
    @Query("SELECT oro FROM OtherResponsibleOfficer oro WHERE oro.officer.id = :officerId")
    List<OtherResponsibleOfficer> findByOfficerId(@Param("officerId") Long officerId);

    // 🆕 ENHANCED: Find officers by scientist ID and active DAKs only
    @Query("SELECT oro FROM OtherResponsibleOfficer oro WHERE oro.officer.id = :officerId AND (oro.dakTracking.deleteFlag = 'N' OR oro.dakTracking.deleteFlag IS NULL)")
    List<OtherResponsibleOfficer> findByOfficerIdAndActiveDaks(@Param("officerId") Long officerId);

    // 🆕 ENHANCED: Count officers for a specific DAK
    long countByDakTracking_DakId(Long dakId);

    // 🆕 ENHANCED: Count officers for a specific scientist
    @Query("SELECT COUNT(oro) FROM OtherResponsibleOfficer oro WHERE oro.officer.id = :officerId")
    long countByOfficerId(@Param("officerId") Long officerId);

    // 🆕 ENHANCED: Check if officer exists for a DAK
    boolean existsByDakTracking_DakIdAndOfficer_Id(Long dakId, Long officerId);

    // 🆕 ENHANCED: Delete specific officer from specific DAK
    @Transactional
    @Modifying
    void deleteByDakTracking_DakIdAndOfficer_Id(Long dakId, Long officerId);

    // 🆕 ENHANCED: Find all officers for active DAKs only
    @Query("SELECT oro FROM OtherResponsibleOfficer oro WHERE oro.dakTracking.deleteFlag = 'N' OR oro.dakTracking.deleteFlag IS NULL")
    List<OtherResponsibleOfficer> findAllForActiveDaks();

    // 🆕 ENHANCED: Find officers by DAK status
    @Query("SELECT oro FROM OtherResponsibleOfficer oro WHERE oro.dakTracking.status = :status")
    List<OtherResponsibleOfficer> findByDakStatus(@Param("status") String status);

    // 🆕 ENHANCED: Find officers by DAK status and active DAKs only
    @Query("SELECT oro FROM OtherResponsibleOfficer oro WHERE oro.dakTracking.status = :status AND (oro.dakTracking.deleteFlag = 'N' OR oro.dakTracking.deleteFlag IS NULL)")
    List<OtherResponsibleOfficer> findByDakStatusAndActiveDaks(@Param("status") String status);

    // 🆕 ENHANCED: Clean up orphaned records (officers without valid DAK)
    @Transactional
    @Modifying
    @Query("DELETE FROM OtherResponsibleOfficer oro WHERE oro.dakTracking IS NULL")
    void deleteOrphanedOfficers();

    // 🆕 ENHANCED: Clean up officers for soft-deleted DAKs
    @Transactional
    @Modifying
    @Query("DELETE FROM OtherResponsibleOfficer oro WHERE oro.dakTracking.deleteFlag = 'Y'")
    void deleteOfficersForDeletedDaks();

    // 🆕 UTILITY: Get all DAK IDs that have other responsible officers
    @Query("SELECT DISTINCT oro.dakTracking.dakId FROM OtherResponsibleOfficer oro WHERE oro.dakTracking.deleteFlag = 'N' OR oro.dakTracking.deleteFlag IS NULL")
    List<Long> findAllDakIdsWithOtherOfficers();

    // 🆕 UTILITY: Get officer count per DAK
    @Query("SELECT oro.dakTracking.dakId, COUNT(oro) FROM OtherResponsibleOfficer oro WHERE oro.dakTracking.deleteFlag = 'N' OR oro.dakTracking.deleteFlag IS NULL GROUP BY oro.dakTracking.dakId")
    List<Object[]> getOfficerCountPerDak();
}
