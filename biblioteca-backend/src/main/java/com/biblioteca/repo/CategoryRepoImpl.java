package com.biblioteca.repo;

import com.biblioteca.model.Category;
import org.springframework.stereotype.Repository;

@Repository
public class CategoryRepoImpl implements ICategoryRepo {

    @Override
    public Category findById(Integer id) {
        return new Category(id, "Tecnología", "Libros de programación y arquitectura", true);
    }
}
