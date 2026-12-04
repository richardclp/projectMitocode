import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Client } from '../../../model/client';
import { ClientService } from '../../../services/client.service';
import { ClientEditStore } from '../../../store/client-edit.store';
import { ClientForm } from '../../forms/client.form';

export interface ClientDialogData {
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
  ],
  selector: 'app-client-edit',
  styleUrl: './client-edit.component.css',
  templateUrl: './client-edit.component.html',
  providers: [ClientForm, ClientEditStore],
})
export class ClientEditComponent {
  protected readonly clientForm = inject(ClientForm);
  protected readonly clientEditStore = inject(ClientEditStore);
  private readonly clientService = inject(ClientService);
  private readonly data = inject<ClientDialogData>(MAT_DIALOG_DATA, { optional: true });
  private readonly dialogRef = inject(MatDialogRef<ClientEditComponent, boolean>);

  protected readonly $id = signal<number | null>(this.data?.id ?? null);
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
      this.dialogRef.close(true);
    });
  }
}
