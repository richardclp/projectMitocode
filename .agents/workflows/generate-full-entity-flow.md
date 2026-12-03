# Generate Full Entity Flow

Build the backend vertical for one or more catalog entities in `biblioteca-backend`, review it, and — only if the review has no critical findings — populate it with test data through the REST create (`POST`) endpoints.

## Assigned Agents

Three subagents run in order, each gating the next:

1. `.agents/subagents/spring-vertical-builder.md` — implements the vertical (DTO, repo, service, service impl, controller, `MapperConfig` if needed).
2. `.agents/subagents/spring-api-reviewer.md` — reviews what was built using `.agents/skills/java-code-review`.
3. `.agents/subagents/spring-test-data-generator.md` — writes `biblioteca-backend/testdata/<entity>.json` seed payloads.

This workflow defines the sequence, the review gate, and runs the `curl` requests against the running app. All data must be inserted through REST `POST` endpoints, never by SQL or direct repository writes.

## Required Input

- **Target**: one of a single entity (e.g. `Book`), a group of entities (e.g. `Book`, `Client`), or `com.biblioteca.model` excluding `Reservation` and `ReservationDetail`.

## Workflow

1. Resolve the target to a concrete list of entities, checking which verticals already exist (`Category`) and which must be built (`Book`, `Client`).
2. Determine dependency order (`Category` -> `Book`, `Client`) before creating anything.
3. Delegate to `spring-vertical-builder`, one entity at a time in dependency order.
4. Confirm compilation inside `biblioteca-backend/` (`.\mvnw.cmd -DskipTests compile`) passes before continuing.
5. Delegate code review to `spring-api-reviewer`, inspecting every file created/modified in step 3.
6. Classify findings:
   - **Critical**: runtime failure, data loss/corruption, broken API contract, missing `@Valid`, or leaked secrets.
   - **Non-critical**: naming, comments, minor duplication, optional tests.
7. If any critical finding exists, return to `spring-vertical-builder` and re-run step 5 (at most twice). If a critical finding survives, stop and report without seeding data.
8. Once no critical findings remain, delegate to `spring-test-data-generator` to produce `biblioteca-backend/testdata/<entity>.json` for `Category`, `Book`, and `Client`.
9. Ensure `biblioteca-backend` is running on `http://localhost:8080` (ask the user to start/restart `.\mvnw.cmd spring-boot:run` if needed).
10. In dependency order (`categories` first, then `books` resolving `<idCategory>` from the `Location` header, and `clients`), send `curl -i -X POST http://localhost:8080/v1/<resource>` with `Content-Type: application/json` and verify `201 Created`.
11. Return a final summary listing created/modified files, review findings, and created resource IDs.

## Acceptance Criteria

- Project compiles cleanly before review.
- No test data is generated or inserted while a critical finding is open.
- `Reservation` and `ReservationDetail` are excluded from this workflow.
- Entities are inserted strictly via REST `POST` endpoints in dependency order.
