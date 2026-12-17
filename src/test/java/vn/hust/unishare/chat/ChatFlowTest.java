package vn.hust.unishare.chat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import vn.hust.unishare.repo.ConversationReadRepository;
import vn.hust.unishare.repo.ConversationRepository;
import vn.hust.unishare.repo.MessageRepository;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:chat_test;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE;LOCK_TIMEOUT=30000",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "unishare.storage.documents=target/test-storage-chat",
        "spring.main.banner-mode=off",
        "logging.level.root=warn"
})
@AutoConfigureMockMvc
class ChatFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ConversationReadRepository readRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private ConversationRepository conversationRepository;

    @BeforeEach
    void cleanChatData() {
        readRepository.deleteAll();
        messageRepository.deleteAll();
        conversationRepository.deleteAll();
    }

    @Test
    void studentAndAdminCanExchangeMessagesAndUnreadCountsFollowReadState() throws Exception {
        String studentToken = login("student@unishare.test");
        String adminToken = login("admin@unishare.test");

        MvcResult opened = mockMvc.perform(post("/api/conversations")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").exists())
                .andExpect(jsonPath("$.data.subject").value("Hỗ trợ từ UniShare"))
                .andReturn();

        long conversationId = readTree(opened).path("data").path("id").asLong();

        MvcResult firstMessage = mockMvc.perform(post(
                                "/api/conversations/{id}/messages", conversationId)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Xin chào admin, mình cần hỗ trợ.\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.body").value("Xin chào admin, mình cần hỗ trợ."))
                .andExpect(jsonPath("$.data.is_mine").value(true))
                .andReturn();

        long firstMessageId = readTree(firstMessage).path("data").path("id").asLong();

        mockMvc.perform(get("/api/conversations/unread-count")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unread_count").value(1));

        mockMvc.perform(get("/api/conversations")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].id").value(conversationId))
                .andExpect(jsonPath("$.data[0].student.name").value("Nguyễn Văn Sinh Viên"))
                .andExpect(jsonPath("$.data[0].unread_count").value(1));

        mockMvc.perform(get("/api/conversations/{id}/messages", conversationId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].body").value("Xin chào admin, mình cần hỗ trợ."))
                .andExpect(jsonPath("$.data[0].is_mine").value(false));

        mockMvc.perform(get("/api/conversations/unread-count")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unread_count").value(0));

        mockMvc.perform(post("/api/conversations/{id}/messages", conversationId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Admin đã nhận được câu hỏi của bạn.\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.is_mine").value(true));

        mockMvc.perform(get("/api/conversations/unread-count")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unread_count").value(1));

        mockMvc.perform(get("/api/conversations/{id}/messages", conversationId)
                        .header("Authorization", "Bearer " + studentToken)
                        .param("after_id", String.valueOf(firstMessageId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].body")
                        .value("Admin đã nhận được câu hỏi của bạn."))
                .andExpect(jsonPath("$.data[0].is_mine").value(false));

        mockMvc.perform(get("/api/conversations/unread-count")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unread_count").value(0));
    }

    @Test
    void chatRespectsOwnershipAndMessageValidation() throws Exception {
        String studentToken = login("student@unishare.test");
        String otherStudentToken = login("test@example.com");
        String adminToken = login("admin@unishare.test");

        MvcResult opened = mockMvc.perform(post("/api/conversations")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isCreated())
                .andReturn();

        long conversationId = readTree(opened).path("data").path("id").asLong();

        mockMvc.perform(get("/api/conversations/{id}/messages", conversationId)
                        .header("Authorization", "Bearer " + otherStudentToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/conversations/{id}/messages", conversationId)
                        .header("Authorization", "Bearer " + otherStudentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Mình không phải chủ hội thoại.\"}"))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/conversations/{id}/messages", conversationId)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"   \"}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.errors.body[0]", containsString("nội dung tin nhắn")));

        mockMvc.perform(post("/api/conversations")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message", containsString("Chỉ sinh viên")));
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

        return readTree(result).path("token").asText();
    }

    private JsonNode readTree(MvcResult result) throws Exception {
        return objectMapper.readTree(
                result.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }
}
