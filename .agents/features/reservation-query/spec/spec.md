# Listado y Búsqueda de Reservas (Reservation Query)

| | |
| --- | --- |
| **Status** | Draft — Pendiente de implementación |
| **Date** | 2026-12-04 |
| **Scope** | `biblioteca-backend` + `biblioteca-frontend` |
| **Affects** | `IReservationRepo`, `IReservationService`, `ReservationServiceImpl`, `ReservationController`, `ResponseExceptionHandler`, `FilterReservationDTO`, `ReservationService`, `ReservationSearchForm`, `ReservationSearchStore`, `ReservationComponent`, `ReservationDetailDialogComponent`, `app.routes.ts` |

> La **Parte 1** es la especificación; la **Parte 2** registra lo implementado y verificado después de ejecutar este documento.

---

# Part 1 — Specification

## Problem

Las reservas ya se pueden crear desde `/pages/reservation-wizard`, pero en la interfaz aún no existe una pantalla para listarlas ni consultarlas por cliente o rango de fechas. Además, el menú lateral (`layout.component.html`) ya apunta al enlace **Reservas** (`/pages/reservation`), cuya ruta todavía no está registrada.

Esta funcionalidad cubre dos requisitos directos del Examen Final:
1. *"Listar las reservas registradas mostrando como mínimo: fecha, cliente y libros reservados"*
2. *"Permitir consultar las reservas de un cliente"*

## Goal

Implementar los endpoints de consulta JPQL sobre `Reservation` en el backend y la pantalla `/pages/reservation` en el frontend con carga inicial completa, pestañas de búsqueda (**Por Cliente** y **Por Fechas**), botón **Ver todas**, tabla de resultados (`MatTable` mostrando fecha, cliente y libros reservados) y diálogo modal de detalle (`ReservationDetailDialogComponent`).

## Scope

En alcance:

* Consultas JPQL en `IReservationRepo`: búsqueda por cliente (`cedula` o coincidencia parcial en `nombres` / `apellidos`) y búsqueda por rango de fechas (`BETWEEN`).
* Métodos en `IReservationService` / `ReservationServiceImpl` y endpoints en `ReservationController`:
  * `POST /v1/reservations/search/client`
  * `GET /v1/reservations/search/dates`
* Manejo de `DateTimeParseException` → `400 BAD_REQUEST` en `ResponseExceptionHandler`.
* Modelo `FilterReservationDTO`, ampliación de `ReservationService`, formulario `ReservationSearchForm` y store `ReservationSearchStore`.
* Pantalla `ReservationComponent` (`/pages/reservation`) y modal `ReservationDetailDialogComponent`.
* Registro de ruta lazy `pages/reservation` en `app.routes.ts`.

Fuera de alcance:

* Editar o eliminar reservas desde esta pantalla.
* Endpoint adicional para consultar libros por separado (el `ReservationDTO` devuelto ya incluye `client` y `details[].book` completos).
* Modificar `IGenericRepo`, `ICRUD`, `CRUDImpl`, `GenericService` o `LayoutComponent`.
* No agregar `standalone: true`, `CUSTOM_ELEMENTS_SCHEMA` ni `ChangeDetectionStrategy.OnPush`.
* Todo texto visible de UI, etiquetas, notificaciones y comentarios debe estar en **español**.

## Backend Contract & Queries

### Endpoints

```text
GET  /v1/reservations                  -> 200 OK + ReservationDTO[] (ya existente)
POST /v1/reservations/search/client    -> 200 OK + ReservationDTO[]
GET  /v1/reservations/search/dates     -> 200 OK + ReservationDTO[]
```

1. **`POST /v1/reservations/search/client`**
   * Cuerpo `application/json` (`record FilterReservationDTO(String cedula, String fullname)` declarado dentro de `ReservationController`, sin `@Valid`):
     * `cedula` (`String`, opcional): igualdad exacta contra `r.client.cedula`.
     * `fullname` (`String`, opcional): coincidencia parcial (`LIKE %...%`) insensible a mayúsculas/minúsculas contra `r.client.nombres` o `r.client.apellidos`.
   * Combinados con **`OR`** (si ambos campos llegan con valor, devuelve la unión).
   * En el controlador, normalizar cadenas vacías o solo espacios a `null` antes de delegar al servicio para evitar `LIKE '%%'` si algún cliente HTTP envía `""`.

2. **`GET /v1/reservations/search/dates?date1=...&date2=...`**
   * Query params requeridos `date1` y `date2` en formato ISO local sin zona horaria: `yyyy-MM-dd'T'HH:mm:ss`.
   * Se parsean con `LocalDateTime.parse(...)`. Una fecha mal formada o sin componente de hora debe responder **`400 Bad Request`** (capturada por `ResponseExceptionHandler`), nunca `500`.

### Consultas JPQL (`IReservationRepo`)

Para evitar errores de inferencia de tipos en PostgreSQL / Hibernate cuando `:cedula` o `:fullname` llegan como `null`, usar `CAST(... AS string)` y guardas `IS NOT NULL`:

```java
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
```

## Decisions

**Carga inicial de reservas + botón *Ver todas*.**
Al abrir `/pages/reservation`, `ReservationSearchStore` carga todas las reservas (`GET /v1/reservations`) para mostrar el listado inmediatamente. Un botón **Ver todas** limpia los filtros del formulario y recarga el listado completo.

**Dos modos de búsqueda excluyentes mediante `MatTabGroup`.**
Una única vista con `MatTabGroup` (`$tabGroup = viewChild(MatTabGroup)`): Pestaña 0 (*Por Cliente*) y Pestaña 1 (*Por Fechas*), con un botón **Buscar** que despacha según `selectedIndex`. Los resultados de ambos modos escriben en el mismo signal `$reservations` del store.

**Rango de fechas hasta el final del día (`23:59:59`).**
`MatDateRangePicker` devuelve instancias `Date` a las `00:00:00` locales. Para incluir reservas registradas con hora durante el último día del rango (incluida una búsqueda del mismo día), el frontend formatea `startDate` con `formatDate(startDate, "yyyy-MM-dd'T'00:00:00", 'en-US')` y `endDate` con `formatDate(endDate, "yyyy-MM-dd'T'23:59:59", 'en-US')`.

**Campos vacíos en búsqueda por cliente viajan como `null`.**
Si el usuario busca solo por `cedula`, `fullname` se envía `null` (y viceversa), manteniendo la semántica `OR` sin devolver registros no deseados.

**El diálogo de detalle lee directamente `Reservation`.**
`ReservationDetailDialogComponent` recibe `Reservation` vía `MAT_DIALOG_DATA` y muestra `client`, `fechaReserva` y `details[].book` sin peticiones HTTP adicionales.

## Expected Files

### Backend (`biblioteca-backend/src/main/java/com/biblioteca/`)

1. `repo/IReservationRepo.java`
   * Agregar `searchByClient(@Param("cedula") String cedula, @Param("fullname") String fullname)` y `searchByDates(@Param("date1") LocalDateTime date1, @Param("date2") LocalDateTime date2)`.
2. `service/IReservationService.java`
   * Declarar `List<Reservation> searchByClient(String cedula, String fullname);` y `List<Reservation> searchByDates(LocalDateTime date1, LocalDateTime date2);`.
3. `service/impl/ReservationServiceImpl.java`
   * Implementar ambos métodos delegando en `repo`.
4. `controller/ReservationController.java`
   * Declarar `public record FilterReservationDTO(String cedula, String fullname) {}`.
   * Agregar `POST /search/client` (normalizando cadenas en blanco a `null`) y `GET /search/dates` parseando `date1` y `date2` con `LocalDateTime.parse(...)`, mapeando los resultados a `ReservationDTO`.
5. `exception/ResponseExceptionHandler.java`
   * Agregar `@ExceptionHandler(DateTimeParseException.class)` devolviendo `HttpStatus.BAD_REQUEST` con `CustomErrorTemplate` (*"Formato de fecha inválido; use yyyy-MM-ddTHH:mm:ss"*).

### Frontend (`biblioteca-frontend/src/app/`)

1. `model/filter-reservation-dto.ts`
   * Exportar:
     ```ts
     export class FilterReservationDTO {
       constructor(
         public cedula: string | null,
         public fullname: string | null,
       ) {}
     }
     ```
2. `services/reservation.service.ts`
   * Agregar sin sobrescribir métodos heredados:
     * `searchByClient(dto: FilterReservationDTO)` → `this.http.post<Reservation[]>(`${this.url}/search/client`, dto)`
     * `searchDates(date1: string, date2: string): HttpResourceRequest` → construye `HttpParams` (`date1`, `date2`) y retorna `{ url: `${this.url}/search/dates`, params }`.
3. `store/reservation-search.store.ts`
   * `@Service({ autoProvided: false })`.
   * Señales y recursos:
     * `readonly $reservations = signal<Reservation[]>([]);`
     * `private readonly $datesRequest = signal<{ date1: string; date2: string } | undefined>(undefined);`
     * `private readonly $mode = signal<'all' | 'dates' | 'client'>('all');`
     * `readonly allResource = httpResource<Reservation[]>(() => this.reservationService.resourceUrl, { defaultValue: [] });`
     * `readonly datesResource = httpResource<Reservation[]>(() => { const req = this.$datesRequest(); return req ? this.reservationService.searchDates(req.date1, req.date2) : undefined; });`
     * `readonly $loading = () => (this.$mode() === 'all' && this.allResource.isLoading()) || (this.$mode() === 'dates' && this.datesResource.isLoading());`
   * Efectos en `constructor()` para sincronizar `allResource` cuando `$mode() === 'all'` y `datesResource` cuando `$mode() === 'dates'`.
   * Métodos `loadAll()`, `searchByDates(date1, date2)` y `searchByClient(dto)`.
4. `pages/forms/reservation-search.form.ts`
   * `@Service({ autoProvided: false })` con Signal Forms (`form`, `maxLength` de `@angular/forms/signals`):
     * `ReservationSearchModel`: `{ cedula: string; fullname: string; startDate: Date | null; endDate: Date | null }`.
     * `maxLength(path.cedula, 15)`, `maxLength(path.fullname, 70)`.
     * `isClientValid()`: al menos `cedula` o `fullname` no vacíos y válidos.
     * `isDatesValid()`: `startDate !== null && endDate !== null`.
     * `value()` y `reset()`.
5. `pages/reservation/reservation-detail-dialog/reservation-detail-dialog.component.{ts,html,css}`
   * Inyecta `MAT_DIALOG_DATA` tipado como `Reservation`.
   * Muestra en `<h2 mat-dialog-title>` *Detalle de la Reserva* (con `#{{ reservation.id }}`), en `<mat-dialog-content>`: datos del cliente (`nombres apellidos`, `cédula`, `email`), `Fecha` (`DatePipe: 'dd/MM/yyyy HH:mm'`) y `<mat-list>` de `reservation.details` mostrando por cada libro `titulo`, `autor` e `ISBN` (con `@empty` si no hubiera detalles). En `<mat-dialog-actions align="end">`: botón **Cerrar** (`mat-button mat-dialog-close`).
6. `pages/reservation/reservation.component.{ts,html,css}`
   * `providers: [ReservationSearchForm, ReservationSearchStore, provideNativeDateAdapter()]`.
   * `protected readonly $tabGroup = viewChild(MatTabGroup);`
   * `protected readonly dataSource = new MatTableDataSource<Reservation>();`
   * `protected readonly displayedColumns = ['fechaReserva', 'client', 'libros', 'actions'];`
   * `effect()` que copia `this.searchStore.$reservations()` a `this.dataSource.data` (y opcionalmente vincula `MatPaginator` si se incluye).
   * `search()`: si `$tabGroup()?.selectedIndex === 0` ejecuta `searchByClient()` (validando `isClientValid()`; si falla, `MatSnackBar` *"Ingrese una cédula o un nombre para buscar"*); en otro caso ejecuta `searchByDates()` (validando `isDatesValid()`; si falla, `MatSnackBar` *"Seleccione un rango de fechas"*, formateando `startDate` con `"yyyy-MM-dd'T'00:00:00"` y `endDate` con `"yyyy-MM-dd'T'23:59:59"`).
   * `showAll()`: resetea `searchForm.reset()` y llama `searchStore.loadAll()`.
   * `viewDetails(reservation: Reservation)`: abre `ReservationDetailDialogComponent` con `data: reservation`, `width: '600px'`, `maxWidth: '95vw'`.
   * Plantilla HTML:
     * `mat-tab-group` con pestaña **Por Cliente** (`Cédula` y `Nombre o Apellido`, mostrando mensajes de `maxLength` en rojo) y pestaña **Por Fechas** (`MatDateRangeInput` con `[formField]` en `matStartDate`/`matEndDate` — comprobar en navegador compatibilidad CVA de Signal Forms en rango de fechas o usar enlace reactivo compatible).
     * Botones **Buscar** y **Ver todas**.
     * `MatTable` mostrando:
       * `FECHA`: `{{ row.fechaReserva | date: 'dd/MM/yyyy HH:mm' }}`
       * `CLIENTE`: `{{ row.client?.nombres }} {{ row.client?.apellidos }} ({{ row.client?.cedula }})`
       * `LIBROS RESERVADOS`: lista resumida de títulos (`@for (d of row.details; track d.id ?? $index)` separados por coma o `<mat-chip-set>`/`<ul>`)
       * `ACCIONES`: botón **Ver detalle** (`(click)="viewDetails(row)"`)
7. `app.routes.ts`
   * Registrar ruta lazy:
     ```ts
     {
       path: 'pages/reservation',
       loadComponent: () =>
         import('./pages/reservation/reservation.component').then(
           (m) => m.ReservationComponent,
         ),
     }
     ```

## Acceptance Criteria

* [ ] El menú lateral (*Reservas*) navega a `/pages/reservation` y carga automáticamente todas las reservas existentes.
* [ ] La tabla muestra fecha, cliente (`nombres apellidos` + `cédula`) y los libros reservados de cada fila.
* [ ] En la pestaña **Por Cliente**, buscar por cédula exacta devuelve solo las reservas de ese cliente.
* [ ] Buscar por nombre/apellido parcial (en mayúsculas o minúsculas) devuelve las reservas coincidentes.
* [ ] Buscar con campos vacíos muestra `MatSnackBar` y no ejecuta petición HTTP.
* [ ] En la pestaña **Por Fechas**, buscar por rango devuelve todas las reservas comprendidas entre `startDate 00:00:00` y `endDate 23:59:59`.
* [ ] Una petición directa a `/v1/reservations/search/dates` con fecha sin hora responde `400 Bad Request`, no `500`.
* [ ] Presionar **Ver todas** limpia los filtros y recarga el listado completo.
* [ ] Presionar **Ver detalle** abre `ReservationDetailDialogComponent` mostrando cliente, fecha y los libros reservados (`titulo`, `autor`, `ISBN`).
* [ ] En `biblioteca-backend/`: `.\mvnw.cmd -DskipTests compile` y `.\mvnw.cmd test` pasan con código `0`.
* [ ] En `biblioteca-frontend/`: `npx ngc --noEmit -p tsconfig.app.json`, `npm test -- --watch=false` y `npm run build` pasan con código `0`.

---

# Part 2 — Implementation

> Completar después de implementar. Distinguir claramente lo que se compiló/construyó de lo que se probó en ejecución contra el backend y en el navegador.

## Files

### Backend (`biblioteca-backend/src/main/java/com/biblioteca/`)

- Modificado `repo/IReservationRepo.java`: agregadas las consultas JPQL `searchByClient(@Param("cedula") String cedula, @Param("fullname") String fullname)` (con guardas `IS NOT NULL` y `CAST(:fullname AS string)`) y `searchByDates(@Param("date1") LocalDateTime date1, @Param("date2") LocalDateTime date2)`.
- Modificado `service/IReservationService.java`: declarados `searchByClient(String cedula, String fullname)` y `searchByDates(LocalDateTime date1, LocalDateTime date2)`.
- Modificado `service/impl/ReservationServiceImpl.java`: implementados ambos métodos delegando en `repo`.
- Modificado `controller/ReservationController.java`: declarado `public record FilterReservationDTO(String cedula, String fullname) {}`, agregados `@PostMapping("/search/client")` (normalizando cadenas en blanco a `null` y recortando espacios) y `@GetMapping("/search/dates")` (parseando `date1` y `date2` con `LocalDateTime.parse(...)`), mapeando los resultados a `ReservationDTO`.
- Modificado `exception/ResponseExceptionHandler.java`: agregado `@ExceptionHandler(DateTimeParseException.class)` retornando `400 BAD_REQUEST` con `CustomErrorTemplate` (*"Formato de fecha inválido; use yyyy-MM-ddTHH:mm:ss"*).

### Frontend (`biblioteca-frontend/src/app/`)

- Creado `model/filter-reservation-dto.ts`: clase `FilterReservationDTO(cedula: string | null, fullname: string | null)`.
- Modificado `services/reservation.service.ts`: agregados `searchByClient(dto: FilterReservationDTO)` y `searchDates(date1: string, date2: string): HttpResourceRequest`.
- Creado `store/reservation-search.store.ts`: `@Service({ autoProvided: false })` con `allResource`, `datesResource`, `$reservations`, `$loading` (incluyendo estado de carga para cliente, fechas y carga inicial), efectos de sincronización y métodos `loadAll()`, `searchByDates(date1, date2)` (re-disparando `datesResource.reload()` si los parámetros coinciden) y `searchByClient(dto)`.
- Creado `pages/forms/reservation-search.form.ts`: `@Service({ autoProvided: false })` con Signal Forms (`cedula` con `maxLength(15)`, `fullname` con `maxLength(70)`, `startDate`, `endDate`), `isClientValid()`, `isDatesValid()`, `value()` y `reset()`.
- Creado `pages/reservation/reservation-detail-dialog/reservation-detail-dialog.component.{ts,html,css}`: modal `MatDialog` que recibe `Reservation` vía `MAT_DIALOG_DATA` y muestra datos del cliente, fecha (`dd/MM/yyyy HH:mm`) y lista de libros (`titulo`, `autor`, `ISBN`).
- Creado `pages/reservation/reservation.component.{ts,html,css}`: vista con `MatTabGroup` (*Por Cliente* y *Por Fechas*), botones *Buscar* y *Ver todas*, `MatTable` (`FECHA`, `CLIENTE`, `LIBROS RESERVADOS`, `ACCIONES`), `MatPaginator` y apertura de `ReservationDetailDialogComponent`.
- Modificado `app.routes.ts`: registrada la ruta lazy `pages/reservation`.

## Deviations from Part 1

Sin desviaciones respecto a la Parte 1. (Nota: en `reservation-search.store.ts` se añadió `$clientLoading` para reflejar el estado de carga durante `searchByClient`, y `ReservationComponent` vincula `MatPaginator` opcional contemplado en la especificación).

## Verification

### Compilación, pruebas y build ejecutados

- **Backend (`biblioteca-backend/`)**:
  - `.\mvnw.cmd -DskipTests compile`: **exit code 0** (37 archivos Java compilados).
  - `.\mvnw.cmd test`: **exit code 0** — 1 prueba ejecutada (`BibliotecaBackendApplicationTests.contextLoads`) conectando con PostgreSQL en Supabase, 0 fallos, 0 omitidas. Nota: no existen pruebas unitarias ni de integración específicas para las consultas JPQL `searchByClient` / `searchByDates` ni para `DateTimeParseException`.
- **Frontend (`biblioteca-frontend/`)**:
  - `npx ngc --noEmit -p tsconfig.app.json`: **exit code 0** (valida también la compatibilidad en compilación de `[formField]` sobre `matStartDate` y `matEndDate`).
  - `npm test -- --watch=false`: **exit code 0** — 1 archivo de prueba (`src/app/app.spec.ts`), 2 pruebas aprobadas (`should create the app`, `should render layout toolbar title`). Nota: no existen pruebas unitarias específicas para `ReservationComponent`, `ReservationDetailDialogComponent`, `ReservationSearchStore` ni `ReservationSearchForm`.
  - `npm run build`: **exit code 0** (ejecutado con acceso a red para el inlining de Google Fonts `Roboto`; chunk inicial de 982.26 kB con advertencia frente al umbral de 500.00 kB y dentro del límite de error de 1.00 MB, más chunk diferido `reservation-component` de 55.77 kB en `dist/biblioteca-frontend`).

### Pruebas en ejecución (backend HTTP y navegador)

- **No ejecutadas en esta sesión**: no se levantó el servidor Spring Boot (`spring-boot:run`) ni se probó la aplicación en navegador (`ng serve`) para verificar de extremo a extremo la navegación desde el menú lateral, las consultas reales contra PostgreSQL (`POST /v1/reservations/search/client`, `GET /v1/reservations/search/dates`, `400 Bad Request` ante fecha sin hora), el funcionamiento en runtime de `[formField]` con `MatDateRangeInput`, ni el diálogo modal de detalle.
