# Sistema de Reserva de Libros para una Biblioteca (`biblioteca-fullstack`)

Aplicación Full Stack para la gestión de categorías, libros, clientes y reservas de una biblioteca, desarrollada con **Spring Boot 4.1.1 (Java 25)**, **Angular 22 + Angular Material**, **PostgreSQL (Supabase)** y un flujo **Spec-Driven Development con Agentes de IA**.

---

## Arquitectura y Estructura del Repositorio

```text
biblioteca-fullstack/
├── biblioteca-backend/          # API REST Spring Boot 4.1.1 (Java 25, Maven, JPA, ModelMapper)
│   ├── .agents/                 # Specs, subagentes y skills específicos de backend
│   ├── src/main/java/com/biblioteca/
│   │   ├── config/              # MapperConfig
│   │   ├── controller/          # CategoryController, BookController, ClientController, ReservationController
│   │   ├── dto/                 # DTOs con Jakarta Validation y proyección JPA (IReservationProcDTO)
│   │   ├── exception/           # Manejo global de excepciones (ResponseExceptionHandler)
│   │   ├── model/               # Entidades JPA: Category, Book, Client, Reservation, ReservationDetail
│   │   ├── repo/                # Repositorios Spring Data JPA y consultas JPQL/nativas
│   │   ├── service/             # Interfaces e implementaciones de negocio (@Transactional)
│   │   └── util/                # CORS.java
│   ├── src/main/resources/
│   │   ├── application.yaml     # Configuración datasource (.env) y JPA/Hibernate
│   │   └── sql/                 # Función PostgreSQL fn_reservations_by_date.sql
│   └── .env.example             # Plantilla de variables de entorno (sin credenciales)
│
├── biblioteca-frontend/         # SPA Angular 22 (Standalone, Signals, Signal Forms, Angular Material, Chart.js)
│   ├── .agents/                 # Specs, subagente writer-frontend-code y skill angular-developer
│   └── src/app/
│       ├── model/               # Modelos espejo de DTOs
│       ├── pages/               # Categorías, Clientes, Libros (MatDialog), Wizard Reservas, Reservas y Reportes
│       ├── services/            # GenericService<T>, servicios HTTP por recurso y NotificationService
│       ├── shared/              # ConfirmDialogComponent
│       └── store/               # Stores reactivos con httpResource
│
├── .agents/                     # Specs y subagente full-stack compartidos
│   ├── features/                # Especificaciones funcionales (Spec-Driven)
│   └── subagents/               # Subagente writer-full-stack-code.md
├── .gitignore                   # Excluye .env, target/, node_modules/, dist/, .angular/
├── AGENTS.md
└── CLAUDE.md
```

---

## Requisitos Previos

- **Java JDK 25**
- **Node.js 24+** y **npm 11+**
- **PostgreSQL** (Supabase o instancia local)

---

## Configuración de Base de Datos (PostgreSQL / Supabase)

1. Copia la plantilla de variables de entorno dentro de `biblioteca-backend/`:
   ```powershell
   cd biblioteca-backend
   copy .env.example .env
   ```
2. Edita `biblioteca-backend/.env` con tu cadena JDBC, usuario y contraseña reales:
   - Si usas **Supabase Transaction Pooler (puerto `6543`)**, mantén `?prepareThreshold=0` en `DB_URL`.
3. Al iniciar el backend por primera vez, Hibernate (`ddl-auto: update`) creará automáticamente las tablas `category`, `book`, `client`, `reservation` y `reservation_detail`.
4. Para habilitar el endpoint de estadísticas (`/v1/reservations/callProcedureProjection`) y los gráficos de `/pages/report`, ejecuta en el **SQL Editor** de Supabase (o `psql`) el script:
   - [fn_reservations_by_date.sql](./biblioteca-backend/src/main/resources/sql/fn_reservations_by_date.sql)

---

## Ejecución del Proyecto

### 1. Backend (`biblioteca-backend`, puerto `8080`)

En Windows PowerShell (asegurando JDK 25 en `JAVA_HOME`):

```powershell
cd biblioteca-backend
.\mvnw.cmd spring-boot:run
```

### 2. Frontend (`biblioteca-frontend`, puerto `4200`)

En otra terminal:

```powershell
cd biblioteca-frontend
npm install
npm start
```

Luego abre `http://localhost:4200` en tu navegador. El backend ya habilita CORS para `http://localhost:4200` en `com.biblioteca.util.CORS`.

---

## Pruebas y Compilación

### Backend (`biblioteca-backend/`)

```powershell
.\mvnw.cmd -DskipTests compile
.\mvnw.cmd test
```

### Frontend (`biblioteca-frontend/`)

```powershell
npx ngc --noEmit -p tsconfig.app.json
npm test -- --watch=false
npm run build
```

---

## Endpoints REST Principales (`/v1`)

| Recurso | Rutas | Descripción |
| :--- | :--- | :--- |
| **Categorías** | `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}`, `GET /hateoas/{id}` | CRUD completo en `/v1/categories` |
| **Clientes** | `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}`, `GET /hateoas/{id}` | CRUD completo en `/v1/clients` |
| **Libros** | `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}`, `GET /hateoas/{id}` | CRUD completo en `/v1/books` (`idCategory` mapeado en `MapperConfig`) |
| **Reservas** | `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` | Registro transaccional con `details` (`Reservation` + `ReservationDetail`) en `/v1/reservations` |
| **Consultas de Reservas** | `POST /v1/reservations/search/client`, `GET /v1/reservations/search/dates?date1=...&date2=...` | Búsqueda por cédula/nombre o por rango `LocalDateTime` (`yyyy-MM-ddTHH:mm:ss`) |
| **Estadísticas** | `GET /v1/reservations/callProcedureProjection` | Proyección JPA (`IReservationProcDTO`) sobre `fn_reservations_by_date()` |

---

## Pantallas del Frontend (`/pages`)

- **`/pages/category`**: Listado, filtro, creación y edición en `MatDialog`, toggle `estado` (`Activa` / `Inactiva`) y eliminación con confirmación.
- **`/pages/client`**: Listado, filtro, creación y edición en `MatDialog` y eliminación con confirmación.
- **`/pages/book`**: Listado, filtro, creación y edición en `MatDialog` con selector de categoría, toggle `disponible` y eliminación.
- **`/pages/reservation-wizard`**: Wizard de 3 pasos (`MatStepper`) para seleccionar cliente y fecha, elegir uno o más libros disponibles (deshabilitando `disponible = false`), revisar el resumen y confirmar la reserva transaccional.
- **`/pages/reservation`**: Listado completo de reservas mostrando fecha, cliente y libros reservados, búsqueda por cliente o rango de fechas y modal de detalle (`ReservationDetailDialogComponent`).
- **`/pages/report`**: Gráficos estadísticos interactivos (`Chart.js`: Líneas, Barras, Dona, Radar, Pastel) alimentados desde PostgreSQL/Supabase.

---

## Specs y Agentes de IA

El flujo de desarrollo asistido por IA está documentado y versionado dentro del repositorio:

- **Guías de contexto**: [AGENTS.md](./AGENTS.md), [CLAUDE.md](./CLAUDE.md), [biblioteca-backend/CLAUDE.md](./biblioteca-backend/CLAUDE.md) y [biblioteca-frontend/CLAUDE.md](./biblioteca-frontend/CLAUDE.md).
- **Subagentes**:
  - Full-Stack: [.agents/subagents/writer-full-stack-code.md](./.agents/subagents/writer-full-stack-code.md)
  - Backend: [biblioteca-backend/.agents/subagents/writer-backend-code.md](./biblioteca-backend/.agents/subagents/writer-backend-code.md), `spring-vertical-builder.md`, `spring-api-reviewer.md`, `spring-test-data-generator.md`
  - Frontend: [biblioteca-frontend/.agents/subagents/writer-frontend-code.md](./biblioteca-frontend/.agents/subagents/writer-frontend-code.md)
- **Specs (`Spec-Driven`)**:
  - Raíz (`.agents/features/`): `book-crud`, `client-crud`, `reservation-wizard`, `reservation-query`, `reservation-report`, `reservation-chart`
  - Backend (`biblioteca-backend/.agents/features/`): `dbentity`, `reservation`
  - Frontend (`biblioteca-frontend/.agents/features/`): `confirm-dialog`, `crud-dialog` (`fix-dialog.md`)
- **Skills**: `angular-developer` (frontend) y `dr-jskill`, `java-code-review`, `java-testing` (backend).
