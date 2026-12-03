package com.biblioteca.service.impl;

import com.biblioteca.model.Book;
import com.biblioteca.repo.IBookRepo;
import com.biblioteca.repo.IGenericRepo;
import com.biblioteca.service.IBookService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class BookServiceImpl extends CRUDImpl<Book, Integer> implements IBookService {

    private final IBookRepo repo;

    @Override
    protected IGenericRepo<Book, Integer> getRepo() {
        return repo;
    }
}