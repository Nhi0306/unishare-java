package vn.hust.unishare.approval;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import vn.hust.unishare.domain.Document;
import vn.hust.unishare.domain.ReviewStatus;
import vn.hust.unishare.domain.User;
import vn.hust.unishare.repo.DocumentRepository;
import vn.hust.unishare.repo.UserRepository;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:api_test;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE;LOCK_TIMEOUT=30000",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "unishare.storage.documents=target/test-storage-api",
        "spring.main.banner-mode=off",
        "logging.level.root=warn"
})
@AutoConfigureMockMvc
class ApiApprovalFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void firstAdminGets200AndSecondAdminGets409() throws Exception {
        Document document = newPendingDocument("Tài liệu test API");
        String firstToken = login("admin@unishare.test");
        String secondToken = login("admin2@unishare.test");

        mockMvc.perform(post("/api/admin/documents/{id}/approve", document.getId())
                        .header("Authorization", "Bearer " + firstToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.status").value("approved"))
                .andExpect(jsonPath("$.data.status").value("approved"));

        mockMvc.perform(post("/api/admin/documents/{id}/approve", document.getId())
                        .header("Authorization", "Bearer " + secondToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("đã được duyệt")))
                .andExpect(jsonPath("$.reviewed_by").value("UniShare Admin"));

        Document reloaded = documentRepository.findById(document.getId()).orElseThrow();
        org.junit.jupiter.api.Assertions.assertEquals(ReviewStatus.APPROVED, reloaded.getStatus());
    }

    @Test
    void apiRequiresTokenAndAdminRole() throws Exception {
        mockMvc.perform(get("/api/admin/documents"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Unauthenticated."));

        String studentToken = login("student@unishare.test");

        mockMvc.perform(get("/api/admin/documents")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void paginationUsesExpectedShape() throws Exception {
        String token = login("student@unishare.test");

        mockMvc.perform(get("/api/documents").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.meta.current_page").value(1))
                .andExpect(jsonPath("$.meta.per_page").value(9));
    }

    @Test
    void unauthorizedDownloadForPendingDocumentReturns404() throws Exception {
        Document document = newPendingDocument("Tài liệu chưa duyệt");
        String token = login("student@unishare.test");

        mockMvc.perform(get("/api/documents/{id}", document.getId())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
    }

    private String login(String email) throws Exception {
        Map<String, String> payload = new LinkedHashMap<>();
        payload.put("email", email);
        payload.put("password", "password");

        MvcResult result = mockMvc.perform(post("/api/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode body = objectMapper.readTree(
                result.getResponse().getContentAsString(StandardCharsets.UTF_8));

        return body.path("token").asText();
    }

    private Document newPendingDocument(String title) {
        User owner = userRepository.findByEmail("student@unishare.test").orElseThrow();

        Document document = new Document();
        document.setUser(owner);
        document.setTitle(title);
        document.setDescription("Tài liệu test API.");
        document.setFilePath("test.pdf");
        document.setOriginalName("test.pdf");
        document.setFileType("pdf");
        document.setFileSize(1024L);
        document.setDownloadCount(0L);
        document.setStatus(ReviewStatus.PENDING);

        return documentRepository.save(document);
    }
}
