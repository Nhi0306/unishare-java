package vn.hust.unishare.domain;

/**
 * Trang thai kiem duyet dung chung cho tai lieu va yeu cau tim tai lieu.
 * Chi mot ban ghi o trang thai PENDING moi co the duoc duyet / tu choi.
 */
public enum ReviewStatus {
    PENDING,
    APPROVED,
    REJECTED;

    public String label() {
        return name().toLowerCase();
    }
}
