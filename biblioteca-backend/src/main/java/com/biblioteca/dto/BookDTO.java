package com.biblioteca.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class BookDTO {

    private Integer id;

    @NotNull
    private Integer idCategory;

    @NotBlank
    @Size(min = 1, max = 100, message = "{titulo.size}")
    private String titulo;

    @NotBlank
    @Size(min = 1, max = 100, message = "{autor.size}")
    private String autor;

    @NotBlank
    @Size(min = 1, max = 20, message = "{isbn.size}")
    private String isbn;

    @NotNull
    private Boolean disponible;
}