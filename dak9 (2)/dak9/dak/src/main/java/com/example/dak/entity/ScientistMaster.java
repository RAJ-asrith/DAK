package com.example.dak.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "SCIENTISTS_MASTER")
public class ScientistMaster {

    @Id
//    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "scientist_seq")
    @SequenceGenerator(name = "scientist_seq", sequenceName = "ISEQ$$_75703", allocationSize = 1)
    @Column(name = "ID")
    private Long id;

    @Column(name = "NAME", length = 100)
    private String name;

    @Column(name = "DESIGNATION", length = 100)
    private String designation;

    // ✅ Add these manually
    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDesignation() {
        return designation;
    }

    // Optional setters (only if you need them elsewhere)
    public void setId(Long id) {
        this.id = id;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }
}
