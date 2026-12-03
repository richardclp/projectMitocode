package com.biblioteca.config;

import com.biblioteca.dto.BookDTO;
import com.biblioteca.dto.ClientDTO;
import com.biblioteca.model.Book;
import com.biblioteca.model.Client;
import org.modelmapper.ModelMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MapperConfig {

    @Bean
    public ModelMapper defaultMapper() {
        return new ModelMapper();
    }

    @Bean
    public ModelMapper bookMapper() {
        ModelMapper mapper = new ModelMapper();
        mapper.createTypeMap(BookDTO.class, Book.class);
        mapper.createTypeMap(Book.class, BookDTO.class);
        return mapper;
    }

    @Bean
    public ModelMapper clientMapper() {
        ModelMapper mapper = new ModelMapper();
        mapper.createTypeMap(ClientDTO.class, Client.class);
        mapper.createTypeMap(Client.class, ClientDTO.class);
        return mapper;
    }
}