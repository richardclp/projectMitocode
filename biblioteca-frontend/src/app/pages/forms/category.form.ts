import { Service, signal } from '@angular/core';
import { disabled, form, maxLength, minLength, required } from '@angular/forms/signals';
import { Category } from '../../model/category';

const emptyCategory = (): Category => ({
  id: null,
  nombre: '',
  descripcion: '',
  estado: true,
});

@Service({ autoProvided: false })
export class CategoryForm {
  readonly $model = signal<Category>(emptyCategory());

  readonly $form = form(this.$model, (path) => {
    disabled(path.id);

    required(path.nombre);
    minLength(path.nombre, 3);
    maxLength(path.nombre, 50);

    required(path.descripcion);
    minLength(path.descripcion, 5);
    maxLength(path.descripcion, 150);
  });

  readonly isInvalid = () => this.$form().invalid();

  patch(category: Category) {
    // Completa campos ausentes si el backend omite propiedades nulas (NON_NULL)
    this.$model.set({ ...emptyCategory(), ...category });
  }

  value(): Category {
    return this.$model();
  }

  reset() {
    this.$model.set(emptyCategory());
  }
}
