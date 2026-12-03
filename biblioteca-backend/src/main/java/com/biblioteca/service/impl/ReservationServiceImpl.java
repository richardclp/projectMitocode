package com.biblioteca.service.impl;

import com.biblioteca.model.Reservation;
import com.biblioteca.repo.IReservationRepo;
import com.biblioteca.repo.IGenericRepo;
import com.biblioteca.service.IReservationService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ReservationServiceImpl extends CRUDImpl<Reservation, Integer> implements IReservationService {

    private final IReservationRepo repo;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Reservation saveTransactional(Reservation reservation) throws Exception {
        // Paso 1: Asignar la referencia inversa a cada detalle
        reservation.getDetails().forEach(d -> d.setReservation(reservation));

        // Paso 2: Guardar la reserva con cascada
        return repo.save(reservation);
    }

    @Override
    protected IGenericRepo<Reservation, Integer> getRepo() {
        return repo;
    }
}