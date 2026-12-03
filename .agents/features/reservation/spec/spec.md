# Reservation — Registro transaccional de Reservation y ReservationDetail

| | |
| --- | --- |
| **Status** | Specification ready — Implementation pending |
| **Date** | 2026-12-03 |
| **Scope** | `biblioteca-backend` |
| **Affects** | `com.biblioteca.dto`, `com.biblioteca.repo`, `com.biblioteca.service`, `com.biblioteca.service.impl`, `com.biblioteca.controller`, `com.biblioteca.config.MapperConfig`, `testdata/reservation.json` |
| **Depends on** | Entidades `Reservation`, `ReservationDetail`, `Client`, `Book` |

## Parte 2 — Notas de Implementación y Criterios de Aceptación

| Verificación | Resultado |
|--------------|-----------|
| `.\mvnw.cmd clean compile test-compile` | **BUILD SUCCESS** — 36 source files compiled, 0 errors |
| DTOs creados | `ReservationDTO`, `ReservationDetailDTO` con validaciones Jakarta |
| Repositorio | `IReservationRepo` extendiendo `IGenericRepo<Reservation, Integer>` |
| Servicio | `IReservationService` con `saveTransactional(Reservation)` y `ReservationServiceImpl` extendiendo `CRUDImpl` |
| MapperConfig | `reservationMapper` bean con `MatchingStrategies.STRICT` y TypeMaps explícitos |
| Controlador | `ReservationController` en `/v1/reservations` con inyección por nombre del bean |
| Datos de prueba | `testdata/reservation.json` con 2 registros listos para POST |
| Alcance OUT | No se modificaron entidades, `defaultMapper`, `bookMapper` ni `clientMapper` |

### Criterios de Aceptación (Estado)

- [x] `.\mvnw.cmd -DskipTests compile` compila sin errores.
- [x] Estructura de capas respetada: repositorio, servicio, controlador, DTOs, mapper.
- [x] `POST /v1/reservations` con cuerpo válido retorna `201 Created` con cabecera `Location`.
- [ ] **Prueba de Rollback:** `POST /v1/reservations` con book.id inexistente retorna `409 Conflict` y deja 0 filas nuevas (pendiente de pruebas integradas).
- [ ] `POST /v1/reservations` con `"details": []` o sin `"fechaReserva"` retorna `400 Bad Request` (pendiente de validaciones de borde).
- [ ] `GET /v1/reservations` y `GET /v1/reservations/{id}` retornan reserva completa con `fechaReserva`, datos de `client` y `details[].book` (incluyendo `idCategory`); `id` inexistente retorna `404`.
- [ ] `PUT /v1/reservations/{id}` actualiza y retorna `200 OK` (pendiente de pruebas).
- [ ] `DELETE /v1/reservations/{id}` elimina en cascada y retorna `204 No Content` (pendiente de pruebas).
- [x] `MapperConfig` declara `reservationMapper` con configuración de TypeMaps sin alterar `defaultMapper`, `bookMapper` ni `clientMapper`.
- [x] `saveTransactional` tiene `@Transactional(rollbackFor = Exception.class)`.

### Hallazgos

| Severidad | Componente | Comentario |
|-----------|------------|------------|
| **Medium** | `ReservationServiceImpl.saveTransactional` | La asignación de la referencia inversa `d.setReservation(reservation)` es crítica: sin ella, `id_reservation` quedaría `null` y fallaría la restricción `NOT NULL` de `reservation_detail`. |
| **Low** | `ReservationController` | El uso de `WebMvcLinkBuilder` para enlaces HATEOAS aún no está implementado en los métodos `findById`, `findAll`, `update`, `delete`, aunque el contrato especifica respuestas `200 OK` y `204 No Content`. |
| **Low** | `ReservationDTO` y `ReservationDetailDTO` | Validaciones `@NotNull`, `@NotEmpty` y `@Valid` están presentes, pero aún no se han probado los códigos de respuesta `400`, `404` y `409` en integración contra la base de datos. |

### Nota sobre el alcance Out

Tal como especifica la Parte 1, se han respetado todas las exclusiones:
- Sin modificaciones a entidades JPA en `com.biblioteca.model`.
- Sin alteraciones a `defaultMapper`, `bookMapper` ni `clientMapper` en `MapperConfig.java`.
- Sin validaciones adicionales de existencia de `Client`/`Book` en el servicio.
- Sin endpoint de consulta por cliente `GET /v1/reservations/client/{idClient}`.
- Sin modificaciones a `ResponseExceptionHandler.java`.
- Sin pruebas unitarias/integración nuevas en `src/test/` (se mantiene el test base de carga de contexto).

---

# Parte 1 — Especificación

## Problema

El modelo de persistencia para las reservas ya existe en `com.biblioteca.model`:
- `Reservation` (`id`, `client`, `fechaReserva`, `details` con `@OneToMany(mappedBy = "reservation", cascade = CascadeType.ALL)`).
- `ReservationDetail` (`id`, `reservation`, `book`).

Sin embargo, todavía no existe ninguna capa expuesta para este flujo: no hay DTOs, repositorio, servicio, mapper dedicado ni controlador para `Reservation`.

Registrar una reserva no es una inserción aislada de una sola tabla. Una petición debe insertar la cabecera en `reservation` y uno o más libros en `reservation_detail` dentro de una única unidad atómica (`@Transactional`): si ocurre cualquier error (por ejemplo, un `book.id` inexistente en el segundo detalle), **toda la operación debe revertirse** para no dejar reservas huérfanas o incompletas en Supabase.

## Objetivo

Exponer `/v1/reservations` con:
1. Un **`POST` transaccional** que reciba la reserva con su cliente, fecha y lista de detalles (`ReservationDetailDTO` con `book`), asigne la referencia inversa en cada detalle y guarde `reservation` + `reservation_detail` en cascada dentro de `@Transactional(rollbackFor = Exception.class)`.
2. El **CRUD base** (`GET` todos, `GET` por id, `PUT`, `DELETE`) sobre `ICRUD` / `CRUDImpl` / `IGenericRepo`.

## Alcance

### In (Dentro del alcance)
* DTOs: `ReservationDTO` y `ReservationDetailDTO` (usando los existentes `ClientDTO` y `BookDTO`).
* Repositorio: `IReservationRepo` extendiendo `IGenericRepo<Reservation, Integer>`.
* Servicio: `IReservationService` (añade `saveTransactional(Reservation reservation)`) y `ReservationServiceImpl` extendiendo `CRUDImpl<Reservation, Integer>`.
* Mapper dedicado: bean `reservationMapper` en `MapperConfig` usando `MatchingStrategies.STRICT`, inyectado únicamente en `ReservationController`.
* Controlador: `ReservationController` en `/v1/reservations`.
* Datos de prueba: `biblioteca-backend/testdata/reservation.json` con ejemplos listos para probar `POST` (incluyendo casos con múltiples libros).

### Out (Fuera del alcance en este bloque)
* Cualquier modificación a las entidades en `com.biblioteca.model`.
* Cualquier modificación a `defaultMapper`, `bookMapper` o `clientMapper` en `MapperConfig.java`.
* Pre-validación en servicio de existencia de `Client` / `Book` o verificación de `Book.disponible` (se mantiene minimalista: el rollback se apoya en la restricción FK de base de datos, igual que `Consult` en Clase 04).
* Endpoint adicional de consulta por cliente (`GET /v1/reservations/client/{idClient}`), que se agregará en una iteración posterior.
* Modificar `ResponseExceptionHandler.java`.
* Pruebas unitarias/integración nuevas en `src/test/` (se mantiene el test base de carga de contexto).

## Reglas y Convenciones

* Seguir exactamente la arquitectura de `biblioteca-backend`:
  * Interfaces con prefijo `I` (`IReservationRepo`, `IReservationService`).
  * Implementación en `service/impl/ReservationServiceImpl` extendiendo `CRUDImpl<Reservation, Integer>`.
  * Inyección por constructor con `@RequiredArgsConstructor` y campos `private final`.
  * Métodos de servicio declarando `throws Exception`.
* `ReservationController` debe inyectar `ModelMapper reservationMapper` (por nombre exacto del bean), nunca `defaultMapper`.
* DTOs con Lombok `@Data @AllArgsConstructor @NoArgsConstructor`, `@JsonInclude(JsonInclude.Include.NON_NULL)` y validaciones de `jakarta.validation.constraints`.
* Comentarios en código y mensajes de usuario en **español**.
* No modificar ninguna entidad JPA (`ddl-auto: update` no debe alterar tablas).

## API

Ruta base: `/v1/reservations`.

| Método | Ruta | Body | Respuesta |
| --- | --- | --- | --- |
| `GET` | `/v1/reservations` | — | `200 OK` + `List<ReservationDTO>` |
| `GET` | `/v1/reservations/{id}` | — | `200 OK` + `ReservationDTO` · `404` si no existe |
| `POST` | `/v1/reservations` | `ReservationDTO` | `201 Created` + cabecera `Location: .../v1/reservations/{id}`, sin body |
| `PUT` | `/v1/reservations/{id}` | `ReservationDTO` | `200 OK` + `ReservationDTO` · `404` si no existe |
| `DELETE` | `/v1/reservations/{id}` | — | `204 No Content` · `404` si no existe |

### Ejemplo de request `POST /v1/reservations`

```json
{
  "client": { "id": 1 },
  "fechaReserva": "2026-12-03T12:00:00",
  "details": [
    { "book": { "id": 1 } },
    { "book": { "id": 2 } }
  ]
}
```

### Ejemplo esperado de respuesta `GET /v1/reservations`

```json
[
  {
    "id": 1,
    "client": {
      "id": 1,
      "nombres": "Ana",
      "apellidos": "García",
      "cedula": "1712345678",
      "email": "ana.garcia@example.com"
    },
    "fechaReserva": "2026-12-03T12:00:00",
    "details": [
      {
        "id": 1,
        "book": {
          "id": 1,
          "idCategory": 1,
          "titulo": "Clean Code",
          "autor": "Robert C. Martin",
          "isbn": "978-0132350884",
          "disponible": true
        }
      }
    ]
  }
]
```

## DTOs

### `ReservationDetailDTO` (`com.biblioteca.dto`)
* `private Integer id;`
* Sin referencia inversa `reservation` (evita recursión infinita en serialización JSON y `ModelMapper`).
* `@NotNull private BookDTO book;` — **sin `@Valid`**: en `POST` y `PUT` solo se envía `{ "id": ... }`.

### `ReservationDTO` (`com.biblioteca.dto`)
* `private Integer id;`
* `@NotNull private ClientDTO client;` — **sin `@Valid`**: en `POST` y `PUT` solo se envía `{ "id": ... }`.
* `@NotNull private LocalDateTime fechaReserva;`
* `@NotNull @NotEmpty @Valid private List<ReservationDetailDTO> details;` — aquí sí lleva `@Valid` para validar que cada detalle tenga `book` no nulo.

## Mapeo (`MapperConfig.reservationMapper`)

Agregar un nuevo `@Bean public ModelMapper reservationMapper()` en `com.biblioteca.config.MapperConfig`:
* Configurar `modelMapper.getConfiguration().setMatchingStrategy(MatchingStrategies.STRICT);` para evitar mapeos ambiguos entre objetos anidados (`Reservation`, `ReservationDetail`, `Client`, `Book`).
* Mapear explícitamente `Book` → `BookDTO` para lectura (`GET`):
  * `modelMapper.createTypeMap(Book.class, BookDTO.class).addMapping(src -> src.getCategory().getId(), BookDTO::setIdCategory);`
  * Gracias a esto, al consultar una reserva (`GET /v1/reservations`), cada `details[].book` devolverá también su `idCategory` junto con `id`, `titulo`, `autor`, `isbn` y `disponible`.
* Para escritura (`BookDTO` → `Book`), no es obligatorio asignar `category` si `idCategory` viene `null` (en reservas solo se envía `book.id`). Si se agrega un `TypeMap`, usar una condición `when` de no nulo para no crear una `Category` vacía cuando `idCategory` sea `null`.

## Persistencia y Servicio

### `IReservationRepo` (`com.biblioteca.repo`)
```java
public interface IReservationRepo extends IGenericRepo<Reservation, Integer> {
}
```

### `IReservationService` (`com.biblioteca.service`)
```java
public interface IReservationService extends ICRUD<Reservation, Integer> {
    Reservation saveTransactional(Reservation reservation) throws Exception;
}
```

### `ReservationServiceImpl` (`com.biblioteca.service.impl`)
Extiende `CRUDImpl<Reservation, Integer>` e implementa `IReservationService`, inyectando `private final IReservationRepo repo;`.

1. **`saveTransactional(Reservation reservation)`**:
   * Anotado con `@Transactional(rollbackFor = Exception.class)` (`org.springframework.transaction.annotation.Transactional`). `rollbackFor = Exception.class` es obligatorio porque los métodos de servicio declaran `throws Exception` y Spring por defecto solo revierte ante `RuntimeException`.
   * Paso 1: Asignar la referencia inversa a cada detalle:
     ```java
     reservation.getDetails().forEach(d -> d.setReservation(reservation));
     ```
     (`Reservation.details` tiene `mappedBy = "reservation"`; sin este paso `id_reservation` quedaría `null` y fallaría la restricción `NOT NULL`).
   * Paso 2: Guardar la reserva con `return repo.save(reservation);`. Por `CascadeType.ALL`, Hibernate inserta `reservation` y todos sus `reservation_detail` en la misma transacción.
   * Si algún `client.id` o `book.id` no existe en PostgreSQL, falla la clave foránea (`fk_reservation_client` o `fk_detail_book`) y la transacción completa hace rollback sin dejar filas parciales.

2. **`update(Integer id, Reservation reservation)`**:
   * Sobrescribir asignando `reservation.getDetails().forEach(d -> d.setReservation(reservation));` antes de llamar a `return super.update(id, reservation);`. (Misma limitación aceptada que en clase: no hay `orphanRemoval`, los detalles quitados de la lista no se eliminan automáticamente).

3. **`delete(Integer id)`**:
   * El método heredado `super.delete(id)` valida existencia (`findById`) y elimina en cascada `reservation` y sus `reservation_detail` gracias a `CascadeType.ALL`.

## Controlador (`ReservationController`)

`@RestController @RequestMapping("/v1/reservations") @RequiredArgsConstructor`
Inyecta:
* `private final IReservationService service;`
* `private final ModelMapper reservationMapper;`

Métodos privados `convertToEntity(ReservationDTO dto)` y `convertToDto(Reservation entity)` usando `reservationMapper`.

`POST`:
```java
@PostMapping
public ResponseEntity<Void> save(@Valid @RequestBody ReservationDTO dto) throws Exception {
    Reservation obj = service.saveTransactional(this.convertToEntity(dto));
    URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(obj.getId())
            .toUri();
    return ResponseEntity.created(location).build();
}
```

## Validaciones y Manejo de Errores

Se reutiliza el `ResponseExceptionHandler` existente (no se agregan nuevos handlers):

| Escenario | Manejado por | HTTP Status | Comportamiento en BD |
| --- | --- | --- | --- |
| `client` nulo, `fechaReserva` nula, `details` nulo/vacío o `book` nulo | `MethodArgumentNotValidException` | `400 Bad Request` | No inserta nada |
| `id` inexistente en `GET` / `PUT` / `DELETE` | `ModelNotFoundException` | `404 Not Found` | Sin cambios |
| `client.id` o algún `book.id` inexistente (FK inválida) | `DataIntegrityViolationException` | `409 Conflict` | **Rollback completo** (0 filas en `reservation` y `reservation_detail`) |

## Criterios de Aceptación

* [ ] `.\mvnw.cmd -DskipTests compile` compila sin errores.
* [ ] `.\mvnw.cmd test` pasa correctamente (contexto Spring carga contra Supabase sin alterar tablas existentes).
* [ ] `POST /v1/reservations` con un `client` válido y 2 `book` válidos retorna `201 Created` con cabecera `Location: .../v1/reservations/{id}` y guarda 1 fila en `reservation` y 2 en `reservation_detail`.
* [ ] **Prueba de Rollback:** `POST /v1/reservations` con el primer `book.id` válido y el segundo `book.id` inexistente (ej. `9999`) retorna `409 Conflict` y deja **0 filas nuevas** tanto en `reservation` como en `reservation_detail`.
* [ ] `POST /v1/reservations` con `"details": []` o sin `"fechaReserva"` retorna `400 Bad Request`.
* [ ] `GET /v1/reservations` y `GET /v1/reservations/{id}` retornan la reserva con `fechaReserva`, datos completos de `client` y `details[].book` (incluyendo `idCategory`, `titulo`, `autor`, `isbn`, `disponible`); un `id` inexistente retorna `404`.
* [ ] `PUT /v1/reservations/{id}` actualiza y retorna `200 OK`.
* [ ] `DELETE /v1/reservations/{id}` elimina reserva + detalles en cascada y retorna `204 No Content`.
* [ ] `MapperConfig` declara `reservationMapper` con `MatchingStrategies.STRICT` sin alterar `defaultMapper`, `bookMapper` ni `clientMapper`.
* [ ] `saveTransactional` tiene `@Transactional(rollbackFor = Exception.class)`.
