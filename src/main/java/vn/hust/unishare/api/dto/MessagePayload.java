package vn.hust.unishare.api.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Getter;
import lombok.Setter;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class MessagePayload {

    @NotBlank(message = "Vui lòng nhập nội dung tin nhắn.")
    @Size(max = 2000, message = "Tin nhắn tối đa 2000 ký tự.")
    private String body;
}
