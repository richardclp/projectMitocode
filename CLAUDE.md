# CLAUDE.md

This file provides guidance to AI coding assistants (Claude Code, OpenCode, Codex, Antigravity) when working at the workspace root (`biblioteca-fullstack`).

## Workspace

`biblioteca-fullstack` holds two independent projects inside a single Git repository for the Library Reservation System (**Sistema de Reserva de Libros para una Biblioteca**):

- `biblioteca-backend/` — Spring Boot 4.1.1 REST API (Java 25, Maven, PostgreSQL on Supabase).
- `biblioteca-frontend/` — Angular 22 + Angular Material SPA that consumes the backend.

Each project has its own `CLAUDE.md`, `AGENTS.md`, and `.agents/` folder with project-specific conventions. Read them before modifying either project. Code comments and user-facing UI text are in **Spanish**.

## Commands

Backend (run inside `biblioteca-backend/`, ensuring JDK 25 in `JAVA_HOME` / `PATH`):
- Compile: `.\mvnw.cmd -DskipTests compile`
- Build: `.\mvnw.cmd clean package`
- Run (port 8080): `.\mvnw.cmd spring-boot:run`
- Tests: `.\mvnw.cmd test` (requires reachable Supabase PostgreSQL via `.env`)

Frontend (run inside `biblioteca-frontend/`):
- Dev server (port 4200): `ng serve` (or `npm start`)
- Build (production AOT): `npm run build`
- Tests (Vitest): `npm test -- --watch=false`

## How Backend and Frontend Connect

- The frontend calls `environment.HOST` (`http://localhost:8080`) + `/v1/<resource>` (services import `environments/environment.development`).
- The backend enables CORS for `http://localhost:4200` in `biblioteca-backend/src/main/java/com/biblioteca/util/CORS.java`.
- Frontend models mirror backend **DTOs** (`com.biblioteca.dto.*`), not JPA entities directly.

## Canonical Reference Vertical (`Category`)

Use `Category` on both sides as the reference pattern and reuse shared abstractions without modifying them:

- **Backend**: `Category` (`model`), `CategoryDTO` (`dto`, Jakarta Validation + `@JsonInclude(NON_NULL)`), `ICategoryRepo extends IGenericRepo`, `ICategoryService extends ICRUD`, `CategoryServiceImpl extends CRUDImpl`, `CategoryController` (`/v1/categories`), `MapperConfig`.
- **Frontend**: `model/category.ts` → `services/category.service.ts extends GenericService<Category>` → `store/category.store.ts` & `store/category-edit.store.ts` (`@Service({ autoProvided: false })` + `httpResource`) → `pages/forms/category.form.ts` (`@Service({ autoProvided: false })` + Signal Forms `@angular/forms/signals`) → `pages/category/category.component.*` (`MatTable` + `viewChild` + `effect()` + `NotificationService` + `ConfirmDialogComponent`) & `pages/category/category-edit/category-edit.component.*`, registered in `app.routes.ts` under `pages/category` (`new`, `edit/:id` children).

## Root Folder Agents, Skills & Features

Root `.agents/` provides full-stack context across both `biblioteca-backend/` and `biblioteca-frontend/`:

- Agents (subagents) are located in `./.agents/subagents/` (`writer-full-stack-code.md`).
- Skills are located in project-specific `.agents/skills/` (`biblioteca-backend/.agents/skills/` and `biblioteca-frontend/.agents/skills/`).
- Features (specs) are located in `./.agents/features/`.

When reporting on a feature, clearly distinguish what was built/compiled from what was exercised at runtime against PostgreSQL or a browser.
