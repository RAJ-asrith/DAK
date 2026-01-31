package com.example.dak.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Temporal;
import jakarta.persistence.TemporalType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.Date;

@Entity
@Table(name = "V_DNETSNAPVIEW")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DnetSnapView {

    @Id
    @Column(name = "F_CPERSNO", length = 6)
    private String persNo;

    @Column(name = "F_CDESTYPE", length = 1)
    private String desType;

    @Column(name = "F_CIDNO", length = 4)
    private String idNo;

    @Column(name = "F_VC2TITLE", length = 15)
    private String title;

    @Column(name = "F_VC2NAME", length = 50, nullable = false)
    private String name;

    @Column(name = "F_VC2DESIG", length = 15)
    private String designation;

    @Column(name = "F_VC2DTE", length = 15)
    private String dte;

    @Column(name = "F_VC2DIVISION", length = 15)
    private String division;

    @Column(name = "F_DTJNDRDL")
    private LocalDate joinDateDrdl;

    @Column(name = "F_DTPRESPOST")
    private LocalDate presentPostDate;

    @Column(name = "F_NBASIC")
    private Long basic;

    @Column(name = "F_VC2OFFPHNO", length = 20)
    private String officePhoneNo;

    @Column(name = "F_VC2EDQUAL", length = 20)
    private String educationalQualification;

    @Column(name = "F_VC2DISCIPLINE", length = 50)
    private String discipline;

    @Column(name = "F_CSEX", length = 1)
    private String sex;

    @Column(name = "F_VC2BLOODGRP", length = 5)
    private String bloodGroup;

    @Column(name = "F_VC2PRESADDR", length = 150)
    private String presentAddress;

    @Column(name = "F_VC2PRESRESPNO", length = 10)
    private String presentResPhoneNo;

    @Column(name = "F_VC2PERMADDR", length = 150)
    private String permanentAddress;

    @Column(name = "F_DTBIRTH")
    private LocalDate dateOfBirth;

    @Column(name = "F_CESTT", length = 4)
    private String establishment;
}
