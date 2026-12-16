package vn.hust.unishare.api.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Getter;
import lombok.Setter;

import javax.validation.constraints.NotBlank;

@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class LoginPayload {

    @NotBlank(message = "The email field is required.")
    private String email;

    @NotBlank(message = "The password field is required.")
    private String password;
}
