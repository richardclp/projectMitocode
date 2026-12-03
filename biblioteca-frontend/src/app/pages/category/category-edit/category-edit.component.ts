import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Category } from '../../../model/category';
import { CategoryService } from '../../../services/category.service';
import { NotificationService } from '../../../services/notification.service';
import { CategoryEditStore } from '../../../store/category-edit.store';
import { CategoryStore } from '../../../store/category.store';
import { CategoryForm } from '../../forms/category.form';

@Component({
  imports: [
    FormRoot,
    FormField,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    RouterLink,
  ],
  selector: 'app-category-edit',
  styleUrl: './category-edit.component.css',
  templateUrl: './category-edit.component.html',
  providers: [CategoryForm, CategoryEditStore],
})
export class CategoryEditComponent {
  protected readonly categoryForm = inject(CategoryForm);
  protected readonly categoryEditStore = inject(CategoryEditStore);
  private readonly categoryStore = inject(CategoryStore);
  private readonly categoryService = inject(CategoryService);
  private readonly notificationService = inject(NotificationService);

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly $params = toSignal(this.route.params, { initialValue: {} });

  protected readonly $id = computed(() => {
    const id = this.$params()['id'];
    return id ? Number(id) : null;
  });

  protected readonly $isEdit = computed(() => this.$id() !== null);

  constructor() {
    effect(() => {
      this.categoryEditStore.setId(this.$id());
    });

    effect(() => {
      if (this.categoryEditStore.categoryResource.hasValue()) {
        this.categoryForm.patch(this.categoryEditStore.categoryResource.value());
      }
    });
  }

  protected operate() {
    if (this.categoryForm.isInvalid()) return;

    const isEdit = this.$isEdit();
    const id = this.$id();
    const category: Category = this.categoryForm.value();

    const operation$ = isEdit
      ? this.categoryService.update(id, category)
      : this.categoryService.save(category);

    operation$.subscribe(() => {
      this.categoryStore.reload();
      this.notificationService.notify(isEdit ? 'ACTUALIZADO' : 'CREADO');
      this.router.navigate(['/pages/category']);
    });
  }
}
