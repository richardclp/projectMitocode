import { Service, signal } from '@angular/core';
import { form, maxLength } from '@angular/forms/signals';

export interface ReservationSearchModel {
  cedula: string;
  fullname: string;
  startDate: Date | null;
  endDate: Date | null;
}

const emptyReservationSearch = (): ReservationSearchModel => ({
  cedula: '',
  fullname: '',
  startDate: null,
  endDate: null,
});

@Service({ autoProvided: false })
export class ReservationSearchForm {
  readonly $model = signal<ReservationSearchModel>(emptyReservationSearch());

  readonly $form = form(this.$model, (path) => {
    maxLength(path.cedula, 15);
    maxLength(path.fullname, 70);
  });

  isClientValid(): boolean {
    const { cedula, fullname } = this.$model();
    const hasFilter = cedula.trim().length > 0 || fullname.trim().length > 0;
    return hasFilter && this.$form.cedula().valid() && this.$form.fullname().valid();
  }

  isDatesValid(): boolean {
    const { startDate, endDate } = this.$model();
    return startDate !== null && endDate !== null;
  }

  value(): ReservationSearchModel {
    return this.$model();
  }

  reset() {
    this.$model.set(emptyReservationSearch());
    this.$form().reset();
  }
}
