package com.example.dak.repository;

import com.example.dak.entity.DakMetadata;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DakMetadataRepository extends JpaRepository<DakMetadata, Long> {
}
