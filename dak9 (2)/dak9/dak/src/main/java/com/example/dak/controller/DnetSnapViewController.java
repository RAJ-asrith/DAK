package com.example.dak.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.dak.entity.DnetSnapView;
import com.example.dak.service.DnetSnapViewService;



@RestController
@RequestMapping("/pers")
@CrossOrigin(origins = "http://localhost:5173")
public class DnetSnapViewController {

	@Autowired
	private DnetSnapViewService dnetSnapViewService;
	
	@GetMapping
	private  List<DnetSnapView> getScientist() {
		return dnetSnapViewService.getScientist();
		
	}
}
