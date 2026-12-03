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
public class ClientDTO {

    private Integer id;

    @NotBlank
    @Size(min = 1, max = 70, message = "{nombres.size}")
    private String nombres;

    @NotBlank
    @Size(min = 1, max = 70, message = "{apellidos.size}")
    private String apellidos;

    @NotBlank
    @Size(min = 1, max = 15, message = "{cedula.size}")
    private String cedula;

    @NotBlank
    @Size(min = 1, max = 80)
    @Email(message = "{email.formato}")
    private String email;
}