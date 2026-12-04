package com.biblioteca.repo;

import com.biblioteca.dto.IReservationProcDTO;
import com.biblioteca.model.Reservation;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface IReservationRepo extends IGenericRepo<Reservation, Integer> {

    // Búsqueda por cédula exacta o coincidencia parcial en nombres/apellidos (seguro con null en PostgreSQL)
    @Query("""
            FROM Reservation r
            WHERE (:cedula IS NOT NULL AND r.client.cedula = :cedula)
               OR (:fullname IS NOT NULL AND (
                    LOWER(r.client.nombres) LIKE LOWER(CONCAT('%', CAST(:fullname AS string), '%'))
                 OR LOWER(r.client.apellidos) LIKE LOWER(CONCAT('%', CAST(:fullname AS string), '%'))
               ))
            ORDER BY r.fechaReserva DESC
            """)
    List<Reservation> searchByClient(@Param("cedula") String cedula, @Param("fullname") String fullname);

    // Búsqueda inclusiva por rango de fechas
    @Query("FROM Reservation r WHERE r.fechaReserva BETWEEN :date1 AND :date2 ORDER BY r.fechaReserva DESC")
    List<Reservation> searchByDates(@Param("date1") LocalDateTime date1, @Param("date2") LocalDateTime date2);

    // Estadísticas agregadas por fecha invocando la función almacenada en PostgreSQL
    @Query(value = "select * from fn_reservations_by_date()", nativeQuery = true)
    List<IReservationProcDTO> callProcedureOrFunctionProjection();
}