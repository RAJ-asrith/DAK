package com.example.dak.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.dak.entity.DnetSnapView;
import com.example.dak.repository.DnetSnapViewRepository;

import oracle.security.o3logon.a;

@Service
public class DnetSnapViewService {
	
	@Autowired
	private DnetSnapViewRepository dnetSnapViewRepository;

	public List<DnetSnapView> getPers() {
		
		List<DnetSnapView> a=dnetSnapViewRepository.findAll();
		
		
		return a;
		
	}

	public List<DnetSnapView> getScientist() {
		// TODO Auto-generated method stub
		return dnetSnapViewRepository.getAllScientist();
	}
}
