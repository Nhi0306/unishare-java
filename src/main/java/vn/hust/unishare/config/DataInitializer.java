package vn.hust.unishare.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.hust.unishare.domain.*;
import vn.hust.unishare.repo.CategoryRepository;
import vn.hust.unishare.repo.DocumentRepository;
import vn.hust.unishare.repo.DocumentRequestRepository;
import vn.hust.unishare.repo.UserRepository;
import vn.hust.unishare.service.StorageService;

import java.text.Normalizer;
import java.util.*;
import java.util.stream.Collectors;

/** Tao du lieu mau giong DatabaseSeeder + CategorySeeder + SampleContentSeeder cua Laravel. */
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final DocumentRepository documentRepository;
    private final DocumentRequestRepository requestRepository;
    private final StorageService storageService;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }

        List<Category> categories = seedCategories();

        Map<String, Category> byName = categories.stream()
                .collect(Collectors.toMap(Category::getName, c -> c));

        User student = user("Nguyễn Văn Sinh Viên", "student@unishare.test", Role.STUDENT);
        user("Test User", "test@example.com", Role.STUDENT);
        User admin = user("UniShare Admin", "admin@unishare.test", Role.ADMIN);
        user("Trần Thị Duyệt", "admin2@unishare.test", Role.ADMIN);
        user("Lê Văn Kiểm Duyệt", "admin3@unishare.test", Role.ADMIN);

        seedDocuments(student, byName);
        seedRequests(student, byName);

        System.out.println();
        System.out.println("==============================================================");
        System.out.println(" UniShare Java da san sang tai http://localhost:8080");
        System.out.println("--------------------------------------------------------------");
        System.out.println(" Admin   : admin@unishare.test / password");
        System.out.println(" Admin 2 : admin2@unishare.test / password  (test duyet song song)");
        System.out.println(" Admin 3 : admin3@unishare.test / password  (test duyet song song)");
        System.out.println(" Student : student@unishare.test / password");
        System.out.println("==============================================================");
        System.out.println();
    }

    private List<Category> seedCategories() {
        String[] names = {
                "Lập trình C/C++", "Cơ sở dữ liệu", "Điện tử số",
                "Xử lý tín hiệu số", "Trí tuệ nhân tạo", "Mạng máy tính",
                "Tiếng Nhật", "Tiếng Anh", "Toán cao cấp", "Vật lý đại cương"
        };

        List<Category> categories = new ArrayList<>();

        for (String name : names) {
            Category category = new Category();
            category.setName(name);
            category.setSlug(slugify(name));
            category.setDescription("Tài liệu học tập môn " + name);
            categories.add(categoryRepository.save(category));
        }

        return categories;
    }

    private User user(String name, String email, Role role) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode("password"));
        user.setRole(role);
        return userRepository.save(user);
    }

    private void seedDocuments(User student, Map<String, Category> categories) {
        Object[][] samples = {
                {"Bài giảng Lập trình C - Chương 1",
                        "Tổng quan ngôn ngữ C, biến, kiểu dữ liệu và cấu trúc chương trình.",
                        "Lập trình C/C++", ReviewStatus.APPROVED, 24L},
                {"Đề cương Cơ sở dữ liệu",
                        "Đề cương môn học, tài liệu tham khảo và hình thức đánh giá.",
                        "Cơ sở dữ liệu", ReviewStatus.APPROVED, 11L},
                {"Tóm tắt Xử lý tín hiệu số",
                        "Các công thức quan trọng và bài tập mẫu cho phần biến đổi Z.",
                        "Xử lý tín hiệu số", ReviewStatus.APPROVED, 7L},
                {"Slide Mạng máy tính - Chương 2",
                        "Mô hình OSI, TCP/IP và các giao thức tầng giao vận.",
                        "Mạng máy tính", ReviewStatus.PENDING, 0L}
        };

        int index = 1;

        for (Object[] sample : samples) {
            String title = (String) sample[0];
            String description = (String) sample[1];
            Category category = categories.get((String) sample[2]);
            ReviewStatus status = (ReviewStatus) sample[3];
            Long downloads = (Long) sample[4];

            byte[] pdf = SamplePdfFactory.makePdf(title, "UniShare sample document");
            String storedName = storageService.storeBytes(pdf, "pdf");

            Document document = new Document();
            document.setUser(student);
            document.setCategory(category);
            document.setTitle(title);
            document.setDescription(description);
            document.setFilePath(storedName);
            document.setOriginalName("unishare-sample-" + index + ".pdf");
            document.setFileType("pdf");
            document.setFileSize((long) pdf.length);
            document.setDownloadCount(downloads);
            document.setStatus(status);

            documentRepository.save(document);
            index++;
        }
    }

    private void seedRequests(User student, Map<String, Category> categories) {
        Object[][] samples = {
                {"Cần tài liệu ôn thi Giải tích 2",
                        "Mình đang cần đề cương và bài tập ôn thi Giải tích 2, ưu tiên tài liệu có lời giải.",
                        "Toán cao cấp", ReviewStatus.APPROVED},
                {"Tìm slide bài giảng Trí tuệ nhân tạo",
                        "Ai có slide bài giảng môn AI phần tìm kiếm và học máy không ạ?",
                        "Trí tuệ nhân tạo", ReviewStatus.APPROVED},
                {"Cần đề thi cuối kỳ Tiếng Anh B1",
                        "Mình cần tham khảo đề thi cuối kỳ Tiếng Anh B1 các năm trước.",
                        "Tiếng Anh", ReviewStatus.APPROVED},
                {"Tìm sách bài tập Vật lý đại cương",
                        "Cần sách bài tập Vật lý đại cương tập 1 và 2 bản PDF.",
                        "Vật lý đại cương", ReviewStatus.PENDING}
        };

        for (Object[] sample : samples) {
            DocumentRequest request = new DocumentRequest();
            request.setUser(student);
            request.setCategory(categories.get((String) sample[2]));
            request.setTitle((String) sample[0]);
            request.setDescription((String) sample[1]);
            request.setStatus((ReviewStatus) sample[3]);
            request.setAdminNote(null);

            requestRepository.save(request);
        }
    }

    private String slugify(String value) {
        String ascii = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toLowerCase(Locale.ROOT);

        return ascii.replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
    }
}
