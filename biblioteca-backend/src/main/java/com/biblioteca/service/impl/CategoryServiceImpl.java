package com.biblioteca.service.impl;

import com.biblioteca.model.Category;
import com.biblioteca.repo.ICategoryRepo;
import com.biblioteca.repo.IGenericRepo;
import com.biblioteca.service.ICategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl extends CRUDImpl<Category, Integer> implements ICategoryService {

    private final ICategoryRepo repo;

    @Override
    protected IGenericRepo<Category, Integer> getRepo() {
        return repo;
    }
}
