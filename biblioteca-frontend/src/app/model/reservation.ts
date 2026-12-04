import { Client } from './client';
import { ReservationDetail } from './reservation-detail';

export interface Reservation {
  id?: number;
  client: Client;
  fechaReserva: string;
  details: ReservationDetail[];
}
