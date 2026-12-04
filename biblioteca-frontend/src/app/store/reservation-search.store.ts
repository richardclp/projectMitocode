import { httpResource } from '@angular/common/http';
import { effect, inject, Service, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { FilterReservationDTO } from '../model/filter-reservation-dto';
import { Reservation } from '../model/reservation';
import { ReservationService } from '../services/reservation.service';

@Service({ autoProvided: false })
export class ReservationSearchStore {
  private readonly reservationService = inject(ReservationService);

  readonly $reservations = signal<Reservation[]>([]);
  private readonly $datesRequest = signal<{ date1: string; date2: string } | undefined>(undefined);
  private readonly $mode = signal<'all' | 'dates' | 'client'>('all');
  private readonly $clientLoading = signal(false);

  readonly allResource = httpResource<Reservation[]>(() => this.reservationService.resourceUrl, {
    defaultValue: [],
  });

  readonly datesResource = httpResource<Reservation[]>(() => {
    const req = this.$datesRequest();
    return req ? this.reservationService.searchDates(req.date1, req.date2) : undefined;
  });

  readonly $loading = () =>
    (this.$mode() === 'all' && this.allResource.isLoading()) ||
    (this.$mode() === 'dates' && this.datesResource.isLoading()) ||
    (this.$mode() === 'client' && this.$clientLoading());

  constructor() {
    effect(() => {
      if (this.$mode() === 'all' && this.allResource.hasValue()) {
        this.$reservations.set(this.allResource.value());
      }
    });

    effect(() => {
      if (this.$mode() === 'dates' && this.datesResource.hasValue()) {
        this.$reservations.set(this.datesResource.value());
      }
    });
  }

  loadAll() {
    this.$mode.set('all');
    this.allResource.reload();
  }

  searchByDates(date1: string, date2: string) {
    this.$mode.set('dates');
    const prev = this.$datesRequest();
    if (prev && prev.date1 === date1 && prev.date2 === date2) {
      this.datesResource.reload();
    } else {
      this.$datesRequest.set({ date1, date2 });
    }
  }

  searchByClient(dto: FilterReservationDTO) {
    this.$mode.set('client');
    this.$clientLoading.set(true);
    this.reservationService
      .searchByClient(dto)
      .pipe(finalize(() => this.$clientLoading.set(false)))
      .subscribe((data) => {
        this.$reservations.set(data);
      });
  }
}
