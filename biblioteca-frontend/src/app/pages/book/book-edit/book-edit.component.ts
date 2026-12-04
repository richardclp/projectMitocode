import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ActivatedRoute, Router } from '@angular/router';
import { Book } from '../../../../model/book';
import { BookService } from '../../../../services/book.service';
import { CategoryStore } from '../../../../store/category-store';
import { BookForm } from '../../../../forms/book.form';
import { BookEditStore } from '../../../../store/book-edit.store';
import { NotificationService } from '../../../services/notification.service';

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
  selector: 'app-book-edit',
  styleUrl: './book-edit.component.css',
  templateUrl: './book-edit.component.html',
  providers: [BookForm, BookEditStore],
})
export class BookEditComponent {
  protected readonly bookForm = inject(BookForm);
  protected readonly bookEditStore = inject(BookEditStore);
  private readonly bookService = inject(BookService);
  private readonly categoryStore = inject(CategoryStore);
  private readonly notificationService = inject(NotificationService);

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly $params = toSignal(this.route.params, { initialValue: {} });

  protected readonly $id = computed(() => {
    const id = this.$params()['id'];
    return id ? Number(id) : null;
  });

  protected readonly $isEdit = computed(() => this.$id() !== null);

  protected readonly $categories = this.categoryStore.$categories;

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
      this.bookStore.reload();
      this.notificationService.notify(isEdit ? 'ACTUALIZADO' : 'CREADO');
      this.router.navigate(['/pages/book']);
    });
  }