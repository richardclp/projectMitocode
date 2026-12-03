package com.biblioteca.service;

import com.biblioteca.model.Reservation;

public interface IReservationService extends ICRUD<Reservation, Integer> {

    Reservation saveTransactional(Reservation reservation) throws Exception;
}