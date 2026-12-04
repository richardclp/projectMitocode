# Wizard de Registro de Reservas (Reservation Wizard)

| | |
| --- | --- |
| **Status** | Draft — Pendiente de implementación |
| **Date** | 2026-12-04 |
| **Scope** | `biblioteca-backend` (ajuste menor en `MapperConfig`) + `biblioteca-frontend` |
| **Affects** | `MapperConfig`, `Reservation`, `ReservationDetail`, `ReservationService`, `ReservationWizardStore`, `ReservationWizardForm`, `ReservationWizardComponent`, `app.routes.ts` |

> La **Parte 1** es la especificación; la **Parte 2** registra lo implementado y verificado después de ejecutar este documento.

---

# Part 1 — Specification

## Problem

El registro de una reserva de biblioteca involucra seleccionar un cliente, definir la fecha de reserva y elegir uno o más libros disponibles para generar los registros de detalle (`Reservation` + `ReservationDetail`) en una sola operación atómica. Un formulario plano o modal simple no separa bien la cabecera del catálogo filtrable de libros ni permite revisar el resumen antes de confirmar.

El menú lateral (`biblioteca-frontend/src/app/pages/layout/layout.component.html`) ya incluye el botón **Registrar Reserva** apuntando a `/pages/reservation-wizard`, pero la ruta y su componente aún no existen.

## Goal

Implementar la pantalla `/pages/reservation-wizard` mediante un **Wizard de 3 pasos con `MatStepper`** que permita seleccionar cliente y fecha, elegir uno o más libros disponibles (bloqueando visual y funcionalmente los no disponibles), revisar el resumen y confirmar la operación en **una única petición transaccional (`POST /v1/reservations`)**, además de asegurar el mapeo `Book <-> BookDTO` en `MapperConfig.reservationMapper()`.

## Scope

En alcance:

* Ajuste preventivo en `biblioteca-backend/.../config/MapperConfig.java` (`reservationMapper()`) para mapear explícitamente `BookDTO.idCategory <-> Book.category.id`.
* Nueva ruta `pages/reservation-wizard` en `biblioteca-frontend/src/app/app.routes.ts`.
* Modelos `Reservation` y `ReservationDetail`, servicio `ReservationService`, store `ReservationWizardStore`, formulario Signal `ReservationWizardForm` y componente `ReservationWizardComponent` (`.ts`, `.html`, `.css`).
* **Paso 1 — Cliente y Fecha**: selección de cliente (`MatSelect`) y fecha de reserva (`MatDatepicker` con fecha mínima = hoy).
* **Paso 2 — Selección de Libros**: filtro rápido por texto (título, autor o ISBN), grilla de tarjetas seleccionables (`MatCard`) con libros `disponible = false` deshabilitados, lista de seleccionados con opción de quitar, y validación manual al presionar *Siguiente* si no hay libros elegidos (`MatSnackBar`).
* **Paso 3 — Resumen y Confirmación**: resumen de solo lectura y guardado transaccional con reinicio completo del wizard tras éxito.

Fuera de alcance:

* Crear clientes o libros desde dentro del wizard.
* Listar, buscar, editar o eliminar reservas existentes (eso pertenece al Bloque 3 en `/pages/reservation`).
* Modificar `ReservationController`, `ReservationServiceImpl`, `IReservationRepo`, `GenericService`, `ICRUD`, `CRUDImpl`, `IGenericRepo` o `LayoutComponent`.
* No agregar `standalone: true`, `CUSTOM_ELEMENTS_SCHEMA` ni `ChangeDetectionStrategy.OnPush`.
* Todo texto visible de UI, etiquetas, notificaciones y comentarios debe estar en **español**.

## Backend Contract & Data Model

El endpoint transaccional ya existe en `ReservationController` (`/v1/reservations`):

* **`POST /v1/reservations`** → `201 Created` + header `Location`.
* Cuerpo `application/json` (`ReservationDTO`):
  ```json
  {
    "client": {
      "id": 1,
      "nombres": "Juan",
      "apellidos": "Pérez",
      "cedula": "12345678",
      "email": "juan@ejemplo.com"
    },
    "fechaReserva": "2026-12-04T00:00:00",
    "details": [
      {
        "book": {
          "id": 1,
          "idCategory": 1,
          "titulo": "Cien años de soledad",
          "autor": "Gabriel García Márquez",
          "isbn": "9780307474728",
          "disponible": true
        }
      }
    ]
  }
  ```

### Reglas de contrato importantes

1. **`fechaReserva` se envía como `LocalDateTime` sin zona horaria (`yyyy-MM-dd'T'HH:mm:ss`)**:
   * Usar `formatDate(date, "yyyy-MM-dd'T'HH:mm:ss", 'en-US')` de `@angular/common`. **Nunca** usar `toISOString()`, ya que añade `'Z'` y desplaza la fecha/hora a UTC.
2. **Objetos completos `Client` y `Book` desde sus catálogos**:
   * `ReservationDTO` valida `@Valid` sobre `details` y `BookDTO` exige `@NotNull idCategory`, `@NotBlank titulo`, `@NotBlank autor`, `@NotBlank isbn`, `@NotNull disponible`; `ClientDTO` exige `@NotBlank` y `@Email`. Al reutilizar los objetos obtenidos de `GET /v1/clients` y `GET /v1/books`, todas las validaciones pasan de forma natural.
3. **Ajuste en `MapperConfig.reservationMapper()`**:
   * Añadir los `TypeMap` explícitos entre `BookDTO` y `Book` (`BookDTO.idCategory <-> Book.category.id`), idénticos a `bookMapper()`, dentro del bean `reservationMapper()`.

## Decisions

**Una petición, una transacción.**
`POST /v1/reservations` invoca `ReservationServiceImpl.saveTransactional`, asignando la referencia inversa `d.setReservation(reservation)` y guardando cabecera + detalles en cascada.

**Libros con `disponible = false` se muestran deshabilitados en el Paso 2.**
El catálogo completo se muestra en tarjetas para visibilidad del bibliotecario/usuario, pero toda tarjeta con `!book.disponible` aparece atenuada, marcada como *No disponible*, con `aria-disabled="true"` y sin permitir selección ni agregarse al arreglo `$selectedBooks`.

**No se permiten libros duplicados en una misma reserva.**
`toggleBook(book)` verifica por `book.id` si ya fue seleccionado; si ya está en `$selectedBooks`, lo remueve (o permite quitarlo desde el resumen de seleccionados), garantizando que no existan filas duplicadas en `details`.

**Validación manual en el Paso 2 con `MatSnackBar`.**
El botón *Siguiente* del Paso 2 usa `(click)="nextManualStep()"` en lugar de `matStepperNext`: si `$selectedBooks().length === 0`, muestra un `MatSnackBar` (*"Debe seleccionar al menos un libro disponible"*) y permanece en el Paso 2; si hay al menos un libro, llama `this.$stepper()?.next()`.

**`GenericService` no se modifica.**
`ReservationService` extiende `GenericService<Reservation>` y únicamente añade `saveTransactional(dto: Reservation)`.

## Expected Files

### Backend (`biblioteca-backend/src/main/java/com/biblioteca/`)

1. `config/MapperConfig.java`
   * Importar `BookDTO` y `Book` (ya importados en el archivo).
   * En `reservationMapper()`, añadir:
     ```java
     mapper.createTypeMap(BookDTO.class, Book.class)
             .addMapping(BookDTO::getIdCategory, (dest, v) -> dest.getCategory().setId((Integer) v));
     mapper.createTypeMap(Book.class, BookDTO.class)
             .addMapping(src -> src.getCategory().getId(), BookDTO::setIdCategory);
     ```

### Frontend (`biblioteca-frontend/src/app/`)

1. `model/reservation-detail.ts`
   * Exportar `ReservationDetail`:
     ```ts
     import { Book } from './book';

     export interface ReservationDetail {
       id?: number;
       book: Book;
     }
     ```
2. `model/reservation.ts`
   * Exportar `Reservation`:
     ```ts
     import { Client } from './client';
     import { ReservationDetail } from './reservation-detail';

     export interface Reservation {
       id?: number;
       client: Client;
       fechaReserva: string;
       details: ReservationDetail[];
     }
     ```
3. `services/reservation.service.ts`
   * Decorado con `@Service()`, extiende `GenericService<Reservation>`:
     ```ts
     import { Service } from '@angular/core';
     import { environment } from '../../environments/environment.development';
     import { Reservation } from '../model/reservation';
     import { GenericService } from './generic.service';

     @Service()
     export class ReservationService extends GenericService<Reservation> {
       protected override url = `${environment.HOST}/v1/reservations`;

       saveTransactional(dto: Reservation) {
         return this.http.post(this.url, dto);
       }
     }
     ```
4. `store/reservation-wizard.store.ts`
   * `@Service({ autoProvided: false })`.
   * Carga `clientsResource` (`ClientService.resourceUrl`, `defaultValue: []`) y `booksResource` (`BookService.resourceUrl`, `defaultValue: []`) mediante `httpResource`.
   * Expone `$clients`, `$books` y `$loading = () => this.clientsResource.isLoading() || this.booksResource.isLoading()`.
5. `pages/forms/reservation-wizard.form.ts`
   * `@Service({ autoProvided: false })` con Signal Forms (`form`, `required` de `@angular/forms/signals`):
     * `ReservationWizardModel`: `{ idClient: number | null; fechaReserva: Date | null }`.
     * Validadores `required(path.idClient)` y `required(path.fechaReserva)`.
     * `isHeaderValid = () => this.$form.idClient().valid() && this.$form.fechaReserva().valid()`.
     * `value()` y `reset()` reiniciando `$model` y `$form().reset()`.
6. `pages/reservation-wizard/reservation-wizard.component.ts`
   * `providers: [ReservationWizardForm, ReservationWizardStore, provideNativeDateAdapter()]`.
   * Imports Angular / Material: `FormField`, `DatePipe`, `formatDate`, `NgClass`, `MatStepperModule` / `MatStepper`, `MatFormFieldModule`, `MatInputModule`, `MatSelectModule`, `MatDatepickerModule`, `MatButtonModule`, `MatIconModule`, `MatCardModule`, `MatChipsModule` (o `MatListModule`), `MatSnackBarModule` / `MatSnackBar`.
   * `$stepper = viewChild(MatStepper)`.
   * `$minDate = new Date()` (para `[min]` en el datepicker).
   * Estado reactivo:
     * `$selectedBooks = signal<Book[]>([])`
     * `$bookFilter = signal('')`
     * `$filteredBooks = computed(...)` filtrando `$books()` por `titulo`, `autor` o `isbn` en minúsculas.
     * `$step1Completed = computed(() => this.wizardForm.isHeaderValid())`
     * `$selectedClient = computed(() => this.$clients().find((c) => c.id === this.wizardForm.value().idClient))`
     * `$canSave = computed(() => this.$step1Completed() && !!this.$selectedClient() && this.$selectedBooks().length > 0)`
   * Métodos:
     * `onFilterInput(event: Event)`: actualiza `$bookFilter`.
     * `isSelected(bookId: number): boolean`
     * `toggleBook(book: Book)`: ignora si `!book.disponible`; agrega o quita según si ya está en `$selectedBooks()`.
     * `removeBook(bookId: number)`: quita el libro de `$selectedBooks()`.
     * `nextManualStep()`: si `$selectedBooks().length === 0`, muestra `MatSnackBar` (`'Debe seleccionar al menos un libro disponible'`, `'INFO'`, `{ duration: 2500 }`) y retorna; si hay selección, avanza con `this.$stepper()?.next()`.
     * `save()`: valida `$canSave()`, construye `Reservation` con `toLocalDateTime(fechaReserva)`, llama `reservationService.saveTransactional(reservation).subscribe(...)`, abre `MatSnackBar` (`'RESERVA REGISTRADA'`, `'INFO'`, `{ duration: 3000 }`) y ejecuta `cleanControls()` (resetea `wizardForm`, `$selectedBooks`, `$bookFilter`, limpia el input de filtro si existe y ejecuta `this.$stepper()?.reset()`).
7. `pages/reservation-wizard/reservation-wizard.component.html`
   * `<mat-stepper linear #stepper class="wizard">`:
     * **Paso 1 (`Cliente y Fecha`)**:
       * `<mat-form-field>` con `<mat-label>Cliente</mat-label>` y `<mat-select [formField]="wizardForm.$form.idClient">` mostrando `{{ client.nombres }} {{ client.apellidos }} — {{ client.cedula }}` + error requerido cuando está `touched()`.
       * `<mat-form-field>` con `<mat-label>Fecha de reserva</mat-label>`, `<input matInput [matDatepicker]="picker" [min]="minDate" [formField]="wizardForm.$form.fechaReserva">` + `<mat-datepicker-toggle>` + `<mat-datepicker #picker>` + error requerido cuando está `touched()`.
       * Botón **Siguiente** (`matStepperNext`, `[disabled]="!$step1Completed()"`).
     * **Paso 2 (`Selección de Libros`)**:
       * `<mat-form-field>` con `<mat-label>Buscar libro</mat-label>` e `<input matInput [value]="$bookFilter()" (input)="onFilterInput($event)" placeholder="Título, autor o ISBN">`.
       * Grilla `.book-grid` de `<mat-card>` (`@for (book of $filteredBooks(); track book.id)`):
         * Muestra `titulo`, `autor`, `ISBN` y estado (`Disponible` / `No disponible`).
         * Clases `[ngClass]="{ 'book-card-selected': isSelected(book.id), 'book-card-disabled': !book.disponible }"`.
         * `[attr.aria-disabled]="!book.disponible"`, `(click)="toggleBook(book)"`.
       * Bloque de libros seleccionados (contador y lista/chips con botón de quitar `removeBook(book.id)`).
       * Botones **Atrás** (`matStepperPrevious`) y **Siguiente** (`(click)="nextManualStep()"`).
     * **Paso 3 (`Resumen y Confirmación`)**:
       * `<dl class="review">` con Cliente (`nombres apellidos — cedula`), Fecha de reserva (`{{ wizardForm.$model().fechaReserva | date: 'dd/MM/yyyy' }}`) y lista de libros seleccionados (`titulo — autor`).
       * Botones **Atrás** (`matStepperPrevious`) y **Confirmar Reserva** (`(click)="save()"`, `[disabled]="!$canSave()"`).
8. `pages/reservation-wizard/reservation-wizard.component.css`
   * Estilos para `.wizard`, `.step-container`, `.book-grid` (`grid-template-columns: repeat(auto-fill, minmax(230px, 1fr))`), `.book-card`, `.book-card-selected`, `.book-card-disabled` (`opacity: 0.55; cursor: not-allowed; pointer-events: auto`), `.selected-summary`, `.actions`, `.review`, `.invalid`.
9. `app.routes.ts`
   * Registrar `{ path: 'pages/reservation-wizard', component: ReservationWizardComponent }`.

## Acceptance Criteria

* [ ] El menú lateral (*Registrar Reserva*) navega a `/pages/reservation-wizard`.
* [ ] El Paso 1 carga clientes desde `GET /v1/clients`, valida campos obligatorios e impide fechas pasadas.
* [ ] El Paso 2 carga libros desde `GET /v1/books` y permite filtrar por título, autor o ISBN.
* [ ] Los libros con `disponible = false` se muestran deshabilitados y no pueden agregarse a la selección.
* [ ] Hacer clic en un libro disponible lo selecciona/deselecciona sin duplicados, y permite quitarlo desde el resumen de seleccionados.
* [ ] Presionar *Siguiente* en el Paso 2 sin libros muestra `MatSnackBar` y no avanza al Paso 3.
* [ ] El Paso 3 muestra cliente, fecha formateada (`dd/MM/yyyy`) y libros seleccionados antes de confirmar.
* [ ] Presionar *Confirmar Reserva* envía `POST /v1/reservations` con `fechaReserva` en formato `yyyy-MM-dd'T'HH:mm:ss`, muestra snackbar de confirmación y reinicia el wizard al Paso 1.
* [ ] `MapperConfig.reservationMapper()` mapea correctamente `BookDTO.idCategory <-> Book.category.id`.
* [ ] En `biblioteca-backend/`: `.\mvnw.cmd -DskipTests compile` y `.\mvnw.cmd test` pasan con código `0`.
* [ ] En `biblioteca-frontend/`: `npx ngc --noEmit -p tsconfig.app.json`, `npm test -- --watch=false` y `npm run build` pasan con código `0`.

---

# Part 2 — Implementation

> Completar después de implementar. Distinguir claramente lo que se compiló/construyó de lo que se probó en ejecución contra el backend y en el navegador.

## Files

### Backend (`biblioteca-backend/src/main/java/com/biblioteca/`)

- Modificado `config/MapperConfig.java`: añadidos en `reservationMapper()` los `TypeMap` explícitos entre `BookDTO` y `Book` (`BookDTO.idCategory <-> Book.category.id`).

### Frontend (`biblioteca-frontend/src/app/`)

- Creado `model/reservation-detail.ts`: interfaz `ReservationDetail` (`id?: number`, `book: Book`).
- Creado `model/reservation.ts`: interfaz `Reservation` (`id?: number`, `client: Client`, `fechaReserva: string`, `details: ReservationDetail[]`).
- Creado `services/reservation.service.ts`: servicio `@Service()` que extiende `GenericService<Reservation>` apuntando a `${environment.HOST}/v1/reservations` y expone `saveTransactional(dto: Reservation)`.
- Creado `store/reservation-wizard.store.ts`: store `@Service({ autoProvided: false })` con `httpResource` para `clientsResource` y `booksResource` (`defaultValue: []`) y señales `$clients`, `$books` y `$loading`.
- Creado `pages/forms/reservation-wizard.form.ts`: formulario Signal (`@Service({ autoProvided: false })`) con `ReservationWizardModel` (`idClient`, `fechaReserva`), validadores `required`, `isHeaderValid()`, `value()` y `reset()`.
- Creado `pages/reservation-wizard/reservation-wizard.component.ts`: componente standalone del wizard de 3 pasos con `MatStepper`, `provideNativeDateAdapter()`, filtrado reactivo `$filteredBooks`, selección sin duplicados (`toggleBook`, `removeBook`), validación manual `nextManualStep()` con `MatSnackBar`, formateo `formatDate(date, "yyyy-MM-dd'T'HH:mm:ss", 'en-US')`, guardado transaccional `save()` y reinicio completo `cleanControls()`.
- Creado `pages/reservation-wizard/reservation-wizard.component.html`: plantilla con `<mat-stepper linear #stepper class="wizard">` y sus 3 pasos (*Cliente y Fecha*, *Selección de Libros* y *Resumen y Confirmación*).
- Creado `pages/reservation-wizard/reservation-wizard.component.css`: estilos para `.wizard`, `.step-container`, `.book-grid`, `.book-card`, `.book-card-selected`, `.book-card-disabled`, `.selected-summary`, `.actions`, `.review` e `.invalid`.
- Modificado `app.routes.ts`: registrada la ruta `pages/reservation-wizard` mediante `loadComponent`.

## Deviations from Part 1

1. **Bindings de clase y accesibilidad en `reservation-wizard.component.ts` / `.html`**: se usaron `[class.book-card-selected]` y `[class.book-card-disabled]` en lugar de `[ngClass]` / `NgClass` para cumplir con `biblioteca-frontend/CLAUDE.md` (*"Do NOT use `ngClass`, use `class` bindings instead"*), y se añadieron `role="button"`, `tabindex`, `aria-pressed` y manejadores de teclado (`Enter`/`Space`) en `<mat-card>` por requisitos WCAG AA / AXE.
2. **Nombre de propiedad `minDate` en `reservation-wizard.component.ts`**: se declaró como `protected readonly minDate = new Date();` (en lugar de `$minDate`) al no ser un Signal, coincidiendo con `[min]="minDate"` en la plantilla.
3. **Carga diferida en `app.routes.ts`**: la ruta `pages/reservation-wizard` se registró con `loadComponent` en lugar de `component: ReservationWizardComponent` para cumplir con `biblioteca-frontend/CLAUDE.md` (*"Implement lazy loading for feature routes"*) y mantener el bundle inicial (944.24 kB) dentro del presupuesto máximo de error de 1.00 MB configurado en `angular.json` (el bundle eager con `MatStepper` + `MatDatepicker` superaba 1.00 MB con 1.13 MB).

## Verification

### Compilación, pruebas y build ejecutados

- **Backend (`biblioteca-backend/`)**:
  - `.\mvnw.cmd -DskipTests compile`: **exit code 0** (37 archivos Java compilados).
  - `.\mvnw.cmd test`: **exit code 0** — 1 prueba ejecutada (`BibliotecaBackendApplicationTests.contextLoads`) con conexión real a PostgreSQL en Supabase, 0 fallos, 0 omitidas. Nota: no existen pruebas unitarias/integración específicas para `MapperConfig.reservationMapper()` o `POST /v1/reservations`.
- **Frontend (`biblioteca-frontend/`)**:
  - `npx ngc --noEmit -p tsconfig.app.json`: **exit code 0** (sin errores de tipos ni plantillas).
  - `npm test -- --watch=false`: **exit code 0** — 1 archivo de prueba (`src/app/app.spec.ts`), 2 pruebas aprobadas (`should create the app`, `should render layout toolbar title`). Nota: no existen pruebas unitarias específicas para `ReservationWizardComponent`, `ReservationWizardStore` ni `ReservationWizardForm`.
  - `npm run build`: **exit code 0** (ejecutado con acceso a red para el inlining de Google Fonts `Roboto`; chunk inicial de 944.24 kB con advertencia frente al umbral de 500.00 kB y dentro del límite de error de 1.00 MB, más chunk diferido `reservation-wizard-component` de 188.94 kB en `dist/biblioteca-frontend`).

### Pruebas en ejecución (backend HTTP y navegador)

- **No ejecutadas en esta sesión**: no se levantó el servidor Spring Boot (`spring-boot:run`) ni se probó la aplicación en navegador (`ng serve`) para verificar de extremo a extremo el menú lateral, los `GET /v1/clients` y `GET /v1/books`, el `MatDatepicker`, la selección/deshabilitación de tarjetas, el `POST /v1/reservations` en PostgreSQL ni el reinicio visual del `MatStepper`.
