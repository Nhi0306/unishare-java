package vn.hust.unishare.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.hust.unishare.domain.PasswordResetToken;
import vn.hust.unishare.domain.User;
import vn.hust.unishare.repo.PasswordResetTokenRepository;
import vn.hust.unishare.repo.UserRepository;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PasswordResetService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int CODE_TTL_MINUTES = 15;
    private static final int RESEND_COOLDOWN_SECONDS = 60;

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailService mailService;

    /**
     * Luôn trả về thông báo chung ở tầng API/Web, kể cả khi email không tồn tại.
     * Nhờ vậy người ngoài không dò được email nào đã đăng ký.
     */
    @Transactional
    public void requestCode(String rawEmail) {
        String email = normalizeEmail(rawEmail);
        Optional<User> userOptional = userRepository.findByEmail(email);

        if (!userOptional.isPresent()) {
            return;
        }

        User user = userOptional.get();
        Instant now = Instant.now();

        Optional<PasswordResetToken> latest =
                tokenRepository.findFirstByUserIdOrderByCreatedAtDesc(user.getId());

        if (latest.isPresent()) {
            PasswordResetToken token = latest.get();
            boolean recentlyCreated = token.getCreatedAt() != null
                    && token.getCreatedAt().isAfter(now.minusSeconds(RESEND_COOLDOWN_SECONDS));

            if (recentlyCreated && !token.isUsed() && !token.isExpired()) {
                // Chống spam: gửi lại trong 60 giây thì không tạo mã mới.
                return;
            }
        }

        tokenRepository.invalidateAllForUser(user.getId(), now);

        String code = String.format(Locale.ROOT, "%06d", RANDOM.nextInt(1_000_000));

        PasswordResetToken token = new PasswordResetToken();
        token.setUser(user);
        token.setCodeHash(passwordEncoder.encode(code));
        token.setExpiresAt(now.plus(Duration.ofMinutes(CODE_TTL_MINUTES)));
        token.setAttempts(0);
        tokenRepository.save(token);

        mailService.sendPasswordResetCode(user, code);
    }

    @Transactional(noRollbackFor = ValidationException.class)
    public void reset(String rawEmail, String rawCode, String rawPassword, String rawConfirmation) {
        String email = normalizeEmail(rawEmail);
        String code = rawCode == null ? "" : rawCode.trim();

        validatePassword(rawPassword, rawConfirmation);

        if (!code.matches("\\d{6}")) {
            throw invalidCode();
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(PasswordResetService::invalidCode);

        PasswordResetToken token = tokenRepository
                .findFirstByUserIdAndUsedAtIsNullOrderByCreatedAtDesc(user.getId())
                .orElseThrow(PasswordResetService::invalidCode);

        if (token.isUsed() || token.isExpired()) {
            throw invalidCode();
        }

        if (token.isLocked()) {
            throw new ValidationException("code",
                    "Mã xác nhận đã bị khóa do nhập sai quá nhiều lần. Vui lòng yêu cầu mã mới.");
        }

        if (!passwordEncoder.matches(code, token.getCodeHash())) {
            token.setAttempts(token.getAttempts() + 1);
            tokenRepository.save(token);
            throw invalidCode();
        }

        user.setPassword(passwordEncoder.encode(rawPassword));
        // Buộc app/web đang đăng nhập phải đăng nhập lại bằng mật khẩu mới.
        user.setApiToken(null);
        userRepository.save(user);

        token.setUsedAt(Instant.now());
        tokenRepository.save(token);
        tokenRepository.invalidateAllForUser(user.getId(), Instant.now());
    }

    private void validatePassword(String password, String confirmation) {
        if (password == null || password.length() < 8) {
            throw new ValidationException("password", "Mật khẩu phải có ít nhất 8 ký tự.");
        }

        if (password.length() > 72) {
            throw new ValidationException("password", "Mật khẩu không được vượt quá 72 ký tự.");
        }

        if (confirmation == null || !password.equals(confirmation)) {
            throw new ValidationException("password_confirmation",
                    "Mật khẩu xác nhận không khớp.");
        }
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private static ValidationException invalidCode() {
        return new ValidationException("code",
                "Mã xác nhận không hợp lệ hoặc đã hết hạn.");
    }
}
