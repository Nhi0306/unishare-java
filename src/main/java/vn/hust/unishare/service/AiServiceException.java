package vn.hust.unishare.service;

/** Loi khi goi dich vu AI (OpenRouter). Thong diep an toan de hien thi cho admin. */
public class AiServiceException extends RuntimeException {

    public AiServiceException(String message) {
        super(message);
    }

    public AiServiceException(String message, Throwable cause) {
        super(message, cause);
    }
}
