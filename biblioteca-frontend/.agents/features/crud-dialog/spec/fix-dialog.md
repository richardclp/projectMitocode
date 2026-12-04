# CRUDs (Category, Client, Book) — Fix: formulario crear/editar en MatDialog

| | |
| --- | --- |
| **Status** | Draft — Pendiente de implementación |
| **Date** | 2026-12-04 |
| **Scope** | `biblioteca-frontend` solamente |
| **Parents** | `../../.agents/features/book-crud/spec/spec.md`, `../../.agents/features/client-crud/spec/spec.md`, vertical canónica `Category` |
| **Reference** | `shared/components/confirm-dialog/confirm-dialog.component.ts` (uso existente de `MatDialog`), `CategoryComponent.delete()`, `ClientComponent.delete()`, `BookComponent.delete()` |

> La **Parte 1** es la especificación; la **Parte 2** registra lo implementado y verificado después de ejecutar este documento.
> Este spec cubre **únicamente** la refactorización de los formularios de creación y edición (`CategoryEditComponent`, `ClientEditComponent` y `BookEditComponent`) desde rutas hijas hacia modales `MatDialog`. No modificar lógica de negocio, modelos, servicios, stores ni formularios Signal existentes.

---

# Part 1 — Specification

## Problem

Actualmente los formularios crear/editar de **Categorías**, **Clientes** y **Libros** viven en rutas hijas (`/pages/category/new`, `/pages/category/edit/:id`, `/pages/client/new`, `/pages/client/edit/:id`, `/pages/book/new`, `/pages/book/edit/:id`) renderizadas mediante un `<router-outlet>` encima de la tabla en `category.component.html`, `client.component.html` y `book.component.html`. Esto empuja la tabla hacia abajo y cambia la URL para una acción que conceptualmente corresponde a un diálogo modal.

## Goal

Mostrar los formularios de creación y edición de **Category**, **Client** y **Book** dentro de un `MatDialog` abierto desde la pantalla principal de cada listado. Todos los campos, validaciones Signal Forms, selectores (`CategoryStore` en `BookEditComponent`) y `<mat-slide-toggle>` (`estado` en `Category`, `disponible` en `Book`) deben seguir funcionando exactamente igual que ahora; solo cambia el contenedor.

## Scope

En alcance:

* Convertir `CategoryEditComponent`, `ClientEditComponent` y `BookEditComponent` en contenido de `MatDialog`.
* Abrir cada modal desde su tabla principal:
  * El botón FAB (*Nueva categoría* / *Nuevo cliente* / *Nuevo libro*) abre el modal vacío en modo creación.
  * El botón *Editar* de cada fila abre el modal cargando el registro por `id`.
* Eliminar las rutas hijas `new` y `edit/:id` de `pages/category`, `pages/client` y `pages/book` en `app.routes.ts`, y quitar `<router-outlet></router-outlet>` de las tres vistas de listado.
* Recargar el store correspondiente y notificar con `NotificationService` (`'CREADO'` / `'ACTUALIZADO'`) cuando el modal cierre con `true`.
* Ajustar los CSS de los tres componentes `*-edit.component.css` para que el formulario se vea limpio dentro de `<mat-dialog-content>` sin borde ni caja externa redundante.

Fuera de alcance:

* Backend (`biblioteca-backend`): sin cambios.
* Modelos (`category.ts`, `client.ts`, `book.ts`), servicios (`*Service`), stores (`*Store`, `*EditStore`), Signal Forms (`pages/forms/*.form.ts`), `NotificationService` y `ConfirmDialogComponent`: reutilizarlos sin modificarlos.
* No agregar `standalone: true` ni `CUSTOM_ELEMENTS_SCHEMA` ni `ChangeDetectionStrategy.OnPush` (seguir convenciones Angular 22 de `biblioteca-frontend/CLAUDE.md`).
* Mantener todo texto visible de UI, títulos, botones y comentarios en **español**.

## Decisions

**El diálogo no recarga la lista ni muestra notificaciones; cierra con `true` y el componente padre ejecuta ambos.**
`MatDialog` instancia el componente del diálogo desde su propio inyector raíz, por lo que el componente `*-edit` no tiene acceso al `*Store` provisto en `providers` del componente padre (`CategoryComponent`, `ClientComponent`, `BookComponent`). Cada componente padre ya gestiona su efecto de `NotificationService` y su flujo de `delete()`, por lo que también maneja `afterClosed()` al crear y editar.

**Los componentes mantienen su nombre y ubicación actuales.**
`pages/category/category-edit/category-edit.component.*`, `pages/client/client-edit/client-edit.component.*` y `pages/book/book-edit/book-edit.component.*` conservan nombre y ruta en disco para minimizar el diff.

**El `id` llega mediante `MAT_DIALOG_DATA` (`{ id: number | null }`), no por parámetros de ruta.**
`null` significa modo creación; un número significa modo edición.

**Cada apertura del diálogo obtiene un formulario y store limpio.**
Se mantiene `providers: [CategoryForm, CategoryEditStore]` en `CategoryEditComponent`, `providers: [ClientForm, ClientEditStore]` en `ClientEditComponent`, y `providers: [BookForm, BookEditStore, CategoryStore]` en `BookEditComponent`.

## Expected Files

Las rutas son relativas a `biblioteca-frontend/src/app/`:

### 1. Vertical `Category`

1. `pages/category/category-edit/category-edit.component.ts`
   * Exportar `export interface CategoryDialogData { id: number | null; }`.
   * Inyectar `private readonly data = inject<CategoryDialogData>(MAT_DIALOG_DATA, { optional: true });` y `private readonly dialogRef = inject(MatDialogRef<CategoryEditComponent, boolean>);`.
   * Eliminar `ActivatedRoute`, `Router`, `RouterLink`, `toSignal`, `$params`, y las inyecciones de `CategoryStore` y `NotificationService`.
   * Definir `protected readonly $id = signal<number | null>(this.data?.id ?? null);` y `protected readonly $isEdit = computed(() => this.$id() !== null);`.
   * Mantener intactos los dos `effect()` (`this.categoryEditStore.setId(this.$id())` y `this.categoryForm.patch(...)`).
   * En `operate()`: mantener la validación `if (this.categoryForm.isInvalid()) return;` y `update(id, category)` / `save(category)`. Al completar con éxito, solo llamar `this.dialogRef.close(true);`.
   * Agregar `MatDialogModule` en `imports` (y quitar `RouterLink`).
2. `pages/category/category-edit/category-edit.component.html`
   * Envolver con `<form [formRoot]="categoryForm.$form" (submit)="operate()">`:
     * `<h2 mat-dialog-title>@if ($isEdit()) { Editar categoría } @else { Nueva categoría }</h2>`
     * `<mat-dialog-content class="example-container">` conteniendo los campos actuales (`ID`, `Nombre`, `Descripción`) y el bloque `<div class="toggle-field"><mat-slide-toggle ...>` sin cambios.
     * `<mat-dialog-actions align="end">` con:
       * Botón **Cancelar** (`mat-flat-button type="button" class="cancel-button" [mat-dialog-close]="false"` con ícono `cancel`).
       * Botón **Guardar** (`mat-flat-button type="submit" [disabled]="categoryForm.isInvalid()"` con ícono `done`).
3. `pages/category/category-edit/category-edit.component.css`
   * Dejar `.example-container` sin `margin-bottom`, `padding`, `border`, `border-radius` ni `background-color` (solo `display: flex; flex-direction: column; gap: 0.5rem; padding-top: 0.25rem;`) para que el diálogo Material luzca limpio, manteniendo `.example-container > mat-form-field { width: 100%; }`, `.toggle-field` y `.invalid`.
4. `pages/category/category.component.ts`
   * Agregar `protected openDialog(id: number | null = null)`:
     ```ts
     protected openDialog(id: number | null = null) {
       this.dialog
         .open<CategoryEditComponent, CategoryDialogData, boolean>(CategoryEditComponent, {
           data: { id },
           width: '520px',
           maxWidth: '95vw',
         })
         .afterClosed()
         .pipe(
           filter((saved) => saved === true),
           tap(() => {
             this.categoryStore.reload();
             this.notificationService.notify(id ? 'ACTUALIZADO' : 'CREADO');
           }),
         )
         .subscribe();
     }
     ```
   * Quitar `RouterOutlet` y `RouterLink` de `imports` e imports TS. Mantener `delete()` intacto.
5. `pages/category/category.component.html`
   * Quitar `<router-outlet></router-outlet>`.
   * Botón Editar de la tabla: `(click)="openDialog(row.id)"` en lugar de `[routerLink]="['edit', row.id]"`.
   * Botón FAB: `(click)="openDialog()"` en lugar de `routerLink="/pages/category/new"`, manteniendo `aria-label="Nueva categoría"`.

### 2. Vertical `Client`

1. `pages/client/client-edit/client-edit.component.ts`
   * Exportar `export interface ClientDialogData { id: number | null; }`.
   * Inyectar `MAT_DIALOG_DATA` (tipado `ClientDialogData`, `{ optional: true }`) y `MatDialogRef<ClientEditComponent, boolean>`.
   * Quitar `ActivatedRoute`, `Router`, `RouterLink`, `toSignal`, `$params`, `ClientStore` y `NotificationService`.
   * `$id = signal<number | null>(this.data?.id ?? null);` y `$isEdit = computed(() => this.$id() !== null);`.
   * Mantener los dos `effect()`, la lógica de `operate()` cerrando con `this.dialogRef.close(true)` al guardar/actualizar, e importar `MatDialogModule`.
2. `pages/client/client-edit/client-edit.component.html`
   * `<form [formRoot]="clientForm.$form" (submit)="operate()">` envolviendo:
     * `<h2 mat-dialog-title>@if ($isEdit()) { Editar cliente } @else { Nuevo cliente }</h2>`
     * `<mat-dialog-content class="example-container">` con los campos actuales (`ID`, `Nombres`, `Apellidos`, `Cédula`, `Correo electrónico`) sin cambios.
     * `<mat-dialog-actions align="end">` con Cancelar (`[mat-dialog-close]="false"`) y Guardar (`type="submit" [disabled]="clientForm.isInvalid()"`).
3. `pages/client/client-edit/client-edit.component.css`
   * Mismo ajuste que `category-edit.component.css`: quitar borde/caja externa en `.example-container`, manteniendo flex en columna, `width: 100%` en `mat-form-field` e `.invalid`.
4. `pages/client/client.component.ts`
   * Agregar `protected openDialog(id: number | null = null)` abriendo `ClientEditComponent` con `{ id }`, `width: '520px'`, `maxWidth: '95vw'`, recargando `this.clientStore.reload()` y llamando `this.notificationService.notify(id ? 'ACTUALIZADO' : 'CREADO')` al cerrar con `true`.
   * Quitar `RouterOutlet` y `RouterLink`. Mantener `delete()` intacto.
5. `pages/client/client.component.html`
   * Quitar `<router-outlet></router-outlet>`.
   * Botón Editar: `(click)="openDialog(row.id)"` en lugar de `[routerLink]="['edit', row.id]"`.
   * Botón FAB: `(click)="openDialog()"` en lugar de `routerLink="/pages/client/new"`, manteniendo `aria-label="Nuevo cliente"`.

### 3. Vertical `Book`

1. `pages/book/book-edit/book-edit.component.ts`
   * Exportar `export interface BookDialogData { id: number | null; }`.
   * Inyectar `MAT_DIALOG_DATA` (tipado `BookDialogData`, `{ optional: true }`) y `MatDialogRef<BookEditComponent, boolean>`.
   * Quitar `ActivatedRoute`, `Router`, `RouterLink`, `toSignal`, `$params`, `BookStore` y `NotificationService`. Mantener `CategoryStore` en `providers` (`[BookForm, BookEditStore, CategoryStore]`) y `$categories`.
   * `$id = signal<number | null>(this.data?.id ?? null);` y `$isEdit = computed(() => this.$id() !== null);`.
   * Mantener los dos `effect()`, la lógica de `operate()` cerrando con `this.dialogRef.close(true)` al guardar/actualizar, e importar `MatDialogModule`.
2. `pages/book/book-edit/book-edit.component.html`
   * `<form [formRoot]="bookForm.$form" (submit)="operate()">` envolviendo:
     * `<h2 mat-dialog-title>@if ($isEdit()) { Editar libro } @else { Nuevo libro }</h2>`
     * `<mat-dialog-content class="example-container">` con los campos actuales (`ID`, `Categoría`, `Título`, `Autor`, `ISBN`) y `<div class="toggle-field"><mat-slide-toggle ...>` sin cambios.
     * `<mat-dialog-actions align="end">` con Cancelar (`[mat-dialog-close]="false"`) y Guardar (`type="submit" [disabled]="bookForm.isInvalid()"`).
3. `pages/book/book-edit/book-edit.component.css`
   * Mismo ajuste que `category-edit.component.css`: quitar borde/caja externa en `.example-container`, manteniendo flex en columna, `width: 100%` en `mat-form-field`, `.toggle-field` e `.invalid`.
4. `pages/book/book.component.ts`
   * Agregar `protected openDialog(id: number | null = null)` abriendo `BookEditComponent` con `{ id }`, `width: '520px'`, `maxWidth: '95vw'`, recargando `this.bookStore.reload()` y llamando `this.notificationService.notify(id ? 'ACTUALIZADO' : 'CREADO')` al cerrar con `true`.
   * Quitar `RouterOutlet` y `RouterLink`. Mantener `delete()` intacto.
5. `pages/book/book.component.html`
   * Quitar `<router-outlet></router-outlet>`.
   * Botón Editar: `(click)="openDialog(row.id)"` en lugar de `[routerLink]="['edit', row.id]"`.
   * Botón FAB: `(click)="openDialog()"` en lugar de `routerLink="/pages/book/new"`, manteniendo `aria-label="Nuevo libro"`.

### 4. Rutas

1. `app.routes.ts`
   * Dejar únicamente rutas planas sin `children`:
     ```ts
     export const routes: Routes = [
       { path: 'pages/category', component: CategoryComponent },
       { path: 'pages/client', component: ClientComponent },
       { path: 'pages/book', component: BookComponent },
     ];
     ```
   * Eliminar los imports de `CategoryEditComponent`, `ClientEditComponent` y `BookEditComponent`.

## Acceptance Criteria

* [ ] En `/pages/category`, `/pages/client` y `/pages/book`, el botón FAB (`+`) abre el diálogo vacío con título *Nueva categoría*, *Nuevo cliente* y *Nuevo libro* respectivamente.
* [ ] El botón *Editar* de cada fila abre el diálogo correspondiente con el título de edición y todos los datos cargados (incluida la categoría seleccionada en `Book` y los `<mat-slide-toggle>` de `estado`/`disponible`).
* [ ] Al presionar *Guardar*, se ejecuta el `POST`/`PUT`, se cierra el diálogo, se recarga la tabla y se muestra el `MatSnackBar` (`CREADO` o `ACTUALIZADO`).
* [ ] Al presionar *Cancelar*, `Esc` o hacer clic fuera del modal, el diálogo se cierra sin guardar, sin recargar la tabla y sin mostrar snackbar.
* [ ] Las validaciones Signal Forms y el estado `[disabled]` del botón *Guardar* se mantienen idénticos.
* [ ] Ya no existen las rutas `/pages/*/new` ni `/pages/*/edit/:id`, ni `<router-outlet>` en las listas.
* [ ] El flujo de eliminación (`ConfirmDialogComponent`) sigue funcionando igual en los 3 CRUDs.
* [ ] En `biblioteca-frontend/`: `npx ngc --noEmit -p tsconfig.app.json`, `npm test -- --watch=false` y `npm run build` terminan con código de salida `0`.

---

# Part 2 — Implementation

> Completar después de implementar. Distinguir claramente lo que se compiló/construyó de lo que se probó en ejecución contra el backend y en el navegador.

## Files

_(Pendiente)_

## Deviations from Part 1

_(Pendiente)_

## Verification

_(Pendiente)_
