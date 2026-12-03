# Confirm Dialog Component

| | |
| --- | --- |
| **Status** | Draft — Implementation pending |
| **Date** | 2026-12-03 |
| **Scope** | `app/shared/components` |
| **Affects** | `ConfirmDialogComponent` |

> Especificación para un componente reutilizable de diálogo modal de confirmación con Angular Material.

---

# Parte 1 — Especificación

*Escrita antes de la implementación.*

## Problema

Múltiples módulos del sistema (`Categorías`, `Libros`, `Clientes`, `Reservas`) necesitan solicitar confirmación al usuario antes de ejecutar una acción destructiva como eliminar un registro. Duplicar la plantilla y lógica del modal en cada página genera código repetido y comportamiento inconsistente.

## Objetivo

Proveer un componente reutilizable de Angular Material que muestre un mensaje de confirmación en español y devuelva la decisión del usuario (`true` o `false`) al componente invocador.

## Alcance

### In (Dentro del alcance)
* Componente standalone Angular 22 (sin declarar `standalone: true` explícitamente).
* Ubicado en `src/app/shared/components/confirm-dialog/confirm-dialog.component.ts`.
* Selector: `app-confirm-dialog`.
* Template **inline** (definido en `template:` dentro del decorador `@Component`, sin archivos `.html` ni `.css` externos).
* Usa Angular Material `MatDialogModule` y `MatButtonModule`, inyectando `MatDialogRef<ConfirmDialogComponent>` mediante `inject()`.
* Textos en español:
  * Título (`mat-dialog-title`): `Confirmar`
  * Contenido (`mat-dialog-content`): `¿Está seguro de eliminar este registro?`
  * Botón cancelar: `Cancelar` (`mat-button`, `(click)="onNoClick()"`)
  * Botón confirmar eliminación: `Eliminar` (`mat-flat-button`, `class="cancel-button"`, `[mat-dialog-close]="true"`, `cdkFocusInitial`)
* Retorna `true` cuando el usuario confirma y `false` cuando cancela.

### Out (Fuera del alcance)
* Títulos o mensajes parametrizables vía `MAT_DIALOG_DATA`.
* Iconos personalizados o internacionalización dinámica (i18n).
* Integración directa en las pantallas CRUD dentro de este spec (los consumidores como `CategoryComponent` abren el diálogo con `MatDialog.open(ConfirmDialogComponent)` por separado).

## Decisiones de Diseño

* **Componente standalone sin `standalone: true`**: sigue el estándar de Angular 22 (`CLAUDE.md`).
* **Template inline**: el HTML ocupa menos de 10 líneas, por lo que mantenerlo inline mejora la legibilidad.
* **Contrato booleano predecible**: `true` confirma eliminación; `false` (o `undefined` al cerrar con `Esc` / backdrop) cancela la operación.
* **Botón destructivo con `class="cancel-button"` y `cdkFocusInitial`**: reutiliza la clase global roja de `src/styles.css` y enfoca la acción principal al abrir el modal.

## Contrato

El componente no expone `@Input` / `input()` ni `output()`.

| Acción del usuario | Resultado del diálogo (`afterClosed()`) |
| --- | --- |
| Clic en **Eliminar** | `true` |
| Clic en **Cancelar** (`onNoClick()`) | `false` |
| Tecla `Esc` o clic fuera del modal | `undefined` (no es `true`) |

Los consumidores abren el diálogo con `MatDialog`:
```ts
this.dialog
  .open(ConfirmDialogComponent)
  .afterClosed()
  .pipe(
    filter((confirmed) => confirmed === true),
    switchMap(() => ...),
    tap(() => ...),
  )
  .subscribe();
```

## Estructura Esperada

```text
src/
└── app/
    └── shared/
        └── components/
            └── confirm-dialog/
                └── confirm-dialog.component.ts
```

Debe contener:
* Selector `app-confirm-dialog`
* `imports: [MatDialogModule, MatButtonModule]`
* Template inline con `Confirmar`, `¿Está seguro de eliminar este registro?`, `Cancelar` y `Eliminar` (`class="cancel-button"`, `[mat-dialog-close]="true"`, `cdkFocusInitial`)
* `private readonly dialogRef = inject(MatDialogRef<ConfirmDialogComponent>);`
* Método `onNoClick(): void` ejecutando `this.dialogRef.close(false);`

## Criterios de Aceptación

* [ ] Existe `src/app/shared/components/confirm-dialog/confirm-dialog.component.ts` con selector `app-confirm-dialog`.
* [ ] No declara `standalone: true` ni archivos `.html`/`.css` externos.
* [ ] Clic en **Cancelar** ejecuta `onNoClick()` y retorna `false`.
* [ ] Clic en **Eliminar** retorna `true` y usa `class="cancel-button"` + `cdkFocusInitial`.
* [ ] `npm test -- --watch=false` y `npm run build` finalizan con código de salida `0`.

---

# Parte 2 — Notas de Implementación

*(A completar por `writer-frontend-code` tras implementar y verificar.)*
