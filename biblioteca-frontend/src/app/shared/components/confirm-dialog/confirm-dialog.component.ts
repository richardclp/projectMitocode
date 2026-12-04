import { Component, inject } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogRef } from '@angular/material/dialog';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <mat-dialog-content>
      <mat-dialog-title>Confirmar</mat-dialog-title>
      <p>¿Está seguro de eliminar este registro?</p>
    </mat-dialog-content>

    <div mat-dialog-actions align="end">
      <button mat-button (click)="onNoClick()">Cancelar</button>
      <button
        mat-flat-button
        class="cancel-button"
        [mat-dialog-close]="true"
        cdkFocusInitial
        >Eliminar</button
      >
    </div>
  `,
  styles: [],
  standalone: true,
  imports: [MatDialogModule, MatButtonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class ConfirmDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<ConfirmDialogComponent>);

  onNoClick(): void {
    this.dialogRef.close(false);
  }
}