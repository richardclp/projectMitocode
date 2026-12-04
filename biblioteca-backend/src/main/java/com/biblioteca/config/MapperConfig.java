package com.biblioteca.config;

import com.biblioteca.dto.BookDTO;
import com.biblioteca.dto.ClientDTO;
import com.biblioteca.dto.ReservationDTO;
import com.biblioteca.model.Book;
import com.biblioteca.model.Client;
import com.biblioteca.model.Reservation;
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
        // Mapeo explícito entre BookDTO.idCategory y Book.category.id
        mapper.createTypeMap(BookDTO.class, Book.class)
                .addMapping(BookDTO::getIdCategory, (dest, v) -> dest.getCategory().setId((Integer) v));
        mapper.createTypeMap(Book.class, BookDTO.class)
                .addMapping(src -> src.getCategory().getId(), BookDTO::setIdCategory);
        return mapper;
    }

    @Bean
    public ModelMapper clientMapper() {
        ModelMapper mapper = new ModelMapper();
        mapper.createTypeMap(ClientDTO.class, Client.class);
        mapper.createTypeMap(Client.class, ClientDTO.class);
        return mapper;
    }

    @Bean
    public ModelMapper reservationMapper() {
        ModelMapper mapper = new ModelMapper();
        // Mapeo explícito entre BookDTO.idCategory y Book.category.id
        mapper.createTypeMap(BookDTO.class, Book.class)
                .addMapping(BookDTO::getIdCategory, (dest, v) -> dest.getCategory().setId((Integer) v));
        mapper.createTypeMap(Book.class, BookDTO.class)
                .addMapping(src -> src.getCategory().getId(), BookDTO::setIdCategory);
        // Mapeo Reservation → ReservationDTO
        mapper.createTypeMap(Reservation.class, ReservationDTO.class);
        // Mapeo ReservationDTO → Reservation (escritura)
        mapper.createTypeMap(ReservationDTO.class, Reservation.class);
        return mapper;
    }
}