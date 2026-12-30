package vn.hust.unishare.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Goi OpenRouter Chat Completions API bang Java 11 HttpClient. */
@Service
public class OpenRouterClient {

    public static final String MISSING_KEY_MESSAGE =
            "Chưa cấu hình OPENROUTER_API_KEY trong file .env của backend.";

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String apiKey;
    private final String model;
    private final String baseUrl;
    private final String siteUrl;
    private final String appName;

    public OpenRouterClient(
            ObjectMapper objectMapper,
            @Value("${unishare.ai.openrouter.api-key:}") String apiKey,
            @Value("${unishare.ai.openrouter.model:qwen/qwen3-32b}") String model,
            @Value("${unishare.ai.openrouter.base-url:https://openrouter.ai/api/v1}") String baseUrl,
            @Value("${unishare.ai.openrouter.site-url:http://localhost:8080}") String siteUrl,
            @Value("${unishare.ai.openrouter.app-name:UniShare}") String appName) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null || model.isBlank()
                ? "qwen/qwen3-32b"
                : model.trim();
        this.baseUrl = normalizeBaseUrl(baseUrl);
        this.siteUrl = siteUrl == null ? "" : siteUrl.trim();
        this.appName = appName == null || appName.isBlank() ? "UniShare" : appName.trim();
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public boolean isConfigured() {
        return !apiKey.isBlank();
    }

    public String getModel() {
        return model;
    }

    /**
     * Gui mot yeu cau chat completion va tra ve noi dung text cua cau tra loi.
     *
     * @param jsonMode bat response_format=json_object cho cac yeu cau can JSON
     */
    public String complete(String systemPrompt, String userPrompt, int maxTokens, boolean jsonMode) {
        if (!isConfigured()) {
            throw new AiServiceException(MISSING_KEY_MESSAGE);
        }

        String requestBody;
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("model", model);

            List<Map<String, String>> messages = new ArrayList<>();
            messages.add(Map.of("role", "system", "content", systemPrompt));
            messages.add(Map.of("role", "user", "content", userPrompt));
            payload.put("messages", messages);
            payload.put("temperature", 0.2);
            payload.put("max_tokens", maxTokens);

            if (jsonMode) {
                payload.put("response_format", Map.of("type", "json_object"));
            }

            requestBody = objectMapper.writeValueAsString(payload);
        } catch (IOException ex) {
            throw new AiServiceException("Không tạo được yêu cầu gửi OpenRouter.", ex);
        }

        HttpRequest request;
        try {
            HttpRequest.Builder builder = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/chat/completions"))
                    .timeout(Duration.ofSeconds(65))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody, StandardCharsets.UTF_8));

            if (!siteUrl.isBlank()) {
                builder.header("HTTP-Referer", siteUrl);
            }
            builder.header("X-Title", appName);
            request = builder.build();
        } catch (IllegalArgumentException ex) {
            throw new AiServiceException("OPENROUTER_BASE_URL không hợp lệ trong file .env.", ex);
        }

        HttpResponse<String> response;
        try {
            response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (HttpTimeoutException ex) {
            throw new AiServiceException("OpenRouter phản hồi quá lâu. Vui lòng thử lại sau.", ex);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new AiServiceException("Yêu cầu tóm tắt đã bị gián đoạn.", ex);
        } catch (IOException ex) {
            throw new AiServiceException(
                    "Không kết nối được tới OpenRouter. Kiểm tra mạng rồi thử lại.", ex);
        }

        String body = response.body() == null ? "" : response.body();
        int statusCode = response.statusCode();

        if (statusCode < 200 || statusCode >= 300) {
            String detail = extractErrorDetail(body);
            throw new AiServiceException(friendlyHttpError(statusCode, detail));
        }

        try {
            JsonNode root = objectMapper.readTree(body);
            JsonNode contentNode = root.path("choices").path(0).path("message").path("content");
            String content = contentNode.isTextual() ? contentNode.asText() : null;

            if (content == null || content.isBlank()) {
                String detail = extractErrorDetail(body);
                throw new AiServiceException(detail.isBlank()
                        ? "OpenRouter trả về nội dung rỗng."
                        : "OpenRouter không trả về nội dung tóm tắt: " + truncate(detail, 180));
            }

            return content.trim();
        } catch (IOException ex) {
            throw new AiServiceException("Không đọc được phản hồi từ OpenRouter.", ex);
        }
    }

    private String friendlyHttpError(int statusCode, String detail) {
        switch (statusCode) {
            case 400:
                return "OpenRouter từ chối yêu cầu (400)"
                        + (detail.isBlank() ? "." : ": " + truncate(detail, 180));
            case 401:
                return "OpenRouter API key không hợp lệ hoặc chưa được cấp quyền (401).";
            case 402:
                return "Tài khoản OpenRouter không đủ credit (402).";
            case 403:
                String lowerDetail = detail.toLowerCase();
                if (lowerDetail.contains("management key")) {
                    return "OpenRouter API key đang là management/provisioning key nên không được phép gọi chat completions. "
                            + "Hãy tạo API key thường (inference key) trên OpenRouter rồi dán lại vào .env.";
                }
                if (lowerDetail.contains("not available in your region")) {
                    return "Model AI đang chọn không khả dụng ở khu vực của bạn. "
                            + "Hãy đổi OPENROUTER_MODEL trong .env sang model khác (mặc định: qwen/qwen3-32b) rồi khởi động lại backend.";
                }
                return "OpenRouter từ chối quyền truy cập (403)"
                        + (detail.isBlank() ? "." : ": " + truncate(detail, 180));
            case 404:
                return "Không tìm thấy model OpenRouter đã cấu hình (404).";
            case 408:
                return "OpenRouter yêu cầu quá thời gian xử lý (408).";
            case 429:
                return "OpenRouter đang giới hạn tần suất gọi API (429). Vui lòng thử lại sau.";
            default:
                if (statusCode >= 500) {
                    return "OpenRouter đang gặp lỗi máy chủ (" + statusCode + "). Vui lòng thử lại sau.";
                }
                return "OpenRouter trả về lỗi HTTP " + statusCode
                        + (detail.isBlank() ? "." : ": " + truncate(detail, 180));
        }
    }

    private String extractErrorDetail(String body) {
        if (body == null || body.isBlank()) {
            return "";
        }

        try {
            JsonNode root = objectMapper.readTree(body);
            JsonNode error = root.path("error");
            if (error.isTextual()) {
                return error.asText().trim();
            }
            if (error.has("message")) {
                return error.path("message").asText("").trim();
            }
            if (root.has("message")) {
                return root.path("message").asText("").trim();
            }
        } catch (Exception ignored) {
            // Fallback to plain text below.
        }

        return body.replaceAll("<[^>]+>", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private static String normalizeBaseUrl(String value) {
        String normalized = value == null || value.isBlank()
                ? "https://openrouter.ai/api/v1"
                : value.trim();
        while (normalized.endsWith("/")) {
            normalized = normalized.substring(0, normalized.length() - 1);
        }
        return normalized;
    }

    private static String truncate(String value, int maxLength) {
        if (value == null) {
            return "";
        }
        String trimmed = value.trim();
        return trimmed.length() <= maxLength ? trimmed : trimmed.substring(0, maxLength) + "...";
    }
}
