import { httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Book } from '../model/book';
import { Client } from '../model/client';
import { BookService } from '../services/book.service';
import { ClientService } from '../services/client.service';

@Service({ autoProvided: false })
export class ReservationWizardStore {
  private readonly clientService = inject(ClientService);
  private readonly bookService = inject(BookService);

  readonly clientsResource = httpResource<Client[]>(() => this.clientService.resourceUrl, {
    defaultValue: [],
  });

  readonly booksResource = httpResource<Book[]>(() => this.bookService.resourceUrl, {
    defaultValue: [],
  });

  readonly $clients = this.clientsResource.value;
  readonly $books = this.booksResource.value;
  readonly $loading = () => this.clientsResource.isLoading() || this.booksResource.isLoading();
}
