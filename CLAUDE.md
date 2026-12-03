# CLAUDE.md

This file provides guidance to AI coding assistants (Claude Code, Codex, OpenCode, Antigravity) when working in this repository.

## Project

`biblioteca-fullstack` is the final project (**Sistema de Reserva de Libros para una Biblioteca**) for the Java AI Full Stack course:
- Backend (`biblioteca-backend/`): Spring Boot 4.1.1 REST API (Java 25, Maven).
- Frontend (`biblioteca-frontend/`): Angular 22 (to be added in later lessons).
- Code comments and user-facing messages are in Spanish.

## Commands

Run inside `biblioteca-backend/` using the Maven wrapper (`./mvnw` in Git Bash, `.\mvnw.cmd` in PowerShell):

- Build: `.\mvnw.cmd clean package`
- Compile only: `.\mvnw.cmd clean compile test-compile`
- Compile without tests: `.\mvnw.cmd -DskipTests compile`
- Run: `.\mvnw.cmd spring-boot:run`
- All tests: `.\mvnw.cmd test`

The base `@SpringBootTest` context-load test connects to PostgreSQL (Supabase) using `biblioteca-backend/.env` (gitignored) or environment variables `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`.

## Database

PostgreSQL hosted on Supabase, configured in `biblioteca-backend/src/main/resources/application.yaml` with `spring.jpa.hibernate.ddl-auto: update`. Never commit `.env` or real database credentials.

## Architecture

Layered structure under `com.biblioteca`: `controller` -> `service` -> `repo` -> `model`, plus `dto`, `config`, and `exception`.

- `Category` is the canonical reference vertical:
  - `model/Category.java`
  - `dto/CategoryDTO.java` (`@JsonInclude(JsonInclude.Include.NON_NULL)` + Jakarta Validation constraints)
  - `repo/ICategoryRepo.java` (extends `IGenericRepo<Category, Integer>` annotated with `@NoRepositoryBean`)
  - `service/ICategoryService.java` (extends `ICRUD<Category, Integer>`)
  - `service/impl/CategoryServiceImpl.java` (extends `CRUDImpl<Category, Integer>`)
  - `controller/CategoryController.java` (REST Level 2 + HATEOAS `/hateoas/{id}`)
- Dependency injection is constructor-based via Lombok `@RequiredArgsConstructor` on `private final` fields (avoid field `@Autowired`).
- `CRUDImpl.update(ID id, T t)` validates existence via `this.findById(id)` (`var _ = ...`) and uses Java Reflection (`setId`) to assign the entity primary key dynamically.
- DTO mapping uses `ModelMapper` configured in `config/MapperConfig.java` (`defaultMapper` bean; add entity-specific beans such as `bookMapper` only when nested/renamed fields require explicit `createTypeMap`, and inject by bean name in controllers).
- Global exception handling lives in `exception/ResponseExceptionHandler.java` returning `exception/CustomErrorTemplate` (`400`, `404`, `409`, `500`).
- Validation i18n lives in `config/MessageConfig.java`, `src/main/resources/messages*.properties`, and `controller/LanguageController.java` (`/v1/languages/change/{language}`).
- Controllers are versioned under `/v1/...` (e.g., `/v1/categories`).

Entity conventions (`model` package):
- `jakarta.persistence.*`; Lombok `@Data @AllArgsConstructor @NoArgsConstructor` plus `@EqualsAndHashCode(onlyExplicitlyIncluded = true)` with `@EqualsAndHashCode.Include` on the `@Id` field only.
- Primary keys are `Integer id` with `@GeneratedValue(strategy = GenerationType.IDENTITY)`.
- Columns declare explicit `nullable` and `length` where applicable.
- Every `@ManyToOne` declares `@JoinColumn(name = "id_<entity>", nullable = false, foreignKey = @ForeignKey(name = "fk_<table>_<ref>"))` with lowercase foreign key names.

## Agents, Skills, Specs & Workflows

- Skills are located in `./.agents/skills`
- Subagents are located in `./.agents/subagents`
- Feature specs are located in `./.agents/features`
- Workflows are located in `./.agents/workflows`
