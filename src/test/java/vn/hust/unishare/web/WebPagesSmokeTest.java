package vn.hust.unishare.web;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import vn.hust.unishare.api.dto.ConversationResource;
import vn.hust.unishare.domain.User;
import vn.hust.unishare.repo.UserRepository;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.ChatService;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;

/**
 * Render thu toan bo trang Thymeleaf de bat loi template/lazy-loading
 * ma test API khong nhin thay.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:web_test;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE;LOCK_TIMEOUT=30000",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "unishare.storage.documents=target/test-storage-web",
        "spring.main.banner-mode=off",
        "logging.level.root=warn"
})
@AutoConfigureMockMvc
class WebPagesSmokeTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ChatService chatService;

    private AppUserPrincipal student() {
        User user = userRepository.findByEmail("student@unishare.test").orElseThrow();
        return new AppUserPrincipal(user);
    }

    private AppUserPrincipal admin() {
        User user = userRepository.findByEmail("admin@unishare.test").orElseThrow();
        return new AppUserPrincipal(user);
    }

    @Test
    void authPagesRender() throws Exception {
        mockMvc.perform(get("/login"))
                .andExpect(status().isOk())
                .andExpect(view().name("auth/login"))
                .andExpect(content().string(containsString("Welcome back")));

        mockMvc.perform(get("/register"))
                .andExpect(status().isOk())
                .andExpect(view().name("auth/register"))
                .andExpect(content().string(containsString("Create account")));

        mockMvc.perform(get("/forgot-password"))
                .andExpect(status().isOk())
                .andExpect(view().name("auth/forgot-password"));

        mockMvc.perform(get("/reset-password"))
                .andExpect(status().isOk())
                .andExpect(view().name("auth/reset-password"));
    }

    @Test
    void studentPagesRender() throws Exception {
        String[][] pages = {
                {"/student/dashboard", "student/dashboard"},
                {"/student/documents", "student/documents/index"},
                {"/student/documents/create", "student/documents/create"},
                {"/student/library", "student/library/index"},
                {"/student/requests", "student/requests/index"},
                {"/student/requests/create", "student/requests/create"},
                {"/student/my-requests", "student/requests/mine"},
                {"/student/messages", "student/messages/index"},
        };

        for (String[] page : pages) {
            mockMvc.perform(get(page[0]).with(user(student())))
                    .andExpect(status().isOk())
                    .andExpect(view().name(page[1]));
        }
    }

    @Test
    void adminPagesRenderWithAndWithoutFilter() throws Exception {
        String[][] pages = {
                {"/admin/dashboard", "admin/dashboard"},
                {"/admin/documents", "admin/documents/index"},
                {"/admin/documents?status=pending", "admin/documents/index"},
                {"/admin/documents?status=approved", "admin/documents/index"},
                {"/admin/requests", "admin/requests/index"},
                {"/admin/requests?status=pending", "admin/requests/index"},
                {"/admin/requests?status=rejected", "admin/requests/index"},
                {"/admin/messages", "admin/messages/index"},
        };

        for (String[] page : pages) {
            mockMvc.perform(get(page[0]).with(user(admin())))
                    .andExpect(status().isOk())
                    .andExpect(view().name(page[1]));
        }
    }

    @Test
    void chatPagesRenderForBothSides() throws Exception {
        User studentUser = userRepository.findByEmail("student@unishare.test").orElseThrow();
        ConversationResource conversation = chatService.openForStudent(
                studentUser, null, null);
        chatService.send(studentUser, conversation.getId(), "Xin chào admin.");

        mockMvc.perform(get("/student/messages/{id}", conversation.getId())
                        .with(user(student())))
                .andExpect(status().isOk())
                .andExpect(view().name("student/messages/show"))
                .andExpect(content().string(containsString("Xin chào admin.")));

        mockMvc.perform(get("/admin/messages/{id}", conversation.getId())
                        .with(user(admin())))
                .andExpect(status().isOk())
                .andExpect(view().name("admin/messages/show"))
                .andExpect(content().string(containsString("Xin chào admin.")));
    }

    @Test
    void studentCannotOpenAdminPages() throws Exception {
        mockMvc.perform(get("/admin/documents").with(user(student())))
                .andExpect(status().isForbidden());
    }
}
