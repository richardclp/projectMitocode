package com.biblioteca.controller;

import com.biblioteca.dto.IReservationProcDTO;
import com.biblioteca.dto.ReservationDTO;
import com.biblioteca.dto.ReservationDetailDTO;
import com.biblioteca.model.Reservation;
import com.biblioteca.service.IReservationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.springframework.hateoas.EntityModel;
import org.springframework.hateoas.server.mvc.WebMvcLinkBuilder;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.List;

import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.linkTo;
import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.methodOn;

@RestController
@RequestMapping("/v1/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final IReservationService service;
    private final ModelMapper reservationMapper;

    @GetMapping
    public ResponseEntity<List<ReservationDTO>> findAll() throws Exception {
        List<ReservationDTO> list = service.findAll().stream()
                .map(this::convertToDto)
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReservationDTO> findById(@PathVariable Integer id) throws Exception {
        Reservation obj = service.findById(id);
        return ResponseEntity.ok(this.convertToDto(obj));
    }

    @PostMapping
    public ResponseEntity<Void> save(@Valid @RequestBody ReservationDTO dto) throws Exception {
        Reservation obj = service.saveTransactional(this.convertToEntity(dto));
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(obj.getId())
                .toUri();
        return ResponseEntity.created(location).build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<ReservationDTO> update(@PathVariable Integer id, @Valid @RequestBody ReservationDTO dto) throws Exception {
        Reservation obj = service.update(id, this.convertToEntity(dto));
        return ResponseEntity.ok(this.convertToDto(obj));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) throws Exception {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/search/client")
    public ResponseEntity<List<ReservationDTO>> searchByClient(@RequestBody FilterReservationDTO dto) {
        String cedula = normalizeBlank(dto.cedula());
        String fullname = normalizeBlank(dto.fullname());
        List<ReservationDTO> list = service.searchByClient(cedula, fullname).stream()
                .map(this::convertToDto)
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/search/dates")
    public ResponseEntity<List<ReservationDTO>> searchByDates(
            @RequestParam String date1,
            @RequestParam String date2) {
        LocalDateTime start = LocalDateTime.parse(date1);
        LocalDateTime end = LocalDateTime.parse(date2);
        List<ReservationDTO> list = service.searchByDates(start, end).stream()
                .map(this::convertToDto)
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/callProcedureProjection")
    public ResponseEntity<List<IReservationProcDTO>> callProcedureProjection() {
        return ResponseEntity.ok(service.callProcedureOrFunctionProjection());
    }

    private String normalizeBlank(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record FilterReservationDTO(String cedula, String fullname) {}

    private Reservation convertToEntity(ReservationDTO dto) {
        return reservationMapper.map(dto, Reservation.class);
    }

    private ReservationDTO convertToDto(Reservation reservation) {
        return reservationMapper.map(reservation, ReservationDTO.class);
    }
}