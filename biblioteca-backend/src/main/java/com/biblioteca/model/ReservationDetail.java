package com.biblioteca.model;

import jakarta.persistence.*;
import lombok.*;

@Data
@AllArgsConstructor
@NoArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@Entity
public class ReservationDetail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "id_reservation", nullable = false, foreignKey = @ForeignKey(name = "fk_detail_reservation"))
    private Reservation reservation;

    @ManyToOne
    @JoinColumn(name = "id_book", nullable = false, foreignKey = @ForeignKey(name = "fk_detail_book"))
    private Book book;
}
