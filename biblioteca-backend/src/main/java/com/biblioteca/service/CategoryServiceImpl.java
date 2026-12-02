package com.biblioteca.service;

import com.biblioteca.model.Category;
import com.biblioteca.repo.ICategoryRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements ICategoryService {

    private final ICategoryRepo repo;

    @Override
    public Category validAndGetCategory(Integer id) {
        if (id == null) {
            throw new RuntimeException("El id de la categoría es obligatorio");
        }
        return repo.findById(id);
    }
}
