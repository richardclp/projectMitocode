package com.biblioteca.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class CategoryDTO {

    private Integer id;

    @NotBlank
    @Size(min = 3, max = 50, message = "{nombre.size}")
    private String nombre;

    @NotBlank
    @Size(min = 5, max = 150, message = "{descripcion.size}")
    private String descripcion;

    @NotNull
    private Boolean estado;
}
