package vn.hust.unishare.service;

import lombok.Getter;

import java.util.Collections;
import java.util.Map;

/** Loi nghiep vu co the hien thi truc tiep cho nguoi dung (422). */
@Getter
public class ValidationException extends RuntimeException {

    private final Map<String, String> errors;

    public ValidationException(String field, String message) {
        super(message);
        this.errors = Collections.singletonMap(field, message);
    }

    public ValidationException(String message, Map<String, String> errors) {
        super(message);
        this.errors = errors;
    }
}
