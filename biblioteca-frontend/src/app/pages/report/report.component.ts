import { Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Chart, ChartType } from 'chart.js/auto';
import { ReservationProc } from '../../model/reservation-proc';
import { ReportStore } from '../../store/report.store';

@Component({
  selector: 'app-report',
  imports: [MatButtonModule, MatDividerModule, MatTooltipModule],
  providers: [ReportStore],
  templateUrl: './report.component.html',
  styleUrl: './report.component.css',
})
export class ReportComponent {
  private readonly reportStore = inject(ReportStore);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly $chart = signal<Chart | null>(null);
  protected readonly $chartType = signal<ChartType>('line');
  protected readonly $chartData = this.reportStore.$chartData;
  protected readonly $loading = this.reportStore.$loading;

  constructor() {
    effect(() => {
      const data = this.$chartData();
      const type = this.$chartType();

      if (data && data.length > 0 && type) {
        this.renderChart(data, type);
      }
    });

    this.destroyRef.onDestroy(() => {
      untracked(() => this.$chart()?.destroy());
    });
  }

  private renderChart(data: ReservationProc[], type: ChartType) {
    const dates = data.map((item) => item.reservationdate);
    const quantities = data.map((item) => item.quantity);
    const showScales = type === 'line' || type === 'bar';

    untracked(() => {
      this.$chart()?.destroy();

      const newChart = new Chart('canvas', {
        type,
        data: {
          labels: dates,
          datasets: [
            {
              label: 'Cantidad de reservas',
              data: quantities,
              borderColor: '#3cba9f',
              fill: false,
              backgroundColor: [
                'rgba(255, 99, 132, 0.25)',
                'rgba(54, 162, 235, 0.25)',
                'rgba(255, 206, 86, 0.25)',
                'rgba(75, 192, 192, 0.25)',
                'rgba(153, 102, 255, 0.25)',
                'rgba(255, 159, 64, 0.25)',
              ],
              borderWidth: 1,
            },
          ],
        },
        options: showScales
          ? {
              scales: {
                x: { display: true },
                y: { display: true, beginAtZero: true },
              },
            }
          : {},
      });

      this.$chart.set(newChart);
    });
  }

  protected change(type: ChartType) {
    this.$chartType.set(type);
  }
}
