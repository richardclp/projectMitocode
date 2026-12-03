package com.biblioteca.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

import jakarta.validation.Valid;

@Data
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ReservationDTO {

    private Integer id;

    @NotNull(message = "El cliente es obligatorio")
    private ClientDTO client;

    @NotNull(message = "La fecha de reserva es obligatoria")
    private java.time.LocalDateTime fechaReserva;

    @NotEmpty(message = "Los detalles son obligatorios")
    @Valid
    private List<ReservationDetailDTO> details;
}