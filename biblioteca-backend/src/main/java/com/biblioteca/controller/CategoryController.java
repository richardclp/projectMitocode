package com.biblioteca.controller;

import com.biblioteca.model.Category;
import com.biblioteca.service.ICategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final ICategoryService service;

    @GetMapping
    public Category getCategory() {
        return service.validAndGetCategory(1);
    }
}
