import { FormGroup, FormControl } from '@angular/forms';
import { Signals } from '@angular/core';

export const emptyClient = (): FormGroup => new FormGroup({
  path: new FormGroup({
    id: new FormControl<number | null>(null, { disabled: true }),
    nombres: new FormControl<string>('', [Validators.required, Validators.maxLength(70)]),
    apellidos: new FormControl<string>('', [Validators.required, Validators.maxLength(70)]),
    cedula: new FormControl<string>('', [Validators.required, Validators.maxLength(15)]),
    email: new FormControl<string>('', [Validators.required, Validators.maxLength(80), Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)]),
  }),
});

export const isInvalid = (form: FormGroup): boolean => isInvalid(form);

export const patchClient = (form: FormGroup, client: any): void => patchClient(form, client);

export const value = (form: FormGroup): any => value(form);

export const resetClient = (form: FormGroup): void => resetClient(form);