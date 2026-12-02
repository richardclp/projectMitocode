# DB Entities — Modelo JPA para Sistema de Reserva de Libros

| | |
| --- | --- |
| **Status** | Implemented |
| **Date** | 2026-12-02 |
| **Scope** | `biblioteca-backend` |
| **Affects** | `com.biblioteca.model.*` |
| **Reference** | `evaluacion_final/Examen_Final_Java_AI_Full_Stack_31_Diciembre_2026.pdf` (Sección 3: Entidades mínimas) |

> Part 1 — Specification (written before implementation). Part 2 — Implementation Notes added after verification.

---

# Part 1 — Specification

## Problem

El proyecto `biblioteca-backend` cuenta únicamente con la entidad inicial `Category` creada en la Clase 01. Para implementar el sistema completo de reserva de libros de una biblioteca se requiere modelar en JPA el resto de las entidades mínimas definidas en el examen final con sus respectivas llaves foráneas, restricciones de columnas y relación maestro-detalle en cascada.

## Goal

Generar el modelo JPA completo en `biblioteca-backend/src/main/java/com/biblioteca/model/` cubriendo las 5 entidades mínimas del examen final, garantizando que Hibernate cree todas las tablas y relaciones en Supabase PostgreSQL al arrancar la aplicación.

## Scope

- **In**: Las 5 entidades JPA en `com.biblioteca.model`: `Category` (ya existente), `Book`, `Client`, `Reservation`, `ReservationDetail`.
- **Out**: DTOs, repositorios JPA, servicios CRUD, controladores REST, seguridad, scripts de migración (Flyway/Liquibase) o funcionalidades fuera del alcance del examen (préstamos, devoluciones, multas, pagos).

## Rules

- Usar `jakarta.persistence.*` (Spring Boot 4.x).
- Anotaciones Lombok en cada entidad: `@Data`, `@AllArgsConstructor`, `@NoArgsConstructor`, `@EqualsAndHashCode(onlyExplicitlyIncluded = true)` con `@EqualsAndHashCode.Include` únicamente sobre el campo `@Id`.
- Llaves primarias `Integer id` con `@GeneratedValue(strategy = GenerationType.IDENTITY)`.
- Atributos en camelCase; Hibernate deriva columnas en snake_case.
- Declarar `nullable = false` y `length` explícitos según el dominio.
- Todo `@ManyToOne` debe declarar `@JoinColumn(name = "id_<entidad>", nullable = false, foreignKey = @ForeignKey(name = "fk_<table>_<ref>"))` en minúsculas.

## Entity Model

Notación: `!` = `nullable = false`, número = `length`.

- **`category`** (`Category`, ya implementada):
  - `id` (IDENTITY PK)
  - `nombre` 50!
  - `descripcion` 150!
  - `estado` `Boolean`!
- **`book`** (`Book`):
  - `id` (IDENTITY PK)
  - `titulo` 100!
  - `autor` 100!
  - `isbn` 20!
  - `disponible` `Boolean`!
  - `category` → `Category` (`@ManyToOne`, `@JoinColumn(name = "id_category", nullable = false, foreignKey = @ForeignKey(name = "fk_book_category"))`)
- **`client`** (`Client`):
  - `id` (IDENTITY PK)
  - `nombres` 70!
  - `apellidos` 70!
  - `cedula` 15!
  - `email` 80!
- **`reservation`** (`Reservation`):
  - `id` (IDENTITY PK)
  - `fechaReserva` `LocalDateTime`!
  - `client` → `Client` (`@ManyToOne`, `@JoinColumn(name = "id_client", nullable = false, foreignKey = @ForeignKey(name = "fk_reservation_client"))`)
  - `details` → `List<ReservationDetail>` (`@OneToMany(mappedBy = "reservation", cascade = CascadeType.ALL)`)
- **`reservation_detail`** (`ReservationDetail`):
  - `id` (IDENTITY PK)
  - `reservation` → `Reservation` (`@ManyToOne`, `@JoinColumn(name = "id_reservation", nullable = false, foreignKey = @ForeignKey(name = "fk_detail_reservation"))`)
  - `book` → `Book` (`@ManyToOne`, `@JoinColumn(name = "id_book", nullable = false, foreignKey = @ForeignKey(name = "fk_detail_book"))`)

## Acceptance Criteria

- [x] Existen exactamente las 5 clases de entidad en `com.biblioteca.model`: `Category`, `Book`, `Client`, `Reservation`, `ReservationDetail`.
- [x] `.\mvnw.cmd clean compile test-compile` / `.\mvnw.cmd test` finaliza sin errores (`BUILD SUCCESS`).
- [x] Al ejecutar `.\mvnw.cmd test` contra Supabase, Hibernate crea las tablas `book`, `client`, `reservation`, `reservation_detail` (manteniendo `category`).
- [x] Todas las llaves foráneas declaradas con `@ForeignKey` existen en minúsculas (`fk_book_category`, `fk_reservation_client`, `fk_detail_reservation`, `fk_detail_book`).
- [x] `Reservation.details` mantiene relación bidireccional con `mappedBy = "reservation"` y `cascade = CascadeType.ALL`.

## Prerequisites

`spring-boot-starter-data-jpa`, driver `postgresql`, `lombok` y conexión configurada a Supabase con `spring.jpa.hibernate.ddl-auto: update`.

---

# Part 2 — Implementation Notes

## What was done
- Se crearon las 4 entidades nuevas en `biblioteca-backend/src/main/java/com/biblioteca/model/`:
  - `Book.java` (`@ManyToOne` a `Category`, `fk_book_category`)
  - `Client.java`
  - `Reservation.java` (`@ManyToOne` a `Client`, `fk_reservation_client`; `@OneToMany(mappedBy = "reservation", cascade = CascadeType.ALL)` hacia `ReservationDetail`)
  - `ReservationDetail.java` (`@ManyToOne` a `Reservation`, `fk_detail_reservation`; `@ManyToOne` a `Book`, `fk_detail_book`)
- Se mantuvo intacta `Category.java` (de la Clase 01) para preservar compatibilidad con el controlador/servicio temporal hasta el Bloque 2 y 3.

## Verification
- Ejecutado `.\mvnw.cmd test` en `biblioteca-backend/`:
  - Compilación limpia de los 11 archivos fuente con Java `25.0.5.1`.
  - Hibernate generó en Supabase las 4 tablas nuevas (`book`, `client`, `reservation`, `reservation_detail`) y las 4 restricciones `fk_*` en minúsculas.
  - Resultado: `Tests run: 1, Failures: 0, Errors: 0, Skipped: 0` (`BUILD SUCCESS`).
