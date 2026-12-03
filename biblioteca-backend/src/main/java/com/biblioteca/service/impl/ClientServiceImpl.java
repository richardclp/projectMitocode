package com.biblioteca.service.impl;

import com.biblioteca.model.Client;
import com.biblioteca.repo.IClientRepo;
import com.biblioteca.repo.IGenericRepo;
import com.biblioteca.service.IClientService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ClientServiceImpl extends CRUDImpl<Client, Integer> implements IClientService {

    private final IClientRepo repo;

    @Override
    protected IGenericRepo<Client, Integer> getRepo() {
        return repo;
    }
}