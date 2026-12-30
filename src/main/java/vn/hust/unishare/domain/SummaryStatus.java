package vn.hust.unishare.domain;

import java.util.Locale;

/** Trang thai tao tom tat AI cho tai lieu. */
public enum SummaryStatus {
    NONE("Chưa tóm tắt"),
    QUEUED("Đang xếp hàng"),
    PROCESSING("Đang tóm tắt"),
    READY("Sẵn sàng"),
    FAILED("Lỗi tóm tắt"),
    NO_TEXT("Không đủ chữ");

    private final String label;

    SummaryStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public String getCode() {
        return name().toLowerCase(Locale.ROOT);
    }
}
