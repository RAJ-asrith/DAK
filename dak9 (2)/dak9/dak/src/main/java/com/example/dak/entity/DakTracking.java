package com.example.dak.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;


//dakdirector,daktracking,ccrs user,v_dnetsnapview

@Entity
@Table(name = "DAK_TRACKING")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class DakTracking {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "dak_seq")
    @SequenceGenerator(name = "dak_seq", sequenceName = "ISEQ$", allocationSize = 1)
    @Column(name = "DAK_ID")
    private Long dakId;

    @Column(name = "REC_DATE", nullable = false)
    private LocalDate recDate;

    @JsonProperty("orgOrCorresp")
    @Column(name = "ORG_OR_CORSP", length = 500, nullable = false)
    private String orgOrCorresp;

    @Column(name = "NOMENCLATURE", length = 1000)
    private String nomenclature;

//    @ManyToOne(fetch = FetchType.EAGER)
//    @JoinColumn(name = "RESP_OFFICER_ID")
//    private ScientistMaster responsibleOfficer;
//
//    @ManyToOne(fetch = FetchType.EAGER)
//    @JoinColumn(name = "CO_ORD_ID")
//    private ScientistMaster coordinator;
    
   @ManyToOne(fetch = FetchType.EAGER)
@JoinColumn(name = "RESP_OFFICER_ID")
private ScientistMaster responsibleOfficer;

@ManyToOne(fetch = FetchType.EAGER)
@JoinColumn(name = "CO_ORD_ID")
private ScientistMaster coordinator;

@OneToMany(
    mappedBy = "dakTracking",
    cascade = CascadeType.ALL,
    fetch = FetchType.LAZY,
    orphanRemoval = true
)
private Set<OtherResponsibleOfficer> otherResponsibleOfficers = new HashSet<>();

    @Column(name = "DATE_OF_COMP", nullable = false)
    private LocalDate dateOfComp;

    @Column(name = "ACT_DATE_OF_COMP")
    private LocalDate actDateOfComp;

    @Column(name = "STATUS", length = 50)
    private String status;

    @Column(name = "REMARKS", length = 4000)
    private String remarks;

    @Column(name = "DAK_NO", length = 100)
    private String dakNo;

    @Column(name = "DAK_INT", length = 50)
    private String dakInt;

    @Column(name = "MODE_OF_REPLY", length = 50)
    private String modeOfReply;

    @Column(name = "MODE_OF_RCV", length = 50)
    private String modeOfRcv;

    @Column(name = "RES_INT_DATE")
    private LocalDate resIntDate;

    @Column(name = "DIRECTOR_REMARKS", length = 4000)
    private String directorRemarks;

    @Column(name = "DAK_ATTACHMENT_PATH", length = 500)
    private String dakAttachmentPath;

    @Column(name = "RES_ATTACHMENT_PATH", length = 500)
    private String resAttachmentPath;

    @Column(name = "ION_LETTER_NO", length = 100)
    private String ionLetterNo;

    @Column(name = "ION_LETTER_DATE")
    private LocalDate ionLetterDate;

    @Column(name = "DAK_ENTRY_DATE", nullable = false)
    private LocalDate dakEntryDate;

    @Column(name = "CREATED_BY_SCIENTIST_ID")
    private Long createdByScientistId;

    @Column(name = "CREATED_DATE")
    private LocalDate createdDate;

    @Column(name = "LAST_UPDATED_BY_SCIENTIST_ID")
    private Long lastUpdatedByScientistId;

    @Column(name = "LAST_UPDATED_DATE")
    private LocalDate lastUpdatedDate;

    @Column(name = "DELETE_FLAG", length = 1)
    private String deleteFlag;

    @Column(name = "ORIGINAL_DAK_ATTACHMENT_NAME", length = 255)
    private String originalDakAttachmentName;

    @Column(name = "ORIGINAL_RES_ATTACHMENT_NAME", length = 255)
    private String originalResAttachmentName;

	public Long getDakId() {
		return dakId;
	}

	public void setDakId(Long dakId) {
		this.dakId = dakId;
	}

	public LocalDate getRecDate() {
		return recDate;
	}

	public void setRecDate(LocalDate recDate) {
		this.recDate = recDate;
	}

	public String getOrgOrCorresp() {
		return orgOrCorresp;
	}

	public void setOrgOrCorresp(String orgOrCorresp) {
		this.orgOrCorresp = orgOrCorresp;
	}

	public String getNomenclature() {
		return nomenclature;
	}

	public void setNomenclature(String nomenclature) {
		this.nomenclature = nomenclature;
	}

	public ScientistMaster getResponsibleOfficer() {
    return responsibleOfficer;
}

public void setResponsibleOfficer(ScientistMaster responsibleOfficer) {
    this.responsibleOfficer = responsibleOfficer;
}

public ScientistMaster getCoordinator() {
    return coordinator;
}

public void setCoordinator(ScientistMaster coordinator) {
    this.coordinator = coordinator;
}

public Set<OtherResponsibleOfficer> getOtherResponsibleOfficers() {
    return otherResponsibleOfficers;
}

public void setOtherResponsibleOfficers(Set<OtherResponsibleOfficer> otherResponsibleOfficers) {
    this.otherResponsibleOfficers = otherResponsibleOfficers;
}

	public LocalDate getDateOfComp() {
		return dateOfComp;
	}

	public void setDateOfComp(LocalDate dateOfComp) {
		this.dateOfComp = dateOfComp;
	}

	public LocalDate getActDateOfComp() {
		return actDateOfComp;
	}

	public void setActDateOfComp(LocalDate actDateOfComp) {
		this.actDateOfComp = actDateOfComp;
	}

	public String getStatus() {
		return status;
	}

	public void setStatus(String status) {
		this.status = status;
	}

	public String getRemarks() {
		return remarks;
	}

	public void setRemarks(String remarks) {
		this.remarks = remarks;
	}

	public String getDakNo() {
		return dakNo;
	}

	public void setDakNo(String dakNo) {
		this.dakNo = dakNo;
	}

	public String getDakInt() {
		return dakInt;
	}

	public void setDakInt(String dakInt) {
		this.dakInt = dakInt;
	}

	public String getModeOfReply() {
		return modeOfReply;
	}

	public void setModeOfReply(String modeOfReply) {
		this.modeOfReply = modeOfReply;
	}

	public String getModeOfRcv() {
		return modeOfRcv;
	}

	public void setModeOfRcv(String modeOfRcv) {
		this.modeOfRcv = modeOfRcv;
	}

	public LocalDate getResIntDate() {
		return resIntDate;
	}

	public void setResIntDate(LocalDate resIntDate) {
		this.resIntDate = resIntDate;
	}

	public String getDirectorRemarks() {
		return directorRemarks;
	}

	public void setDirectorRemarks(String directorRemarks) {
		this.directorRemarks = directorRemarks;
	}

	public String getDakAttachmentPath() {
		return dakAttachmentPath;
	}

	public void setDakAttachmentPath(String dakAttachmentPath) {
		this.dakAttachmentPath = dakAttachmentPath;
	}

	public String getResAttachmentPath() {
		return resAttachmentPath;
	}

	public void setResAttachmentPath(String resAttachmentPath) {
		this.resAttachmentPath = resAttachmentPath;
	}

	public String getIonLetterNo() {
		return ionLetterNo;
	}

	public void setIonLetterNo(String ionLetterNo) {
		this.ionLetterNo = ionLetterNo;
	}

	public LocalDate getIonLetterDate() {
		return ionLetterDate;
	}

	public void setIonLetterDate(LocalDate ionLetterDate) {
		this.ionLetterDate = ionLetterDate;
	}

	public LocalDate getDakEntryDate() {
		return dakEntryDate;
	}

	public void setDakEntryDate(LocalDate dakEntryDate) {
		this.dakEntryDate = dakEntryDate;
	}

	public Long getCreatedByScientistId() {
		return createdByScientistId;
	}

	public void setCreatedByScientistId(Long createdByScientistId) {
		this.createdByScientistId = createdByScientistId;
	}

	public LocalDate getCreatedDate() {
		return createdDate;
	}

	public void setCreatedDate(LocalDate createdDate) {
		this.createdDate = createdDate;
	}

	public Long getLastUpdatedByScientistId() {
		return lastUpdatedByScientistId;
	}

	public void setLastUpdatedByScientistId(Long lastUpdatedByScientistId) {
		this.lastUpdatedByScientistId = lastUpdatedByScientistId;
	}

	public LocalDate getLastUpdatedDate() {
		return lastUpdatedDate;
	}

	public void setLastUpdatedDate(LocalDate lastUpdatedDate) {
		this.lastUpdatedDate = lastUpdatedDate;
	}

	public String getDeleteFlag() {
		return deleteFlag;
	}

	public void setDeleteFlag(String deleteFlag) {
		this.deleteFlag = deleteFlag;
	}

	public String getOriginalDakAttachmentName() {
		return originalDakAttachmentName;
	}

	public void setOriginalDakAttachmentName(String originalDakAttachmentName) {
		this.originalDakAttachmentName = originalDakAttachmentName;
	}

	public String getOriginalResAttachmentName() {
		return originalResAttachmentName;
	}

	public void setOriginalResAttachmentName(String originalResAttachmentName) {
		this.originalResAttachmentName = originalResAttachmentName;
	}

	public DakTracking() {
		super();
		// TODO Auto-generated constructor stub
	}

//    @OneToMany(mappedBy = "dakTracking", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
//    @JsonIgnoreProperties({"dakTracking", "hibernateLazyInitializer", "handler"})
//    private Set<OtherResponsibleOfficer> otherResponsibleOfficers = new HashSet<>();

    // --------------------- CONSTRUCTORS ----------------------

}