package vn.hust.unishare.web.form;

import lombok.Getter;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;

@Getter
@Setter
public class DocumentUploadForm {

    @NotBlank(message = "Vui lòng nhập tên tài liệu.")
    @Size(max = 255, message = "Tên tài liệu tối đa 255 ký tự.")
    private String title;

    @Size(max = 2000, message = "Mô tả tối đa 2000 ký tự.")
    private String description;

    private Long categoryId;

    @NotNull(message = "Vui lòng chọn file tài liệu.")
    private MultipartFile document;
}
