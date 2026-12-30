package vn.hust.unishare.service;

import lombok.extern.slf4j.Slf4j;
import org.apache.tika.langdetect.optimaize.OptimaizeLangDetector;
import org.apache.tika.language.detect.LanguageDetector;
import org.apache.tika.language.detect.LanguageResult;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Xac dinh ngon ngu goc cua tai lieu (Tika + ket qua AI du phong). */
@Service
@Slf4j
public class LanguageDetectionService {

    private static final int MIN_TIKA_TEXT_LENGTH = 80;
    private static final int MAX_DETECT_CHARS = 20_000;

    private static final Map<String, String> LANGUAGE_NAMES = new HashMap<>();
    private static final Map<String, String> ALIASES = new HashMap<>();

    static {
        addLanguage("vi", "Tiếng Việt", "vietnamese", "tiếng việt", "tieng viet", "vie");
        addLanguage("en", "Tiếng Anh", "english", "tiếng anh", "tieng anh", "eng");
        addLanguage("fr", "Tiếng Pháp", "french", "français", "tiếng pháp", "tieng phap", "fra");
        addLanguage("de", "Tiếng Đức", "german", "deutsch", "tiếng đức", "tieng duc", "deu");
        addLanguage("es", "Tiếng Tây Ban Nha", "spanish", "español", "tiếng tây ban nha", "spa");
        addLanguage("it", "Tiếng Ý", "italian", "italiano", "tiếng ý", "tieng y", "ita");
        addLanguage("pt", "Tiếng Bồ Đào Nha", "portuguese", "português", "tiếng bồ đào nha", "por");
        addLanguage("ru", "Tiếng Nga", "russian", "русский", "tiếng nga", "tieng nga", "rus");
        addLanguage("zh", "Tiếng Trung", "chinese", "中文", "tiếng trung", "tieng trung", "zho", "chi");
        addLanguage("ja", "Tiếng Nhật", "japanese", "日本語", "tiếng nhật", "tieng nhat", "jpn");
        addLanguage("ko", "Tiếng Hàn", "korean", "한국어", "tiếng hàn", "tieng han", "kor");
        addLanguage("th", "Tiếng Thái", "thai", "ไทย", "tiếng thái", "tieng thai", "tha");
        addLanguage("id", "Tiếng Indonesia", "indonesian", "bahasa indonesia", "tiếng indonesia", "ind");
        addLanguage("ms", "Tiếng Mã Lai", "malay", "bahasa melayu", "tiếng mã lai", "msa");
        addLanguage("nl", "Tiếng Hà Lan", "dutch", "nederlands", "tiếng hà lan", "nld");
        addLanguage("pl", "Tiếng Ba Lan", "polish", "polski", "tiếng ba lan", "pol");
        addLanguage("uk", "Tiếng Ukraina", "ukrainian", "tiếng ukraina", "ukr");
        addLanguage("ar", "Tiếng Ả Rập", "arabic", "tiếng ả rập", "ara");
        addLanguage("hi", "Tiếng Hindi", "hindi", "tiếng hindi", "hin");
        addLanguage("lo", "Tiếng Lào", "lao", "tiếng lào", "lao");
        addLanguage("km", "Tiếng Khmer", "khmer", "tiếng khmer", "khm");
    }

    private final LanguageDetector tikaDetector;

    public LanguageDetectionService() {
        this.tikaDetector = createTikaDetector();
    }

    private static void addLanguage(String code, String name, String... aliases) {
        LANGUAGE_NAMES.put(code, name);
        for (String alias : aliases) {
            ALIASES.put(alias.toLowerCase(Locale.ROOT), code);
        }
    }

    private static LanguageDetector createTikaDetector() {
        try {
            return new OptimaizeLangDetector().loadModels();
        } catch (Exception ex) {
            log.warn("Không khởi tạo được Tika language detector: {}", ex.getMessage());
            return null;
        }
    }

    /**
     * Uu tien Tika cho van ban du dai; neu khong chac chan thi dung ma ngon ngu do AI tra ve.
     */
    public DetectedLanguage resolve(String text, String aiLanguageRaw) {
        String code = detectWithTika(text);

        if (code == null) {
            code = normalizeCode(aiLanguageRaw);
        }

        if (code == null) {
            code = "und";
        }

        return new DetectedLanguage(code, displayName(code));
    }

    private String detectWithTika(String text) {
        if (tikaDetector == null || text == null || text.length() < MIN_TIKA_TEXT_LENGTH) {
            return null;
        }

        try {
            String sample = text.length() > MAX_DETECT_CHARS
                    ? text.substring(0, MAX_DETECT_CHARS)
                    : text;

            LanguageResult result;
            synchronized (tikaDetector) {
                result = tikaDetector.detect(sample);
            }

            if (result == null || result.isUnknown() || !result.isReasonablyCertain()) {
                return null;
            }

            return normalizeCode(result.getLanguage());
        } catch (Exception ex) {
            log.debug("Không phát hiện được ngôn ngữ bằng Tika: {}", ex.getMessage());
            return null;
        }
    }

    public String normalizeCode(String raw) {
        if (raw == null) {
            return null;
        }

        String value = raw.trim().toLowerCase(Locale.ROOT);
        if (value.isEmpty()) {
            return null;
        }

        if (ALIASES.containsKey(value)) {
            return ALIASES.get(value);
        }

        int separator = -1;
        for (int i = 0; i < value.length(); i++) {
            char ch = value.charAt(i);
            if (ch == '-' || ch == '_') {
                separator = i;
                break;
            }
        }

        String base = separator >= 0 ? value.substring(0, separator) : value;
        base = base.replaceAll("[^a-z]", "");

        if (base.isEmpty()) {
            return null;
        }
        if (ALIASES.containsKey(base)) {
            return ALIASES.get(base);
        }
        if (base.length() == 2 || base.length() == 3) {
            return base;
        }
        return null;
    }

    public String displayName(String code) {
        if (code == null) {
            return "Không xác định";
        }

        String normalized = normalizeCode(code);
        if (normalized == null || "und".equals(normalized)) {
            return "Không xác định";
        }

        return LANGUAGE_NAMES.getOrDefault(normalized, normalized.toUpperCase(Locale.ROOT));
    }

    public static class DetectedLanguage {
        private final String code;
        private final String name;

        public DetectedLanguage(String code, String name) {
            this.code = code;
            this.name = name;
        }

        public String getCode() {
            return code;
        }

        public String getName() {
            return name;
        }
    }
}
