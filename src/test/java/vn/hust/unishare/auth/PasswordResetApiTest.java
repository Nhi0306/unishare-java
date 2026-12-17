package vn.hust.unishare.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import vn.hust.unishare.domain.User;
import vn.hust.unishare.repo.PasswordResetTokenRepository;
import vn.hust.unishare.repo.UserRepository;
import vn.hust.unishare.service.MailService;

import java.util.LinkedHashMap;
import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:password_test;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE;LOCK_TIMEOUT=30000",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "unishare.storage.documents=target/test-storage-password",
        "spring.main.banner-mode=off",
        "logging.level.root=warn"
})
@AutoConfigureMockMvc
class PasswordResetApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordResetTokenRepository tokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockBean
    private MailService mailService;

    @BeforeEach
    void resetState() {
        tokenRepository.deleteAll();

        for (String email : new String[]{"student@unishare.test", "test@example.com"}) {
            User user = userRepository.findByEmail(email).orElseThrow();
            user.setPassword(passwordEncoder.encode("password"));
            user.setApiToken(null);
            userRepository.save(user);
        }

        clearInvocations(mailService);
    }

    @Test
    void forgotPasswordSendsCodeAndResetChangesPassword() throws Exception {
        mockMvc.perform(post("/api/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "student@unishare.test"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message", containsString("Nếu email tồn tại")));

        ArgumentCaptor<String> codeCaptor = ArgumentCaptor.forClass(String.class);
        verify(mailService).sendPasswordResetCode(any(User.class), codeCaptor.capture());

        String code = codeCaptor.getValue();
        assertTrue(code.matches("\\d{6}"));

        mockMvc.perform(post("/api/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of(
                                "email", "student@unishare.test",
                                "code", code,
                                "password", "newpassword123",
                                "password_confirmation", "newpassword123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message", containsString("thành công")));

        mockMvc.perform(post("/api/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of(
                                "email", "student@unishare.test",
                                "password", "newpassword123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists());

        mockMvc.perform(post("/api/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of(
                                "email", "student@unishare.test",
                                "password", "password"))))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void forgotPasswordDoesNotRevealUnknownEmail() throws Exception {
        mockMvc.perform(post("/api/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "khong-ton-tai@unishare.test"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message", containsString("Nếu email tồn tại")));

        verify(mailService, never()).sendPasswordResetCode(any(User.class), any(String.class));
    }

    @Test
    void fiveWrongCodesLockTheResetToken() throws Exception {
        mockMvc.perform(post("/api/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "test@example.com"))))
                .andExpect(status().isOk());

        ArgumentCaptor<String> codeCaptor = ArgumentCaptor.forClass(String.class);
        verify(mailService).sendPasswordResetCode(any(User.class), codeCaptor.capture());

        String correctCode = codeCaptor.getValue();
        String wrongCode = correctCode.equals("000000") ? "111111" : "000000";

        for (int attempt = 1; attempt <= 5; attempt++) {
            mockMvc.perform(post("/api/reset-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of(
                                    "email", "test@example.com",
                                    "code", wrongCode,
                                    "password", "newpassword123",
                                    "password_confirmation", "newpassword123"))))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.message", containsString("không hợp lệ")));
        }

        mockMvc.perform(post("/api/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of(
                                "email", "test@example.com",
                                "code", correctCode,
                                "password", "newpassword123",
                                "password_confirmation", "newpassword123"))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message", containsString("bị khóa")));

        User user = userRepository.findByEmail("test@example.com").orElseThrow();
        assertEquals(5, tokenRepository
                .findFirstByUserIdOrderByCreatedAtDesc(user.getId())
                .orElseThrow()
                .getAttempts());
    }

    private String json(Map<String, String> payload) throws Exception {
        return objectMapper.writeValueAsString(new LinkedHashMap<>(payload));
    }
}
