package com.example.dak.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.dak.entity.DakDirector;
import com.example.dak.service.DakDirectorService;

@RestController
@RequestMapping("/dakdir")
@CrossOrigin(origins = "http://localhost:5173")
public class DakDirectorController {

    @Autowired
    private DakDirectorService dakDirectorService;

    // ✅ Existing endpoint to get all directors
    @GetMapping
    public List<DakDirector> getDakDirectors() {
        return dakDirectorService.getDirector();
    }
    
    @GetMapping("/get1/{rec_date}")
	   public List<DakDirector> getAllmessList(@PathVariable String rec_date){
	 		return dakDirectorService.getAllmessList(rec_date);
	   	
	   }
//    @GetMapping("/{date}")
//    public List<DakDirector> getByDate(LocalDate date) {
//        return dakDirectorService.getDateDirector(date);
//    }

    // ✅ (Optional) — Uncomment if you later want to filter by date
    /*
    @GetMapping("/fields")
    public List<DakDirector> getDakFieldsByDate(@RequestParam("date") String date) {
        LocalDate parsedDate = LocalDate.parse(date); // format: YYYY-MM-DD
        return dakDirectorService.getDakFieldsByDate(parsedDate);
    }
    */
}
