package com.biblioteca.dto;

// Proyección JPA para estadísticas agregadas de reservas por fecha
public interface IReservationProcDTO {
    Integer getQuantity();
    String getReservationdate();
}
