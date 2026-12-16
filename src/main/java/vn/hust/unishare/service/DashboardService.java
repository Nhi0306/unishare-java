package vn.hust.unishare.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.hust.unishare.domain.*;
import vn.hust.unishare.repo.DocumentRepository;
import vn.hust.unishare.repo.DocumentRequestRepository;
import vn.hust.unishare.repo.UserRepository;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final UserRepository userRepository;
    private final DocumentRepository documentRepository;
    private final DocumentRequestRepository requestRepository;

    @Transactional(readOnly = true)
    public Map<String, Long> adminStats() {
        Map<String, Long> stats = new LinkedHashMap<>();
        stats.put("totalStudents", userRepository.countByRole(Role.STUDENT));
        stats.put("totalDocuments", documentRepository.count());
        stats.put("pendingDocuments", documentRepository.countByStatus(ReviewStatus.PENDING));
        stats.put("totalRequests", requestRepository.count());
        stats.put("pendingRequests", requestRepository.countByStatus(ReviewStatus.PENDING));
        return stats;
    }

    @Transactional(readOnly = true)
    public Map<String, Long> studentStats(Long userId) {
        Map<String, Long> stats = new LinkedHashMap<>();
        stats.put("my_documents", documentRepository.countByUserId(userId));
        stats.put("pending_documents",
                documentRepository.countByUserIdAndStatus(userId, ReviewStatus.PENDING));
        stats.put("approved_documents",
                documentRepository.countByUserIdAndStatus(userId, ReviewStatus.APPROVED));
        stats.put("library_documents",
                documentRepository.countByStatus(ReviewStatus.APPROVED));
        stats.put("my_requests", requestRepository.countByUserId(userId));
        stats.put("pending_requests",
                requestRepository.countByUserIdAndStatus(userId, ReviewStatus.PENDING));
        return stats;
    }

    @Transactional(readOnly = true)
    public List<Document> recentDocumentsFor(Long userId) {
        return documentRepository.findTop6ByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public List<DocumentRequest> recentRequestsFor(Long userId) {
        return requestRepository.findTop6ByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public List<Document> latestApprovedDocuments() {
        return documentRepository.findTop6ByStatusOrderByCreatedAtDesc(ReviewStatus.APPROVED);
    }

    @Transactional(readOnly = true)
    public List<DocumentRequest> latestApprovedRequests() {
        return requestRepository.findTop6ByStatusOrderByCreatedAtDesc(ReviewStatus.APPROVED);
    }
}
