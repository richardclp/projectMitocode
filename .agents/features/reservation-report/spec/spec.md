# Estadísticas de Reservas y Base de Reportes (Reservation Report)

| | |
| --- | --- |
| **Status** | Draft — Pendiente de implementación |
| **Date** | 2026-12-04 |
| **Scope** | `biblioteca-backend` + `biblioteca-frontend` (+ script SQL para Supabase PostgreSQL) |
| **Affects** | `fn_reservations_by_date.sql`, `IReservationProcDTO`, `IReservationRepo`, `IReservationService`, `ReservationServiceImpl`, `ReservationController`, `ReportComponent`, `app.routes.ts`, `layout.component.html` |

> La **Parte 1** es la especificación; la **Parte 2** registra lo implementado y verificado después de ejecutar este documento.

---

# Part 1 — Specification

## Problem

Para la siguiente fase (gráficos con Chart.js y exportación PDF en Clase 08), el sistema necesita agregar reservas por fecha desde PostgreSQL de forma eficiente y contar con la pantalla base `/pages/report` integrada en el menú lateral.

## Goal

1. Definir y versionar la función PL/pgSQL `fn_reservations_by_date()` para Supabase PostgreSQL.
2. Exponer `GET /v1/reservations/callProcedureProjection` en `biblioteca-backend` utilizando **JPA Projection (`IReservationProcDTO`)** sobre `@Query(..., nativeQuery = true)`.
3. Crear la pantalla base `ReportComponent` en `/pages/report` con su enlace **Reportes** en `LayoutComponent`, dejando preparado el esqueleto visual (selector de gráficos y botones PDF en español) para la Clase 08.

## Scope

En alcance:

* Script SQL `biblioteca-backend/src/main/resources/sql/fn_reservations_by_date.sql` con la función PL/pgSQL `fn_reservations_by_date()`.
* Interfaz de proyección `com.biblioteca.dto.IReservationProcDTO`.
* Consulta nativa en `IReservationRepo`, método en `IReservationService` / `ReservationServiceImpl` y endpoint `GET /v1/reservations/callProcedureProjection` en `ReservationController`.
* Componente `ReportComponent` (`pages/report/report.component.{ts,html,css}`) en `biblioteca-frontend`.
* Ruta lazy `pages/report` en `app.routes.ts` y botón **Reportes** (`routerLink="/pages/report"`, ícono `bar_chart`) en `layout.component.html`.

Fuera de alcance:

* Métodos `callProcedureManual` (`Object[]`) o `callProcedureNative` (DTO concreto) — se implementa únicamente el enfoque recomendado con JPA Projection.
* Instalación de `chart.js`, generación real de gráficos o exportación PDF (pertenece a la Clase 08).
* Ejecutar cambios directos contra Supabase desde Java (`ddl-auto: update` no crea funciones PL/pgSQL; el script SQL se ejecuta manualmente en Supabase SQL Editor).
* No agregar `standalone: true`, `CUSTOM_ELEMENTS_SCHEMA` ni `ChangeDetectionStrategy.OnPush`.
* Todo texto visible de UI, etiquetas y comentarios debe estar en **español**.

## Database & Backend Contract

### Función PostgreSQL (`fn_reservations_by_date`)

```sql
CREATE OR REPLACE FUNCTION fn_reservations_by_date()
RETURNS TABLE (quantity INT, reservationdate TEXT)
AS $$
BEGIN
  RETURN QUERY
  SELECT (count(*)::int) AS quantity,
         to_char(r.fecha_reserva, 'dd/MM/yyyy') AS reservationdate
  FROM reservation r
  GROUP BY to_char(r.fecha_reserva, 'dd/MM/yyyy')
  ORDER BY min(r.fecha_reserva) ASC;
END;
$$ LANGUAGE plpgsql;
```

### Notas clave de SQL y JPA Projection

* `count(*)::int` castea `bigint` (`int8`) a `INT` para coincidir con `Integer getQuantity()`.
* El alias `reservationdate` en minúsculas coincide con `String getReservationdate()` de Spring Data JPA Projection.
* `ORDER BY min(r.fecha_reserva) ASC` garantiza orden cronológico real en lugar de orden alfabético por cadena `'dd/MM/yyyy'`.

### Endpoint

```text
GET /v1/reservations/callProcedureProjection -> 200 OK + IReservationProcDTO[]
```

Ejemplo de respuesta JSON:

```json
[
  {
    "quantity": 2,
    "reservationdate": "03/12/2026"
  },
  {
    "quantity": 1,
    "reservationdate": "04/12/2026"
  }
]
```

## Decisions

**Solo JPA Projection (`IReservationProcDTO`).**
Evita el mapeo manual frágil con `List<Object[]>` y evita requerir `@SqlResultSetMapping` / `@NamedNativeQuery` en la entidad `Reservation`.

**Orden cronológico en la función almacenada.**
Ordenar por `min(r.fecha_reserva) ASC` evita que el eje X de los gráficos futuros quede desordenado cuando haya reservas de distintos meses o años.

**Esqueleto preparado sin librerías externas aún.**
`ReportComponent` solo importa `MatButtonModule` y `MatDividerModule`, manteniendo el bundle ligero hasta incorporar Chart.js y PDF en la Clase 08.

## Expected Files

### Backend (`biblioteca-backend/`)

1. `src/main/resources/sql/fn_reservations_by_date.sql`
   * Contiene el script `CREATE OR REPLACE FUNCTION fn_reservations_by_date() ...` documentado arriba.
2. `src/main/java/com/biblioteca/dto/IReservationProcDTO.java`
   ```java
   package com.biblioteca.dto;

   // Proyección JPA para estadísticas agregadas de reservas por fecha
   public interface IReservationProcDTO {
       Integer getQuantity();
       String getReservationdate();
   }
   ```
3. `src/main/java/com/biblioteca/repo/IReservationRepo.java`
   * Agregar:
     ```java
     @Query(value = "select * from fn_reservations_by_date()", nativeQuery = true)
     List<IReservationProcDTO> callProcedureOrFunctionProjection();
     ```
4. `src/main/java/com/biblioteca/service/IReservationService.java`
   * Declarar: `List<IReservationProcDTO> callProcedureOrFunctionProjection();`
5. `src/main/java/com/biblioteca/service/impl/ReservationServiceImpl.java`
   * Implementar delegando en `repo.callProcedureOrFunctionProjection()`.
6. `src/main/java/com/biblioteca/controller/ReservationController.java`
   * Agregar:
     ```java
     @GetMapping("/callProcedureProjection")
     public ResponseEntity<List<IReservationProcDTO>> callProcedureProjection() {
         return ResponseEntity.ok(service.callProcedureOrFunctionProjection());
     }
     ```

### Frontend (`biblioteca-frontend/src/app/`)

1. `pages/report/report.component.ts`
   * Componente standalone con `imports: [MatButtonModule, MatDividerModule]`, `selector: 'app-report'`, `templateUrl: './report.component.html'`, `styleUrl: './report.component.css'`.
2. `pages/report/report.component.html`
   * Estructura base en español lista para Clase 08:
     * Título `<h2>Reportes de Reservas</h2>`.
     * Barra de botones de tipo de gráfico (`mat-flat-button`, `type="button"`): `Líneas`, `Barras`, `Dona`, `Radar`, `Pastel`.
     * Contenedor `<div [hidden]="true"><canvas id="canvas"></canvas></div>`.
     * `<mat-divider></mat-divider>`.
     * Barra de acciones PDF (`mat-flat-button`, `type="button"`): `Ver Reporte PDF` y `Descargar Reporte PDF`.
3. `pages/report/report.component.css`
   * Espaciado limpio para los grupos de botones y el divisor.
4. `app.routes.ts`
   * Agregar ruta lazy:
     ```ts
     {
       path: 'pages/report',
       loadComponent: () =>
         import('./pages/report/report.component').then(
           (m) => m.ReportComponent,
         ),
     }
     ```
5. `pages/layout/layout.component.html`
   * Agregar dentro de `<mat-sidenav>`, después de **Reservas**:
     ```html
     <button
       class="myButton"
       [routerLinkActive]="['active']"
       mat-menu-item
       type="button"
       (click)="sidenav.toggle()"
       routerLink="/pages/report"
     >
       <mat-icon>bar_chart</mat-icon>
       <span>Reportes</span>
     </button>
     <mat-divider></mat-divider>
     ```

## Acceptance Criteria

* [ ] Existe `biblioteca-backend/src/main/resources/sql/fn_reservations_by_date.sql` con la función SQL válida para PostgreSQL.
* [ ] `IReservationProcDTO`, `IReservationRepo`, `IReservationService`, `ReservationServiceImpl` y `ReservationController` exponen `GET /v1/reservations/callProcedureProjection`.
* [ ] El enlace **Reportes** en el menú lateral navega a `/pages/report` mediante carga diferida (`loadComponent`).
* [ ] `ReportComponent` renderiza los botones de tipo de gráfico, el `<canvas id="canvas">` oculto inicialmente y los botones de PDF en español sin errores en consola.
* [ ] En `biblioteca-backend/`: `.\mvnw.cmd -DskipTests compile` y `.\mvnw.cmd test` pasan con código `0`.
* [ ] En `biblioteca-frontend/`: `npx ngc --noEmit -p tsconfig.app.json`, `npm test -- --watch=false` y `npm run build` pasan con código `0`.

## Prerequisites (para prueba en runtime)

* Ejecutar manualmente el contenido de `biblioteca-backend/src/main/resources/sql/fn_reservations_by_date.sql` en el **SQL Editor de Supabase** antes de invocar `/v1/reservations/callProcedureProjection`.

---

# Part 2 — Implementation

> Completar después de implementar. Distinguir claramente lo que se compiló/construyó de lo que se probó en ejecución contra el backend/Supabase y en el navegador.

## Files

### Backend (`biblioteca-backend/`)

- Creado `src/main/resources/sql/fn_reservations_by_date.sql`: script PL/pgSQL `fn_reservations_by_date()` devolviendo `TABLE (quantity INT, reservationdate TEXT)` ordenado cronológicamente por `min(r.fecha_reserva) ASC`.
- Creado `src/main/java/com/biblioteca/dto/IReservationProcDTO.java`: interfaz de proyección JPA (`getQuantity()`, `getReservationdate()`).
- Modificado `src/main/java/com/biblioteca/repo/IReservationRepo.java`: agregado `callProcedureOrFunctionProjection()` con `@Query(value = "select * from fn_reservations_by_date()", nativeQuery = true)`.
- Modificado `src/main/java/com/biblioteca/service/IReservationService.java`: declarado `List<IReservationProcDTO> callProcedureOrFunctionProjection();`.
- Modificado `src/main/java/com/biblioteca/service/impl/ReservationServiceImpl.java`: implementado `callProcedureOrFunctionProjection()` delegando en `repo`.
- Modificado `src/main/java/com/biblioteca/controller/ReservationController.java`: agregado `@GetMapping("/callProcedureProjection")`.

### Frontend (`biblioteca-frontend/src/app/`)

- Creado `pages/report/report.component.ts`: componente standalone con `imports: [MatButtonModule, MatDividerModule]`, `selector: 'app-report'`.
- Creado `pages/report/report.component.html`: título *Reportes de Reservas*, botones `Líneas`, `Barras`, `Dona`, `Radar`, `Pastel`, contenedor oculto `<div [hidden]="true"><canvas id="canvas"></canvas></div>`, `<mat-divider>` y botones `Ver Reporte PDF` / `Descargar Reporte PDF`.
- Creado `pages/report/report.component.css`: estilos `.report-container` y `.button-group`.
- Modificado `app.routes.ts`: agregada ruta lazy `pages/report`.
- Modificado `pages/layout/layout.component.html`: agregado botón **Reportes** (`routerLink="/pages/report"`, ícono `bar_chart`) y `<mat-divider>` en el `<mat-sidenav>`.

## Deviations from Part 1

Sin desviaciones respecto a la Parte 1.

## Verification

### Compilación, pruebas y build ejecutados

- **Backend (`biblioteca-backend/`)**:
  - `.\mvnw.cmd -DskipTests compile`: **exit code 0** (38 archivos Java compilados; recurso SQL copiado a `target/classes/sql/fn_reservations_by_date.sql`).
  - `.\mvnw.cmd test`: **exit code 0** — 1 prueba ejecutada (`BibliotecaBackendApplicationTests.contextLoads`) conectando con PostgreSQL en Supabase, 0 fallos, 0 omitidas. Nota: no existen pruebas específicas que invoquen `GET /v1/reservations/callProcedureProjection` ni `fn_reservations_by_date()`.
- **Frontend (`biblioteca-frontend/`)**:
  - `npx ngc --noEmit -p tsconfig.app.json`: **exit code 0**.
  - `npm test -- --watch=false`: **exit code 0** — 1 archivo de prueba (`src/app/app.spec.ts`), 2 pruebas aprobadas (`should create the app`, `should render layout toolbar title`). Nota: no existen pruebas unitarias específicas para `ReportComponent`.
  - `npm run build`: **exit code 0** (ejecutado con acceso a red para el inlining de Google Fonts `Roboto`; chunk inicial de 984.75 kB con advertencia frente al umbral de 500.00 kB y dentro del límite de error de 1.00 MB, más chunk diferido `report-component` de 1.25 kB en `dist/biblioteca-frontend`).

### Pruebas en ejecución (Supabase SQL, backend HTTP y navegador)

- **No ejecutadas en esta sesión**: no se ejecutó `fn_reservations_by_date.sql` en el SQL Editor de Supabase (requisito previo manual indicado en la Parte 1), no se levantó el servidor Spring Boot (`spring-boot:run`) para probar `GET /v1/reservations/callProcedureProjection`, ni se abrió la aplicación en navegador (`ng serve`) para verificar `/pages/report` y el enlace **Reportes** del menú lateral.
