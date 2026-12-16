package vn.hust.unishare.api.dto;

import lombok.Builder;
import lombok.Getter;
import vn.hust.unishare.domain.Category;

@Getter
@Builder
public class CategoryResource {

    private final Long id;
    private final String name;
    private final String slug;
    private final String description;

    public static CategoryResource from(Category category) {
        if (category == null) {
            return null;
        }

        return CategoryResource.builder()
                .id(category.getId())
                .name(category.getName())
                .slug(category.getSlug())
                .description(category.getDescription())
                .build();
    }
}
