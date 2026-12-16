package vn.hust.unishare.api.dto;

import lombok.Builder;
import lombok.Getter;
import vn.hust.unishare.domain.User;

import java.time.Instant;

@Getter
@Builder
public class UserResource {

    private final Long id;
    private final String name;
    private final String email;
    private final String role;
    private final Instant createdAt;

    public static UserResource from(User user) {
        return UserResource.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole().label())
                .createdAt(user.getCreatedAt())
                .build();
    }

    /** Rut gon de nhung vao resource khac (uploader, nguoi duyet...). */
    @Getter
    @Builder
    public static class Summary {
        private final Long id;
        private final String name;

        public static Summary from(User user) {
            if (user == null) {
                return null;
            }

            return Summary.builder()
                    .id(user.getId())
                    .name(user.getName())
                    .build();
        }
    }
}
