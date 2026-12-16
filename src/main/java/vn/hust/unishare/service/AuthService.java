package vn.hust.unishare.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.hust.unishare.domain.Role;
import vn.hust.unishare.domain.User;
import vn.hust.unishare.repo.UserRepository;

import java.security.SecureRandom;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public User register(String name, String email, String rawPassword) {
        String normalizedEmail = email == null ? "" : email.trim().toLowerCase();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ValidationException("email", "Email này đã được sử dụng.");
        }

        User user = new User();
        user.setName(name == null ? "" : name.trim());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole(Role.STUDENT);

        return userRepository.save(user);
    }

    @Transactional
    public User login(String email, String rawPassword) {
        User user = userRepository.findByEmail(email == null ? "" : email.trim().toLowerCase())
                .orElse(null);

        if (user == null || !passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new ValidationException("email", "Email hoặc mật khẩu không chính xác.");
        }

        return user;
    }

    /**
     * Moi tai khoan chi co mot token tai mot thoi diem: dang nhap lai se
     * vo hieu hoa token cu (giong API Laravel ban dau).
     */
    @Transactional
    public String issueToken(User user) {
        String token = randomToken();
        user.setApiToken(token);
        userRepository.save(user);
        return token;
    }

    @Transactional
    public void revokeToken(User user) {
        user.setApiToken(null);
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public User findByToken(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }

        return userRepository.findByApiToken(token).orElse(null);
    }

    private String randomToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);

        StringBuilder token = new StringBuilder(64);
        for (byte value : bytes) {
            token.append(String.format("%02x", value));
        }

        return token.toString();
    }
}
