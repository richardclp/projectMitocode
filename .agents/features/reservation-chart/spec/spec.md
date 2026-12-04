# Gráficos Estadísticos de Reservas con Chart.js (Reservation Chart)

| | |
| --- | --- |
| **Status** | Draft — Pendiente de implementación |
| **Date** | 2026-12-04 |
| **Scope** | `biblioteca-frontend` solamente |
| **Parent** | `../reservation-report/spec/spec.md` |
| **Affects** | `package.json`, `model/reservation-proc.ts`, `services/reservation.service.ts`, `store/report.store.ts`, `pages/report/report.component.{ts,html,css}` |

> La **Parte 1** es la especificación; la **Parte 2** registra lo implementado y verificado después de ejecutar este documento.

---

# Part 1 — Specification

## Problem

En el Bloque 4 de la Clase 07 se implementó el endpoint `GET /v1/reservations/callProcedureProjection` (basado en `fn_reservations_by_date()` + `IReservationProcDTO`) y el esqueleto visual `ReportComponent` en `/pages/report`, pero la pantalla todavía no consulta el servicio ni renderiza gráficos estadísticos sobre el `<canvas id="canvas">`.

## Goal

Instalar `chart.js` en `biblioteca-frontend`, consumir `GET /v1/reservations/callProcedureProjection` desde un `ReportStore` mediante `httpResource`, y renderizar gráficos estadísticos dinámicos en `ReportComponent` permitiendo alternar entre **Líneas**, **Barras**, **Dona**, **Radar** y **Pastel** sin bucles infinitos de signals.

## Scope

En alcance:

* Instalar `chart.js` en `biblioteca-frontend` (`npm install chart.js`).
* Crear interfaz `ReservationProc` (`quantity: number`, `reservationdate: string`).
* Agregar `procedureUrl` en `ReservationService` apuntando a `/v1/reservations/callProcedureProjection`.
* Crear `ReportStore` (`store/report.store.ts`) usando `httpResource`.
* Conectar `ReportComponent` (`.ts`, `.html`, `.css`) para renderizar `<canvas id="canvas">` con `Chart.js` y responder a los 5 botones de tipo de gráfico (*Líneas*, *Barras*, *Dona*, *Radar*, *Pastel*).

Fuera de alcance:

* Backend (`biblioteca-backend`): sin cambios.
* Lógica de descarga o visualización PDF (*Ver Reporte PDF* / *Descargar Reporte PDF*): permanecen como botones estáticos hasta el Bloque 2 de la Clase 08.
* No instalar librerías adicionales aparte de `chart.js`.
* No agregar `standalone: true`, `CUSTOM_ELEMENTS_SCHEMA` ni `ChangeDetectionStrategy.OnPush`.
* Todo texto visible de UI, etiquetas del gráfico y comentarios debe estar en **español**.

## Data Contract

`GET http://localhost:8080/v1/reservations/callProcedureProjection` devuelve un arreglo JSON:

```json
[
  { "quantity": 2, "reservationdate": "03/12/2026" },
  { "quantity": 1, "reservationdate": "04/12/2026" }
]
```

* Eje X (`labels`): `item.reservationdate`
* Eje Y / valores (`datasets[0].data`): `item.quantity`

## Decisions

**Importar desde `chart.js/auto`.**
Registra automáticamente controladores, escalas y elementos de todos los tipos de gráfico (`line`, `bar`, `doughnut`, `radar`, `pie`) sin configuración manual extra.

**Romper el ciclo reactivo usando `untracked()`.**
`effect()` escucha `$chartData()` y `$chartType()`. Dentro de `renderChart()` se lee la instancia previa `$chart()` para llamar `oldChart.destroy()` (requisito de Chart.js antes de reutilizar el mismo `<canvas>`) y luego se actualiza `this.$chart.set(newChart)`. Envolver esa sección en `untracked(() => { ... })` evita que el `effect()` rastree `$chart()` y entre en un bucle infinito.

**Escalas cartesianas solo para `line` y `bar`.**
Los gráficos `doughnut`, `radar` y `pie` no usan ejes X/Y cartesianos; aplicar `scales` únicamente cuando `type === 'line' || type === 'bar'` mantiene todos los tipos visualmente limpios.

**`ReportStore` con `@Service({ autoProvided: false })`.**
Se provee en `ReportComponent` para solicitar los datos actualizados al abrir `/pages/report`.

## Expected Files

Las rutas son relativas a `biblioteca-frontend/`:

1. `package.json` / `package-lock.json`
   * Instalar `chart.js` (`npm install chart.js`).
2. `src/app/model/reservation-proc.ts`
   * Nuevo archivo:
     ```ts
     export interface ReservationProc {
       quantity: number;
       reservationdate: string;
     }
     ```
3. `src/app/services/reservation.service.ts`
   * Agregar propiedad de solo lectura:
     ```ts
     readonly procedureUrl = `${this.url}/callProcedureProjection`;
     ```
   * Sin modificar `saveTransactional`, `searchByClient` ni `searchDates`.
4. `src/app/store/report.store.ts`
   * Nuevo archivo:
     ```ts
     import { httpResource } from '@angular/common/http';
     import { inject, Service } from '@angular/core';
     import { ReservationProc } from '../model/reservation-proc';
     import { ReservationService } from '../services/reservation.service';

     @Service({ autoProvided: false })
     export class ReportStore {
       private readonly reservationService = inject(ReservationService);

       readonly chartDataResource = httpResource<ReservationProc[]>(
         () => this.reservationService.procedureUrl,
         { defaultValue: [] },
       );

       readonly $chartData = this.chartDataResource.value;
       readonly $loading = this.chartDataResource.isLoading;
       readonly $error = this.chartDataResource.error;
     }
     ```
5. `src/app/pages/report/report.component.ts`
   * `providers: [ReportStore]`.
   * Importar `Chart, ChartType` de `'chart.js/auto'`, además de `effect`, `inject`, `signal`, `untracked` de `'@angular/core'`.
   * Señales:
     * `protected readonly $chart = signal<Chart | null>(null);`
     * `protected readonly $chartType = signal<ChartType>('line');`
     * `protected readonly $chartData = this.reportStore.$chartData;`
     * `protected readonly $loading = this.reportStore.$loading;`
   * En `constructor()`:
     ```ts
     effect(() => {
       const data = this.$chartData();
       const type = this.$chartType();

       if (data && data.length > 0 && type) {
         this.renderChart(data, type);
       }
     });
     ```
   * Método `private renderChart(data: ReservationProc[], type: ChartType)`:
     * `const dates = data.map((item) => item.reservationdate);`
     * `const quantities = data.map((item) => item.quantity);`
     * Dentro de `untracked(() => { ... })`:
       * Destruir `this.$chart()` si existe (`oldChart.destroy()`).
       * Instanciar `new Chart('canvas', { type, data: { labels: dates, datasets: [{ label: 'Cantidad de reservas', data: quantities, borderColor: '#3cba9f', fill: false, backgroundColor: [...], borderWidth: 1 }] }, options: ... })`.
       * Asignar `this.$chart.set(newChart);`.
   * Método `protected change(type: ChartType)`: actualiza `this.$chartType.set(type)`.
6. `src/app/pages/report/report.component.html`
   * Conectar los 5 botones:
     * `Líneas` → `(click)="change('line')"`
     * `Barras` → `(click)="change('bar')"`
     * `Dona` → `(click)="change('doughnut')"`
     * `Radar` → `(click)="change('radar')"`
     * `Pastel` → `(click)="change('pie')"`
   * Mostrar contenedor del canvas cuando exista gráfico:
     ```html
     @if ($loading()) {
       <p>Cargando estadísticas de reservas...</p>
     }

     <div [hidden]="!$chart()" class="chart-wrapper">
       <canvas id="canvas"></canvas>
     </div>
     ```
   * Mantener `<mat-divider></mat-divider>` y los botones `Ver Reporte PDF` / `Descargar Reporte PDF` sin cambios de comportamiento aún.
7. `src/app/pages/report/report.component.css`
   * Agregar `.chart-wrapper { width: 100%; max-width: 780px; }` (manteniendo los estilos existentes `.report-container`, `h2` y `.button-group`).

## Acceptance Criteria

* [ ] `chart.js` queda instalado en `biblioteca-frontend/package.json`.
* [ ] Al abrir `/pages/report`, `ReportStore` solicita `GET /v1/reservations/callProcedureProjection` automáticamente.
* [ ] Si existen reservas devueltas por la función SQL, el gráfico se dibuja inicialmente en modo **Líneas** con las fechas en el eje X y cantidades enteras en el eje Y.
* [ ] Al hacer clic en **Barras**, **Dona**, **Radar**, **Pastel** o volver a **Líneas**, el canvas se destruye y redibuja sin errores ni bucles infinitos.
* [ ] El bundle de `ReportComponent` sigue cargándose de forma diferida (`loadComponent`), manteniendo el chunk inicial dentro del presupuesto de `angular.json`.
* [ ] En `biblioteca-frontend/`: `npx ngc --noEmit -p tsconfig.app.json`, `npm test -- --watch=false` y `npm run build` pasan con código `0`.

---

# Part 2 — Implementation

> Completar después de implementar. Distinguir claramente lo que se compiló/construyó de lo que se probó en ejecución contra el backend y en el navegador.

## Files

Relativos a `biblioteca-frontend/`:

- Modificados `package.json` y `package-lock.json`: instalada la dependencia `"chart.js": "^4.6.2"`.
- Creado `src/app/model/reservation-proc.ts`: interfaz `ReservationProc` (`quantity: number`, `reservationdate: string`).
- Modificado `src/app/services/reservation.service.ts`: agregada `readonly procedureUrl = `${this.url}/callProcedureProjection`;` sin alterar `saveTransactional`, `searchByClient` ni `searchDates`.
- Creado `src/app/store/report.store.ts`: store `@Service({ autoProvided: false })` con `httpResource<ReservationProc[]>(() => this.reservationService.procedureUrl, { defaultValue: [] })` y señales `$chartData`, `$loading` y `$error`.
- Modificado `src/app/pages/report/report.component.ts`: provisto `ReportStore`, importado `Chart, ChartType` de `'chart.js/auto'`, señales `$chart`, `$chartType` (`'line'` inicial), `$chartData`, `$loading`, `effect()` reactivo, `renderChart()` envuelto en `untracked()` destruyendo la instancia previa y aplicando escalas cartesianas solo para `'line'` / `'bar'`, limpieza en `DestroyRef.onDestroy` y método `change(type)`.
- Modificado `src/app/pages/report/report.component.html`: conectados los 5 botones (`Líneas`, `Barras`, `Dona`, `Radar`, `Pastel`) a `change(...)`, mensaje `@if ($loading())` y contenedor `<div [hidden]="!$chart()" class="chart-wrapper"><canvas id="canvas"></canvas></div>`.
- Modificado `src/app/pages/report/report.component.css`: agregada la regla `.chart-wrapper { width: 100%; max-width: 780px; }`.

## Deviations from Part 1

Sin desviaciones respecto a la Parte 1. (Nota menor: en `report.component.ts` se agregó limpieza con `DestroyRef.onDestroy` para destruir la instancia activa de `Chart` al salir de la ruta `/pages/report`).

## Verification

### Compilación, pruebas unitarias y build ejecutados (en `biblioteca-frontend/`)

- `npx ngc --noEmit -p tsconfig.app.json`: **exit code 0** (sin errores de tipos ni plantillas).
- `npm test -- --watch=false`: **exit code 0** — 1 archivo de prueba (`src/app/app.spec.ts`), 2 pruebas aprobadas (`should create the app`, `should render layout toolbar title`). Nota: no existen pruebas unitarias específicas para `ReportComponent` ni `ReportStore`.
- `npm run build`: **exit code 0** (ejecutado con acceso a red para el inlining de Google Fonts `Roboto`; chunk inicial de 984.82 kB con advertencia frente al umbral de 500.00 kB y dentro del límite de error de 1.00 MB; `report-component` se emite en un chunk diferido de 212.06 kB que incluye `chart.js`).

### Pruebas en ejecución (backend y navegador)

- **No ejecutadas en esta sesión**: no se levantó el backend (`spring-boot:run`) ni se abrió `/pages/report` en el navegador (`ng serve`) para verificar en runtime la respuesta real de `GET /v1/reservations/callProcedureProjection`, el dibujado inicial de líneas ni la transición entre **Barras**, **Dona**, **Radar**, **Pastel** y **Líneas** en el `<canvas>`.
