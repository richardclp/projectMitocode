import { Service, signal } from '@angular/core';
import { disabled, form, maxLength, pattern, required } from '@angular/forms/signals';
import { Client } from '../../model/client';

const emptyClient = (): Client => ({
  id: null,
  nombres: '',
  apellidos: '',
  cedula: '',
  email: '',
});

@Service({ autoProvided: false })
export class ClientForm {
  readonly $model = signal<Client>(emptyClient());

  readonly $form = form(this.$model, (path) => {
    disabled(path.id);

    required(path.nombres);
    maxLength(path.nombres, 70);

    required(path.apellidos);
    maxLength(path.apellidos, 70);

    required(path.cedula);
    maxLength(path.cedula, 15);

    required(path.email);
    maxLength(path.email, 80);
    pattern(path.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  });

  readonly isInvalid = () => this.$form().invalid();

  patch(client: Client) {
    this.$model.set({ ...emptyClient(), ...client });
  }

  value(): Client {
    return this.$model();
  }

  reset() {
    this.$model.set(emptyClient());
  }
}
