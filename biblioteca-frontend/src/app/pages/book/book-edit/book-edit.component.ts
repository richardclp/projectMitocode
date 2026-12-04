import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Book } from '../../../model/book';
import { BookService } from '../../../services/book.service';
import { BookEditStore } from '../../../store/book-edit.store';
import { CategoryStore } from '../../../store/category.store';
import { BookForm } from '../../forms/book.form';

export interface BookDialogData {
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
    MatSelectModule,
    MatSlideToggleModule,
  ],
  selector: 'app-book-edit',
  styleUrl: './book-edit.component.css',
  templateUrl: './book-edit.component.html',
  providers: [BookForm, BookEditStore, CategoryStore],
})
export class BookEditComponent {
  protected readonly bookForm = inject(BookForm);
  protected readonly bookEditStore = inject(BookEditStore);
  private readonly bookService = inject(BookService);
  private readonly categoryStore = inject(CategoryStore);
  private readonly data = inject<BookDialogData>(MAT_DIALOG_DATA, { optional: true });
  private readonly dialogRef = inject(MatDialogRef<BookEditComponent, boolean>);

  protected readonly $categories = this.categoryStore.$categories;

  protected readonly $id = signal<number | null>(this.data?.id ?? null);
  protected readonly $isEdit = computed(() => this.$id() !== null);

  constructor() {
    effect(() => {
      this.bookEditStore.setId(this.$id());
    });

    effect(() => {
      if (this.bookEditStore.bookResource.hasValue()) {
        this.bookForm.patch(this.bookEditStore.bookResource.value());
      }
    });
  }

  protected operate() {
    if (this.bookForm.isInvalid()) return;

    const isEdit = this.$isEdit();
    const id = this.$id();
    const book: Book = this.bookForm.value();

    const operation$ = isEdit
      ? this.bookService.update(id, book)
      : this.bookService.save(book);

    operation$.subscribe(() => {
      this.dialogRef.close(true);
    });
  }
}
