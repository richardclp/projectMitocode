import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatListModule } from '@angular/material/list';
import { Reservation } from '../../../model/reservation';

@Component({
  selector: 'app-reservation-detail-dialog',
  imports: [DatePipe, MatDialogModule, MatButtonModule, MatListModule],
  templateUrl: './reservation-detail-dialog.component.html',
  styleUrl: './reservation-detail-dialog.component.css',
})
export class ReservationDetailDialogComponent {
  protected readonly reservation = inject<Reservation>(MAT_DIALOG_DATA);
}
