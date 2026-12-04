import { httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Client } from '../model/client';
import { ClientService } from '../services/client.service';

@Service({ autoProvided: false })
export class ClientStore {
  private readonly clientService = inject(ClientService);

  readonly clientsResource = httpResource<Client[]>(
    () => this.clientService.resourceUrl,
    { defaultValue: [] },
  );

  readonly $clients = this.clientsResource.value;
  readonly $loading = this.clientsResource.isLoading;
  readonly $error = this.clientsResource.error;

  reload() {
    this.clientsResource.reload();
  }
}