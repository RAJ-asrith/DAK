package com.example.dak.entity;

import jakarta.persistence.*;
import java.util.Date;

import jakarta.persistence.Entity;

@Entity
@Table(name = "DAK_METADATA")
public class DakMetadata {

    @Id
    @Column(name = "DAK_ID")
    private Long dakId;

    @Column(name = "NOMENCLATURE")
    private String nomenclature;

    @Column(name = "ORG_OR_CORSP")
    private String orgOrCorsp;

    @Column(name = "REC_DATE")
    private Date recDate;

    // No-args constructor (required by JPA)
    public DakMetadata() {}

    // All-args constructor
    public DakMetadata(Long dakId, String nomenclature, String orgOrCorsp, Date recDate) {
        this.dakId = dakId;
        this.nomenclature = nomenclature;
        this.orgOrCorsp = orgOrCorsp;
        this.recDate = recDate;
    }

    // Getters and Setters
    public Long getDakId() {
        return dakId;
    }

    public void setDakId(Long dakId) {
        this.dakId = dakId;
    }

    public String getNomenclature() {
        return nomenclature;
    }

    public void setNomenclature(String nomenclature) {
        this.nomenclature = nomenclature;
    }

    public String getOrgOrCorsp() {
        return orgOrCorsp;
    }

    public void setOrgOrCorsp(String orgOrCorsp) {
        this.orgOrCorsp = orgOrCorsp;
    }

    public Date getRecDate() {
        return recDate;
    }

    public void setRecDate(Date recDate) {
        this.recDate = recDate;
    }

    @Override
    public String toString() {
        return "DakMetadata{" +
                "dakId=" + dakId +
                ", nomenclature='" + nomenclature + '\'' +
                ", orgOrCorsp='" + orgOrCorsp + '\'' +
                ", recDate=" + recDate +
                '}';
    }
}
