package com.biblioteca.controller;

import com.biblioteca.dto.CategoryDTO;
import com.biblioteca.model.Category;
import com.biblioteca.service.ICategoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.springframework.hateoas.EntityModel;
import org.springframework.hateoas.server.mvc.WebMvcLinkBuilder;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.linkTo;
import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.methodOn;

@RestController
@RequestMapping("/v1/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final ICategoryService service;
    private final ModelMapper defaultMapper;

    @GetMapping
    public ResponseEntity<List<CategoryDTO>> findAll() throws Exception {
        List<CategoryDTO> list = service.findAll().stream()
                .map(this::convertToDto)
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CategoryDTO> findById(@PathVariable Integer id) throws Exception {
        Category obj = service.findById(id);
        return ResponseEntity.ok(this.convertToDto(obj));
    }

    @PostMapping
    public ResponseEntity<Void> save(@Valid @RequestBody CategoryDTO dto) throws Exception {
        Category obj = service.save(this.convertToEntity(dto));
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(obj.getId())
                .toUri();
        return ResponseEntity.created(location).build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<CategoryDTO> update(@PathVariable Integer id, @Valid @RequestBody CategoryDTO dto) throws Exception {
        Category obj = service.update(id, this.convertToEntity(dto));
        return ResponseEntity.ok(this.convertToDto(obj));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) throws Exception {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/hateoas/{id}")
    public EntityModel<CategoryDTO> findByIdHateoas(@PathVariable Integer id) throws Exception {
        Category obj = service.findById(id);
        CategoryDTO dto = this.convertToDto(obj);

        EntityModel<CategoryDTO> entityModel = EntityModel.of(dto);
        WebMvcLinkBuilder link1 = linkTo(methodOn(CategoryController.class).findById(id));
        WebMvcLinkBuilder link2 = linkTo(methodOn(CategoryController.class).findAll());
        WebMvcLinkBuilder link3 = linkTo(methodOn(LanguageController.class).changeLanguage("ES"));

        entityModel.add(link1.withRel("category-self-info"));
        entityModel.add(link2.withRel("all-categories"));
        entityModel.add(link3.withRel("change-language-ES"));

        return entityModel;
    }

    private Category convertToEntity(CategoryDTO dto) {
        return defaultMapper.map(dto, Category.class);
    }

    private CategoryDTO convertToDto(Category category) {
        return defaultMapper.map(category, CategoryDTO.class);
    }
}
