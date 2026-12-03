package com.biblioteca.controller;

import com.biblioteca.dto.BookDTO;
import com.biblioteca.model.Book;
import com.biblioteca.service.IBookService;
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
@RequestMapping("/v1/books")
@RequiredArgsConstructor
public class BookController {

    private final IBookService service;
    private final ModelMapper bookMapper;

    @GetMapping
    public ResponseEntity<List<BookDTO>> findAll() throws Exception {
        List<BookDTO> list = service.findAll().stream()
                .map(this::convertToDto)
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<BookDTO> findById(@PathVariable Integer id) throws Exception {
        Book obj = service.findById(id);
        return ResponseEntity.ok(this.convertToDto(obj));
    }

    @PostMapping
    public ResponseEntity<Void> save(@Valid @RequestBody BookDTO dto) throws Exception {
        Book obj = service.save(this.convertToEntity(dto));
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(obj.getId())
                .toUri();
        return ResponseEntity.created(location).build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<BookDTO> update(@PathVariable Integer id, @Valid @RequestBody BookDTO dto) throws Exception {
        Book obj = service.update(id, this.convertToEntity(dto));
        return ResponseEntity.ok(this.convertToDto(obj));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) throws Exception {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/hateoas/{id}")
    public EntityModel<BookDTO> findByIdHateoas(@PathVariable Integer id) throws Exception {
        Book obj = service.findById(id);
        BookDTO dto = this.convertToDto(obj);

        EntityModel<BookDTO> entityModel = EntityModel.of(dto);
        WebMvcLinkBuilder link1 = linkTo(methodOn(BookController.class).findById(id));
        WebMvcLinkBuilder link2 = linkTo(methodOn(BookController.class).findAll());
        WebMvcLinkBuilder link3 = linkTo(methodOn(LanguageController.class).changeLanguage("ES"));

        entityModel.add(link1.withRel("book-self-info"));
        entityModel.add(link2.withRel("all-books"));
        entityModel.add(link3.withRel("change-language-ES"));

        return entityModel;
    }

    private Book convertToEntity(BookDTO dto) {
        return bookMapper.map(dto, Book.class);
    }

    private BookDTO convertToDto(Book book) {
        return bookMapper.map(book, BookDTO.class);
    }
}