package vn.hust.unishare.web;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

public final class WebUtils {

    private WebUtils() {
    }

    /**
     * Tao tien to URL phan trang, vi du:
     * pageUrl("/student/library", "search", "c++") -> "/student/library?search=c%2B%2B&"
     * Truyen vao cap key/value, bo qua gia tri null/rong.
     */
    public static String pageUrl(String base, Object... keyValues) {
        StringBuilder query = new StringBuilder();

        for (int i = 0; i + 1 < keyValues.length; i += 2) {
            Object key = keyValues[i];
            Object value = keyValues[i + 1];

            if (key == null || value == null) {
                continue;
            }

            String text = String.valueOf(value);

            if (text.isBlank()) {
                continue;
            }

            if (query.length() > 0) {
                query.append('&');
            }

            query.append(encode(String.valueOf(key)))
                    .append('=')
                    .append(encode(text));
        }

        return query.length() == 0
                ? base + "?"
                : base + "?" + query + "&";
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
