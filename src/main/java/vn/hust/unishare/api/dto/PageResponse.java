package vn.hust.unishare.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Getter;
import org.springframework.data.domain.Page;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Dinh dang phan trang giu tuong thich voi API Laravel cu. */
@Getter
public class PageResponse<T> {

    private final List<T> data;
    private final Map<String, String> links;
    private final Meta meta;

    private PageResponse(List<T> data, Map<String, String> links, Meta meta) {
        this.data = data;
        this.links = links;
        this.meta = meta;
    }

    public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> mapper) {
        Map<String, String> links = new LinkedHashMap<>();
        links.put("first", "/?page=1");
        links.put("last", "/?page=" + Math.max(page.getTotalPages(), 1));
        links.put("prev", page.hasPrevious() ? "/?page=" + page.getNumber() : null);
        links.put("next", page.hasNext() ? "/?page=" + (page.getNumber() + 2) : null);

        Meta meta = new Meta(
                page.getNumber() + 1,
                Math.max(page.getTotalPages(), 1),
                page.getSize(),
                page.getTotalElements());

        List<T> data = page.getContent().stream()
                .map(mapper)
                .collect(Collectors.toList());

        return new PageResponse<>(data, links, meta);
    }

    @Getter
    @AllArgsConstructor
    public static class Meta {
        @JsonProperty("current_page")
        private final int currentPage;

        @JsonProperty("last_page")
        private final int lastPage;

        @JsonProperty("per_page")
        private final int perPage;

        private final long total;
    }
}
