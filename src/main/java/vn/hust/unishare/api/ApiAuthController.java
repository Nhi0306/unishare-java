package vn.hust.unishare.api;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.hust.unishare.api.dto.LoginPayload;
import vn.hust.unishare.api.dto.RegisterPayload;
import vn.hust.unishare.api.dto.UserResource;
import vn.hust.unishare.domain.User;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.AuthService;
import vn.hust.unishare.service.ValidationException;

import javax.validation.Valid;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ApiAuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(@Valid @RequestBody RegisterPayload payload) {
        if (payload.getPasswordConfirmation() == null
                || !payload.getPassword().equals(payload.getPasswordConfirmation())) {
            throw new ValidationException(
                    "password", "The password confirmation does not match.");
        }

        User user = authService.register(
                payload.getName(), payload.getEmail(), payload.getPassword());
        String token = authService.issueToken(user);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", token);
        body.put("user", UserResource.from(user));

        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody LoginPayload payload) {
        User user = authService.login(payload.getEmail(), payload.getPassword());
        String token = authService.issueToken(user);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", token);
        body.put("user", UserResource.from(user));

        return body;
    }

    @GetMapping("/me")
    public Map<String, Object> me(@AuthenticationPrincipal AppUserPrincipal principal) {
        return Map.of("user", UserResource.from(principal.getUser()));
    }

    @PostMapping("/logout")
    public Map<String, Object> logout(@AuthenticationPrincipal AppUserPrincipal principal) {
        authService.revokeToken(principal.getUser());
        return Map.of("message", "Đã đăng xuất khỏi thiết bị.");
    }
}
