package com.biblioteca.repo;

import com.biblioteca.model.Category;

public interface ICategoryRepo {

    Category findById(Integer id);
}
