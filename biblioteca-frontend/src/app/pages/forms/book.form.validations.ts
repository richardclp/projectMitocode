import { FormGroup, FormControl } from '@angular/forms';

export const emptyBook = (): FormGroup => new FormGroup({
  path: new FormGroup({
    id: new FormControl<number | null>(null, { disabled: true }),
    idCategory: new FormControl<number | null>(null, { required: true }),
    titulo: new FormControl<string>('', [required, maxLength(100)]),
    autor: new FormControl<string>('', [required, maxLength(100)]),
    isbn: new FormControl<string>('', [required, maxLength(20)]),
    disponible: new FormControl<boolean>(true),
  }),
});

export const isInvalid = (form: FormGroup): boolean => isInvalid(form);

export const patchBook = (form: FormGroup, book: any): void => patchBook(form, book);

export const value = (form: FormGroup): any => value(form);

export const resetBook = (form: FormGroup): void => resetBook(form);