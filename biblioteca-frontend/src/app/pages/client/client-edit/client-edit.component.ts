import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Client } from '../../../model/client';
import { ClientService } from '../../../services/client.service';
import { NotificationService } from '../../../services/notification.service';
import { ClientEditStore } from '../../../store/client-edit.store';
import { ClientStore } from '../../../store/client.store';
import { ClientForm } from '../../forms/client.form';

@Component({
  imports: [
    FormRoot,
    FormField,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
    MatIconModule,
    RouterLink,
  ],
  selector: 'app-client-edit',
  styleUrl: './client-edit.component.css',
  templateUrl: './client-edit.component.html',
  providers: [ClientForm, ClientEditStore],
})
export class ClientEditComponent {
  protected readonly clientForm = inject(ClientForm);
  protected readonly clientEditStore = inject(ClientEditStore);
  private readonly clientStore = inject(ClientStore);
  private readonly clientService = inject(ClientService);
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
      this.clientEditStore.setId(this.$id());
    });

    effect(() => {
      if (this.clientEditStore.clientResource.hasValue()) {
        this.clientForm.patch(this.clientEditStore.clientResource.value());
      }
    });
  }

  protected operate() {
    if (this.clientForm.isInvalid()) return;

    const isEdit = this.$isEdit();
    const id = this.$id();
    const client: Client = this.clientForm.value();

    const operation$ = isEdit
      ? this.clientService.update(id, client)
      : this.clientService.save(client);

    operation$.subscribe(() => {
      this.clientStore.reload();
      this.notificationService.notify(isEdit ? 'ACTUALIZADO' : 'CREADO');
      this.router.navigate(['/pages/client']);
    });
  }
}
