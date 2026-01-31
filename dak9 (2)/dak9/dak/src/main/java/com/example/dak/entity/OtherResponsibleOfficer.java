package com.example.dak.entity;

import jakarta.persistence.*;

import com.fasterxml.jackson.annotation.JsonBackReference;

/**
 * Entity class representing additional officers responsible for a DAK task.
 */
@Entity
@Table(name = "OTHER_RESPONSIBLE_OFFICERS")
public class OtherResponsibleOfficer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // Works only if Oracle supports IDENTITY
    @Column(name = "ID")
    private Long id;

    /**
     * Many other officers can belong to one DAK record.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "TASK_ID", nullable = false)
    @JsonBackReference // Prevents infinite recursion during JSON serialization
    private DakTracking dakTracking;

    /**
     * One officer (from ScientistMaster) is linked per record.
     */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "OFFICER_ID", nullable = false)
    private ScientistMaster officer;

    // ----- Constructors -----

    public OtherResponsibleOfficer() {
    }

    public OtherResponsibleOfficer(DakTracking dakTracking, ScientistMaster officer) {
        this.dakTracking = dakTracking;
        this.officer = officer;
    }

    // ----- Getters and Setters -----

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public DakTracking getDakTracking() {
        return dakTracking;
    }

    public void setDakTracking(DakTracking dakTracking) {
        this.dakTracking = dakTracking;
    }

    public ScientistMaster getOfficer() {
        return officer;
    }

    public void setOfficer(ScientistMaster officer) {
        this.officer = officer;
    }

    // ----- toString (for logging/debugging) -----
    @Override
    public String toString() {
        return "OtherResponsibleOfficer{" +
                "id=" + id +
                ", officer=" + (officer != null ? officer.getName() : "null") +
                '}';
    }
}
