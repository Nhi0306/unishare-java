package vn.hust.unishare.domain;

public enum Role {
    STUDENT,
    ADMIN;

    public String label() {
        return this == ADMIN ? "admin" : "student";
    }
}
