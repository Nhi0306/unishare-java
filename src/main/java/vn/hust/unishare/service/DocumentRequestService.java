package vn.hust.unishare.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.hust.unishare.domain.*;
import vn.hust.unishare.repo.CategoryRepository;
import vn.hust.unishare.repo.DocumentRequestRepository;
import vn.hust.unishare.repo.UserRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DocumentRequestService {

    private final DocumentRequestRepository requestRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public Page<DocumentRequest> approved(int page) {
        Pageable pageable = PageRequest.of(
                Math.max(page - 1, 0), 10, Sort.by(Sort.Direction.DESC, "createdAt"));

        return requestRepository.findByStatus(ReviewStatus.APPROVED, pageable);
    }

    @Transactional(readOnly = true)
    public Page<DocumentRequest> mine(Long userId, int page) {
        Pageable pageable = PageRequest.of(
                Math.max(page - 1, 0), 10, Sort.by(Sort.Direction.DESC, "createdAt"));

        return requestRepository.findByUserId(userId, pageable);
    }

    @Transactional(readOnly = true)
    public Page<DocumentRequest> adminList(ReviewStatus status, int page) {
        Pageable pageable = PageRequest.of(
                Math.max(page - 1, 0), 10, Sort.by(Sort.Direction.DESC, "createdAt"));

        return status == null
                ? requestRepository.findAll(pageable)
                : requestRepository.findByStatus(status, pageable);
    }

    @Transactional(readOnly = true)
    public DocumentRequest getDetailed(Long id) {
        return requestRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Không tìm thấy yêu cầu tìm tài liệu."));
    }

    @Transactional
    public DocumentRequest create(Long userId, String rawTitle, String rawDescription, Long categoryId) {
        String title = rawTitle == null ? "" : rawTitle.trim();
        String description = rawDescription == null ? "" : rawDescription.trim();

        if (title.isEmpty()) {
            throw new ValidationException("title", "Vui lòng nhập tiêu đề yêu cầu.");
        }

        if (title.length() > 255) {
            throw new ValidationException("title", "Tiêu đề không được vượt quá 255 ký tự.");
        }

        if (description.isEmpty()) {
            throw new ValidationException("description", "Vui lòng mô tả tài liệu bạn cần tìm.");
        }

        if (description.length() > 3000) {
            throw new ValidationException("description", "Mô tả không được vượt quá 3000 ký tự.");
        }

        Category category = null;

        if (categoryId != null) {
            category = categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new ValidationException(
                            "category_id", "Danh mục đã chọn không tồn tại."));
        }

        User owner = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));

        DocumentRequest request = new DocumentRequest();
        request.setUser(owner);
        request.setCategory(category);
        request.setTitle(title);
        request.setDescription(description);
        request.setStatus(ReviewStatus.PENDING);
        request.setAdminNote(null);

        return requestRepository.save(request);
    }

    @Transactional(readOnly = true)
    public List<DocumentRequest> recentForUser(Long userId) {
        return requestRepository.findTop6ByUserIdOrderByCreatedAtDesc(userId);
    }
}
