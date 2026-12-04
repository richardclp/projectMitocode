import { Service, signal } from '@angular/core';
import { form, required } from '@angular/forms/signals';

export interface ReservationWizardModel {
  idClient: number | null;
  fechaReserva: Date | null;
}

const emptyReservationWizard = (): ReservationWizardModel => ({
  idClient: null,
  fechaReserva: null,
});

@Service({ autoProvided: false })
export class ReservationWizardForm {
  readonly $model = signal<ReservationWizardModel>(emptyReservationWizard());

  readonly $form = form(this.$model, (path) => {
    required(path.idClient);
    required(path.fechaReserva);
  });

  readonly isHeaderValid = () =>
    this.$form.idClient().valid() && this.$form.fechaReserva().valid();

  value(): ReservationWizardModel {
    return this.$model();
  }

  reset() {
    this.$model.set(emptyReservationWizard());
    this.$form().reset();
  }
}
