package vn.hust.unishare.api.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.Setter;

import javax.validation.constraints.Email;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class RegisterPayload {

    @NotBlank(message = "The name field is required.")
    @Size(max = 255, message = "The name may not be greater than 255 characters.")
    private String name;

    @NotBlank(message = "The email field is required.")
    @Email(message = "The email must be a valid email address.")
    @Size(max = 255, message = "The email may not be greater than 255 characters.")
    private String email;

    @NotBlank(message = "The password field is required.")
    @Size(min = 8, message = "The password must be at least 8 characters.")
    private String password;

    @JsonProperty("password_confirmation")
    private String passwordConfirmation;
}
