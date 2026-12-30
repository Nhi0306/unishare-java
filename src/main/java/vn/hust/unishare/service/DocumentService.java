package vn.hust.unishare.service;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import vn.hust.unishare.domain.*;
import vn.hust.unishare.repo.CategoryRepository;
import vn.hust.unishare.repo.DocumentRepository;
import vn.hust.unishare.repo.UserRepository;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DocumentService {

    public static final long MAX_FILE_SIZE = 20L * 1024 * 1024;
    private static final Set<String> ALLOWED_EXTENSIONS =
            Set.of("pdf", "doc", "docx", "ppt", "pptx");

    private final DocumentRepository documentRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final StorageService storageService;
    private final DocumentSummaryService documentSummaryService;

    @Transactional(readOnly = true)
    public Page<Document> library(String search, Long categoryId, int page) {
        Pageable pageable = PageRequest.of(
                Math.max(page - 1, 0), 9, Sort.by(Sort.Direction.DESC, "createdAt"));

        boolean hasSearch = search != null && !search.isBlank();
        String keyword = hasSearch ? search.trim() : null;

        if (categoryId != null && hasSearch) {
            return documentRepository.findByStatusAndCategoryIdAndTitleContainingIgnoreCase(
                    ReviewStatus.APPROVED, categoryId, keyword, pageable);
        }

        if (categoryId != null) {
            return documentRepository.findByStatusAndCategoryId(
                    ReviewStatus.APPROVED, categoryId, pageable);
        }

        if (hasSearch) {
            return documentRepository.findByStatusAndTitleContainingIgnoreCase(
                    ReviewStatus.APPROVED, keyword, pageable);
        }

        return documentRepository.findByStatus(ReviewStatus.APPROVED, pageable);
    }

    @Transactional(readOnly = true)
    public Page<Document> mine(Long userId, int page) {
        Pageable pageable = PageRequest.of(
                Math.max(page - 1, 0), 10, Sort.by(Sort.Direction.DESC, "createdAt"));

        return documentRepository.findByUserId(userId, pageable);
    }

    @Transactional(readOnly = true)
    public Page<Document> adminList(ReviewStatus status, int page) {
        Pageable pageable = PageRequest.of(
                Math.max(page - 1, 0), 10, Sort.by(Sort.Direction.DESC, "createdAt"));

        return status == null
                ? documentRepository.findAll(pageable)
                : documentRepository.findByStatus(status, pageable);
    }

    @Transactional(readOnly = true)
    public Document getDetailed(Long id) {
        return documentRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài liệu."));
    }

    @Transactional(readOnly = true)
    public Document getApproved(Long id) {
        Document document = getDetailed(id);

        if (document.getStatus() != ReviewStatus.APPROVED) {
            throw new ResourceNotFoundException("Không tìm thấy tài liệu.");
        }

        return document;
    }

    @Transactional
    public Document upload(Long userId, String rawTitle, String rawDescription,
                           Long categoryId, MultipartFile file) {
        String title = rawTitle == null ? "" : rawTitle.trim();
        String description = rawDescription == null ? "" : rawDescription.trim();

        if (title.isEmpty()) {
            throw new ValidationException("title", "Vui lòng nhập tên tài liệu.");
        }

        if (title.length() > 255) {
            throw new ValidationException("title", "Tên tài liệu không được vượt quá 255 ký tự.");
        }

        if (description.length() > 2000) {
            throw new ValidationException("description", "Mô tả không được vượt quá 2000 ký tự.");
        }

        Category category = resolveCategory(categoryId);

        if (file == null || file.isEmpty()) {
            throw new ValidationException("document", "Vui lòng chọn file tài liệu.");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ValidationException("document", "File tài liệu tối đa 20 MB.");
        }

        String extension = extensionOf(file.getOriginalFilename());

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new ValidationException(
                    "document", "Chỉ hỗ trợ file PDF, DOC, DOCX, PPT, PPTX.");
        }

        User owner = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));

        String storedName = storageService.store(file, extension);

        Document document = new Document();
        document.setUser(owner);
        document.setCategory(category);
        document.setTitle(title);
        document.setDescription(description.isEmpty() ? null : description);
        document.setFilePath(storedName);
        document.setOriginalName(sanitizeFilename(file.getOriginalFilename(), extension));
        document.setFileType(extension);
        document.setFileSize(file.getSize());
        document.setDownloadCount(0L);
        document.setStatus(ReviewStatus.PENDING);

        Document saved = documentRepository.save(document);

        // Chi xep hang tom tat AI sau khi transaction upload commit xong;
        // upload khong bao gio bi chan boi viec goi AI.
        Long savedId = saved.getId();
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    try {
                        documentSummaryService.requestSummary(savedId, false);
                    } catch (Exception ex) {
                        log.warn("Không thể xếp hàng tóm tắt cho tài liệu {}: {}", savedId, ex.getMessage());
                    }
                }
            });
        } else {
            try {
                documentSummaryService.requestSummary(savedId, false);
            } catch (Exception ex) {
                log.warn("Không thể xếp hàng tóm tắt cho tài liệu {}: {}", savedId, ex.getMessage());
            }
        }

        return saved;
    }

    @Transactional
    public DownloadPayload download(Long id, boolean onlyApproved) {
        Document document = documentRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài liệu."));

        if (onlyApproved && document.getStatus() != ReviewStatus.APPROVED) {
            throw new ResourceNotFoundException("Không tìm thấy tài liệu.");
        }

        Resource resource = storageService.load(document.getFilePath());
        documentRepository.incrementDownloadCount(document.getId());

        return new DownloadPayload(
                resource,
                sanitizeFilename(document.getOriginalName(), document.getFileType()),
                mediaTypeOf(document.getFileType()));
    }

    @Transactional(readOnly = true)
    public long pendingCount() {
        return documentRepository.countByStatus(ReviewStatus.PENDING);
    }

    @Transactional(readOnly = true)
    public List<Document> recentForUser(Long userId) {
        return documentRepository.findTop6ByUserIdOrderByCreatedAtDesc(userId);
    }

    private Category resolveCategory(Long categoryId) {
        if (categoryId == null) {
            return null;
        }

        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ValidationException(
                        "category_id", "Danh mục đã chọn không tồn tại."));
    }

    public static String extensionOf(String filename) {
        if (filename == null) {
            return "";
        }

        int dot = filename.lastIndexOf('.');
        return dot < 0 ? "" : filename.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    private static String sanitizeFilename(String filename, String fallbackExtension) {
        String name = filename == null || filename.isBlank()
                ? "unishare-document." + fallbackExtension
                : filename;

        return name.replaceAll("[\\\\/\\r\\n]", "_");
    }

    private static MediaType mediaTypeOf(String extension) {
        switch (extension == null ? "" : extension.toLowerCase(Locale.ROOT)) {
            case "pdf":
                return MediaType.APPLICATION_PDF;
            case "doc":
                return MediaType.parseMediaType("application/msword");
            case "docx":
                return MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
            case "ppt":
                return MediaType.parseMediaType("application/vnd.ms-powerpoint");
            case "pptx":
                return MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.presentationml.presentation");
            default:
                return MediaType.APPLICATION_OCTET_STREAM;
        }
    }

    /** Du lieu can thiet de tra file ve trinh duyet / app. */
    @Getter
    @AllArgsConstructor
    public static class DownloadPayload {
        private final Resource resource;
        private final String filename;
        private final MediaType mediaType;
    }
}
