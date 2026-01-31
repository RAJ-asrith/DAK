package com.example.dak.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;


import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Date;


@Entity
@Table(name = "dak_director")

@AllArgsConstructor
@NoArgsConstructor
public class DakDirector {
	

	
	

	public Date getRecDate() {
//		String [] temp45=recDate.toString().split(" ");
//		String [] temp=temp45[0].split("-");
//		String temp44=temp[0].substring(2,4)+"-"+temp[1]+"-"+"20"+temp[2];
//		recDate=temp44;
//		System.err.println(recDate);
//		DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
//        LocalDate date = LocalDate.parse(recDate, formatter);
//		return date;
		return recDate;
	}
	public void setRecDate(Date finalRecDate) {
		this.recDate = finalRecDate;
	}
	public String getSubject() {
		return subject;
	}
	public void setSubject(String subject) {
		this.subject = subject;
	}
	public String getRecFrom() {
		
		return recFrom;
	}
	public void setRecFrom(String recFrom) {
		this.recFrom = recFrom;
	}
	public String getLetterNo() {
		return letterNo;
	}
	public void setLetterNo(String letterNo) {
		this.letterNo = letterNo;
	}
	public LocalDate getLetterDate() {
		return letterDate;
	}
	public void setLetterDate(LocalDate letterDate) {
		this.letterDate = letterDate;
	}
	public String getMarkedTo() {
		return markedTo;
	}
	public void setMarkedTo(String markedTo) {
		this.markedTo = markedTo;
	}
	public String getRemarks() {
		return remarks;
	}
	public void setRemarks(String remarks) {
		this.remarks = remarks;
	}
	public LocalDate getEntryDate() {
		return entryDate;
	}
	public void setEntryDate(LocalDate entryDate) {
		this.entryDate = entryDate;
	}
		@Id
	    
	    private Long slno;
		
	    public Long getSlno() {
			return slno;
		}
		public void setSlno(Long slno) {
			this.slno = slno;
		}
		@Column(name = "REC_DATE")
	    private Date recDate;
	    

	    private String subject;

	    @Column(name = "REC_FROM")
	    private String recFrom;

	    @Column(name = "LETTERNO")
	    private String letterNo;

	    @Column(name = "LETTER_DATE")
	    private LocalDate letterDate;
	    
	    @Column(name = "MARKED_TO")
	    private String markedTo;
	    
	    private String remarks;
	    @Column(name = "ENTRY_DATE")
	    private LocalDate entryDate;

	    // Getters and Setters
	
}
