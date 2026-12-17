package vn.hust.unishare.api.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Getter;
import lombok.Setter;

import javax.validation.constraints.Email;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class ForgotPasswordPayload {

    @NotBlank(message = "The email field is required.")
    @Email(message = "The email must be a valid email address.")
    @Size(max = 255, message = "The email may not be greater than 255 characters.")
    private String email;
}
