package vn.hust.unishare.approval;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import vn.hust.unishare.domain.*;
import vn.hust.unishare.repo.DocumentRepository;
import vn.hust.unishare.repo.DocumentRequestRepository;
import vn.hust.unishare.repo.UserRepository;
import vn.hust.unishare.service.ApprovalOutcome;
import vn.hust.unishare.service.ApprovalService;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Kiem chung yeu cau "nhieu nguoi cung bam duyet thi chi mot nguoi duoc duyet".
 * Moi admin chay trong mot thread rieng, cung bat dau tai mot thoi diem
 * (CyclicBarrier) de tao ra tranh chap that su o tang database.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:approval_test;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE;LOCK_TIMEOUT=30000",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "unishare.storage.documents=target/test-storage-approval",
        "spring.main.banner-mode=off",
        "logging.level.root=warn"
})
class ApprovalConcurrencyTest {

    private static final int WORKERS = 12;

    @Autowired
    private ApprovalService approvalService;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private DocumentRequestRepository requestRepository;

    @Autowired
    private UserRepository userRepository;

    private ExecutorService pool;

    @AfterEach
    void tearDown() {
        if (pool != null) {
            pool.shutdownNow();
        }
    }

    @Test
    void onlyOneAdminCanApproveTheSameDocument() throws Exception {
        Document document = newPendingDocument("Tài liệu tranh chấp duyệt");
        List<User> admins = admins();

        List<ApprovalOutcome> outcomes = runConcurrently(WORKERS,
                index -> approvalService.decideDocument(
                        document.getId(), ReviewStatus.APPROVED, admins.get(index % admins.size())));

        long winners = outcomes.stream().filter(ApprovalOutcome::isSuccess).count();
        long conflicts = outcomes.stream().filter(outcome -> !outcome.isSuccess()).count();

        assertEquals(1, winners, "Chỉ đúng một admin được duyệt thành công");
        assertEquals(WORKERS - 1, conflicts, "Tất cả admin còn lại phải nhận conflict");

        outcomes.stream()
                .filter(outcome -> !outcome.isSuccess())
                .forEach(outcome -> assertTrue(outcome.getMessage().contains("đã được duyệt"),
                        "Thông báo cho người đến sau phải nói tài liệu đã được duyệt: "
                                + outcome.getMessage()));

        Document reloaded = documentRepository.findDetailedById(document.getId()).orElseThrow();
        assertEquals(ReviewStatus.APPROVED, reloaded.getStatus());
        assertNotNull(reloaded.getReviewedBy(), "Phải lưu lại admin đã duyệt");
        assertNotNull(reloaded.getReviewedAt());
        assertEquals(1, reloaded.getVersion(), "Chỉ có một lần cập nhật thành công");
    }

    @Test
    void approveAndRejectRaceStillHasExactlyOneWinner() throws Exception {
        Document document = newPendingDocument("Tài liệu vừa duyệt vừa từ chối");
        List<User> admins = admins();

        List<ApprovalOutcome> outcomes = runConcurrently(WORKERS, index ->
                approvalService.decideDocument(
                        document.getId(),
                        index % 2 == 0 ? ReviewStatus.APPROVED : ReviewStatus.REJECTED,
                        admins.get(index % admins.size())));

        assertEquals(1, outcomes.stream().filter(ApprovalOutcome::isSuccess).count());

        Document reloaded = documentRepository.findDetailedById(document.getId()).orElseThrow();
        assertNotEquals(ReviewStatus.PENDING, reloaded.getStatus());
        assertEquals(1, reloaded.getVersion());
    }

    @Test
    void onlyOneAdminCanApproveTheSameRequest() throws Exception {
        DocumentRequest request = newPendingRequest();
        List<User> admins = admins();

        List<ApprovalOutcome> outcomes = runConcurrently(WORKERS, index -> {
            boolean approve = index % 2 == 0;
            return approvalService.decideRequest(
                    request.getId(),
                    approve ? ReviewStatus.APPROVED : ReviewStatus.REJECTED,
                    admins.get(index % admins.size()),
                    approve ? null : "Không phù hợp với chuyên mục");
        });

        assertEquals(1, outcomes.stream().filter(ApprovalOutcome::isSuccess).count());

        DocumentRequest reloaded = requestRepository.findDetailedById(request.getId()).orElseThrow();
        assertEquals(1, reloaded.getVersion());
        assertNotNull(reloaded.getReviewedBy());

        if (reloaded.getStatus() == ReviewStatus.REJECTED) {
            assertEquals("Không phù hợp với chuyên mục", reloaded.getAdminNote());
        } else {
            assertNull(reloaded.getAdminNote());
        }
    }

    @Test
    void secondApprovalReturnsConflictWithWinnerName() {
        Document document = newPendingDocument("Tài liệu kiểm tra thông báo");
        List<User> admins = admins();

        ApprovalOutcome first = approvalService.decideDocument(
                document.getId(), ReviewStatus.APPROVED, admins.get(0));
        ApprovalOutcome second = approvalService.decideDocument(
                document.getId(), ReviewStatus.APPROVED, admins.get(1));

        assertTrue(first.isSuccess());
        assertFalse(second.isSuccess());
        assertTrue(second.getMessage().contains(admins.get(0).getName()));
    }

    private List<ApprovalOutcome> runConcurrently(int workers,
                                                  Worker worker) throws Exception {
        pool = Executors.newFixedThreadPool(workers);
        CyclicBarrier barrier = new CyclicBarrier(workers);
        CountDownLatch done = new CountDownLatch(workers);
        List<Future<ApprovalOutcome>> futures = new ArrayList<>();

        for (int i = 0; i < workers; i++) {
            final int index = i;
            futures.add(pool.submit(() -> {
                try {
                    barrier.await(15, TimeUnit.SECONDS);
                    return worker.run(index);
                } finally {
                    done.countDown();
                }
            }));
        }

        assertTrue(done.await(60, TimeUnit.SECONDS), "Các thread phải hoàn thành");

        List<ApprovalOutcome> outcomes = new ArrayList<>();
        for (Future<ApprovalOutcome> future : futures) {
            outcomes.add(future.get(10, TimeUnit.SECONDS));
        }

        return outcomes;
    }

    private List<User> admins() {
        return Arrays.asList(
                userRepository.findByEmail("admin@unishare.test").orElseThrow(),
                userRepository.findByEmail("admin2@unishare.test").orElseThrow(),
                userRepository.findByEmail("admin3@unishare.test").orElseThrow());
    }

    private Document newPendingDocument(String title) {
        User owner = userRepository.findByEmail("student@unishare.test").orElseThrow();

        Document document = new Document();
        document.setUser(owner);
        document.setTitle(title);
        document.setDescription("Tài liệu dùng cho test tranh chấp duyệt.");
        document.setFilePath("test.pdf");
        document.setOriginalName("test.pdf");
        document.setFileType("pdf");
        document.setFileSize(1024L);
        document.setDownloadCount(0L);
        document.setStatus(ReviewStatus.PENDING);

        return documentRepository.save(document);
    }

    private DocumentRequest newPendingRequest() {
        User owner = userRepository.findByEmail("student@unishare.test").orElseThrow();

        DocumentRequest request = new DocumentRequest();
        request.setUser(owner);
        request.setTitle("Yêu cầu test tranh chấp");
        request.setDescription("Cần tài liệu cho test duyệt song song.");
        request.setStatus(ReviewStatus.PENDING);
        request.setCreatedAt(Instant.now());

        return requestRepository.save(request);
    }

    @FunctionalInterface
    private interface Worker {
        ApprovalOutcome run(int index);
    }
}
