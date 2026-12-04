import { inject, Service } from '@angular/core';
import { emptyBook, isInvalid, patchBook, value, resetBook } from './book.form.validations';

@Service({ autoProvided: false })
export class BookForm {
  readonly emptyBook = emptyBook;
  readonly isInvalid = isInvalid;
  readonly patchBook = patchBook;
  readonly value = value;
  readonly resetBook = resetBook;
}