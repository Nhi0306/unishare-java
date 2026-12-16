package vn.hust.unishare.api;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.hust.unishare.api.dto.CategoryResource;
import vn.hust.unishare.repo.CategoryRepository;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ApiCategoryController {

    private final CategoryRepository categoryRepository;

    @GetMapping("/categories")
    public Map<String, Object> index() {
        List<CategoryResource> categories = categoryRepository.findAllByOrderByNameAsc()
                .stream()
                .map(CategoryResource::from)
                .collect(Collectors.toList());

        return Map.of("data", categories);
    }
}
