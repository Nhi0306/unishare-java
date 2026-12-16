package vn.hust.unishare.web.form;

import lombok.Getter;
import lombok.Setter;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

@Getter
@Setter
public class RequestForm {

    @NotBlank(message = "Vui lòng nhập tiêu đề yêu cầu.")
    @Size(max = 255, message = "Tiêu đề tối đa 255 ký tự.")
    private String title;

    @NotBlank(message = "Vui lòng mô tả tài liệu bạn cần tìm.")
    @Size(max = 3000, message = "Mô tả tối đa 3000 ký tự.")
    private String description;

    private Long categoryId;
}
