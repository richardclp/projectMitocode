import { httpResource } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Book } from '../model/book';
import { BookService } from '../services/book.service';
import { CategoryStore } from './category-store';

@Service({ autoProvided: false })
export class BookEditStore {
  private readonly bookService = inject(BookService);
  private readonly categoryStore = inject(CategoryStore);
  readonly $id = signal<number | null>(null);

  private readonly $bookRequest = computed(() => {
    const id = this.$id();
    return id ? `${this.bookService.resourceUrl}/${id}` : null;
  });

  readonly bookResource = httpResource<Book>(() => this.$bookRequest());

  setId(id: number | null) {
    this.$id.set(id);
  }
}