package com.example.dak.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.dak.entity.DakDirector;
@Repository
public interface DakDirectorRepository extends JpaRepository<DakDirector, Long> {
	//@Query("SELECT * FROM DakDirector  WHERE rec_date = :date")
	@Query(value = "SELECT * FROM dak_director  WHERE rec_date = :rec_date ", nativeQuery = true)
	List<DakDirector> findByrec_date(String rec_date);


//    @Query("SELECT d.subject AS subject, d.recFrom AS recFrom, d.letterNo AS letterNo, d.letterDate AS letterDate " +
//           "FROM Dak_Director d WHERE d.letterDate = :date")
//    List<DakDirector> findByLetterDate(@Param("date") LocalDate date);
	
	
//	@Query("SELECT d FROM dak_director d WHERE d.rec_date = :date")
//    List findByLetterDate(@Param("date") LocalDate date);
	
}
