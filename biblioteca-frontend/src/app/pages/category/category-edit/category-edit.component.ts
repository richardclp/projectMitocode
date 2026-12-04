import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Category } from '../../../model/category';
import { CategoryService } from '../../../services/category.service';
import { CategoryEditStore } from '../../../store/category-edit.store';
import { CategoryForm } from '../../forms/category.form';

export interface CategoryDialogData {
  id: number | null;
}

@Component({
  imports: [
    FormRoot,
    FormField,
    MatDialogModule,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
  ],
  selector: 'app-category-edit',
  styleUrl: './category-edit.component.css',
  templateUrl: './category-edit.component.html',
  providers: [CategoryForm, CategoryEditStore],
})
export class CategoryEditComponent {
  protected readonly categoryForm = inject(CategoryForm);
  protected readonly categoryEditStore = inject(CategoryEditStore);
  private readonly categoryService = inject(CategoryService);
  private readonly data = inject<CategoryDialogData>(MAT_DIALOG_DATA, { optional: true });
  private readonly dialogRef = inject(MatDialogRef<CategoryEditComponent, boolean>);

  protected readonly $id = signal<number | null>(this.data?.id ?? null);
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
      this.dialogRef.close(true);
    });
  }
}
