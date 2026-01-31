package com.example.dak.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.example.dak.entity.DnetSnapView;


@Repository
public interface DnetSnapViewRepository extends JpaRepository<DnetSnapView, String> {
	
	
	@Query(value = "select * from v_dnetsnapview where f_vc2desig like '%SC%'",nativeQuery = true)
	List<DnetSnapView> getAllScientist();

}
