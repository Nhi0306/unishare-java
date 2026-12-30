package vn.hust.unishare.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

/** Luu file tai lieu tren dia. */
@Service
public class StorageService {

    private final Path root;

    public StorageService(@Value("${unishare.storage.documents:./storage/documents}") String directory) {
        this.root = Paths.get(directory).toAbsolutePath().normalize();

        try {
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new IllegalStateException("Không tạo được thư mục lưu tài liệu: " + root, e);
        }
    }

    /** Tra ve ten file da random hoa (khong chua duong dan nguoi dung). */
    public String store(MultipartFile file, String extension) {
        String storedName = UUID.randomUUID() + "." + extension;
        Path target = safeResolve(storedName);

        try {
            Files.copy(file.getInputStream(), target);
            return storedName;
        } catch (IOException e) {
            throw new IllegalStateException("Không lưu được file tài liệu.", e);
        }
    }

    public String storeBytes(byte[] content, String extension) {
        String storedName = UUID.randomUUID() + "." + extension;

        try {
            Files.write(safeResolve(storedName), content);
            return storedName;
        } catch (IOException e) {
            throw new IllegalStateException("Không lưu được file tài liệu mẫu.", e);
        }
    }

    public Resource load(String storedName) {
        Path file = safeResolve(storedName);

        if (!Files.exists(file) || !Files.isRegularFile(file)) {
            throw new ResourceNotFoundException("Không tìm thấy file tài liệu.");
        }

        return new FileSystemResource(file);
    }

    public boolean exists(String storedName) {
        return Files.exists(safeResolve(storedName));
    }

    /** Duong dan tuyet doi an toan cua file da luu, dung de doc noi dung tom tat. */
    public Path pathOf(String storedName) {
        Path file = safeResolve(storedName);

        if (!Files.exists(file) || !Files.isRegularFile(file)) {
            throw new ResourceNotFoundException("Không tìm thấy file tài liệu.");
        }

        return file;
    }

    /** Chan tan cong path traversal (../../etc/passwd). */
    private Path safeResolve(String storedName) {
        Path resolved = root.resolve(storedName).normalize();

        if (!resolved.startsWith(root)) {
            throw new ResourceNotFoundException("Đường dẫn file không hợp lệ.");
        }

        return resolved;
    }
}
