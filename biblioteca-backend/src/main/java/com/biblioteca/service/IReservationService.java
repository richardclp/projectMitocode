package com.biblioteca.service;

import com.biblioteca.dto.IReservationProcDTO;
import com.biblioteca.model.Reservation;

import java.time.LocalDateTime;
import java.util.List;

public interface IReservationService extends ICRUD<Reservation, Integer> {

    Reservation saveTransactional(Reservation reservation) throws Exception;

    List<Reservation> searchByClient(String cedula, String fullname);

    List<Reservation> searchByDates(LocalDateTime date1, LocalDateTime date2);

    List<IReservationProcDTO> callProcedureOrFunctionProjection();
}