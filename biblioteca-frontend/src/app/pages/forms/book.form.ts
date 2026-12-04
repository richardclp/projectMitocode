import { Service, signal } from '@angular/core';
import { disabled, form, maxLength, required } from '@angular/forms/signals';
import { Book } from '../../model/book';

const emptyBook = (): Book => ({
  id: null,
  idCategory: null,
  titulo: '',
  autor: '',
  isbn: '',
  disponible: true,
});

@Service({ autoProvided: false })
export class BookForm {
  readonly $model = signal<Book>(emptyBook());

  readonly $form = form(this.$model, (path) => {
    disabled(path.id);
    required(path.idCategory);

    required(path.titulo);
    maxLength(path.titulo, 100);

    required(path.autor);
    maxLength(path.autor, 100);

    required(path.isbn);
    maxLength(path.isbn, 20);
  });

  readonly isInvalid = () => this.$form().invalid();

  patch(book: Book) {
    this.$model.set({ ...emptyBook(), ...book });
  }

  value(): Book {
    return this.$model();
  }

  reset() {
    this.$model.set(emptyBook());
  }
}
