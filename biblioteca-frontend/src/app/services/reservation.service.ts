import { HttpParams, HttpResourceRequest } from '@angular/common/http';
import { Service } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { FilterReservationDTO } from '../model/filter-reservation-dto';
import { Reservation } from '../model/reservation';
import { GenericService } from './generic.service';

@Service()
export class ReservationService extends GenericService<Reservation> {
  protected override url = `${environment.HOST}/v1/reservations`;
  readonly procedureUrl = `${this.url}/callProcedureProjection`;

  saveTransactional(dto: Reservation) {
    return this.http.post(this.url, dto);
  }

  searchByClient(dto: FilterReservationDTO) {
    return this.http.post<Reservation[]>(`${this.url}/search/client`, dto);
  }

  searchDates(date1: string, date2: string): HttpResourceRequest {
    const params = new HttpParams().set('date1', date1).set('date2', date2);
    return {
      url: `${this.url}/search/dates`,
      params,
    };
  }
}
