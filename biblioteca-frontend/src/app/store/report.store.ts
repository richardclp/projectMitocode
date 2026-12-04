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
