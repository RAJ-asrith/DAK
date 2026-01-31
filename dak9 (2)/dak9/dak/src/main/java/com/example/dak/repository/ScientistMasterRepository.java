package com.example.dak.repository;

import com.example.dak.entity.ScientistMaster;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ScientistMasterRepository extends JpaRepository<ScientistMaster, Long> {
}
