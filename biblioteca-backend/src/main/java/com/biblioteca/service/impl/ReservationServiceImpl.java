package com.biblioteca.service.impl;

import com.biblioteca.dto.IReservationProcDTO;
import com.biblioteca.model.Reservation;
import com.biblioteca.repo.IReservationRepo;
import com.biblioteca.repo.IGenericRepo;
import com.biblioteca.service.IReservationService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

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
    public List<Reservation> searchByClient(String cedula, String fullname) {
        return repo.searchByClient(cedula, fullname);
    }

    @Override
    public List<Reservation> searchByDates(LocalDateTime date1, LocalDateTime date2) {
        return repo.searchByDates(date1, date2);
    }

    @Override
    public List<IReservationProcDTO> callProcedureOrFunctionProjection() {
        return repo.callProcedureOrFunctionProjection();
    }

    @Override
    protected IGenericRepo<Reservation, Integer> getRepo() {
        return repo;
    }
}