package com.uit.scirs.report.dto;

public class AssignReportDTO {

    private Long departmentId;
    private Long staffId;
    private boolean staffIdProvided;

    @com.fasterxml.jackson.annotation.JsonIgnore
    public boolean isStaffIdProvided() {
        return staffIdProvided;
    }

    public Long getDepartmentId() {
        return departmentId;
    }

    public void setDepartmentId(Long departmentId) {
        this.departmentId = departmentId;
    }

    public Long getStaffId() {
        return staffId;
    }

    public void setStaffId(Long staffId) {
        this.staffId = staffId;
        this.staffIdProvided = true;
    }
}
