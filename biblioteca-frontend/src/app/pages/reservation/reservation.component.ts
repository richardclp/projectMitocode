import { DatePipe, formatDate } from '@angular/common';
import { Component, effect, inject, viewChild } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTabGroup, MatTabsModule } from '@angular/material/tabs';
import { FilterReservationDTO } from '../../model/filter-reservation-dto';
import { Reservation } from '../../model/reservation';
import { ReservationSearchStore } from '../../store/reservation-search.store';
import { ReservationSearchForm } from '../forms/reservation-search.form';
import { ReservationDetailDialogComponent } from './reservation-detail-dialog/reservation-detail-dialog.component';

@Component({
  selector: 'app-reservation',
  imports: [
    DatePipe,
    FormField,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatSnackBarModule,
  ],
  providers: [ReservationSearchForm, ReservationSearchStore, provideNativeDateAdapter()],
  templateUrl: './reservation.component.html',
  styleUrl: './reservation.component.css',
})
export class ReservationComponent {
  protected readonly searchForm = inject(ReservationSearchForm);
  protected readonly searchStore = inject(ReservationSearchStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly $tabGroup = viewChild(MatTabGroup);
  protected readonly $paginator = viewChild(MatPaginator);

  protected readonly dataSource = new MatTableDataSource<Reservation>();
  protected readonly displayedColumns = ['fechaReserva', 'client', 'libros', 'actions'];

  constructor() {
    effect(() => {
      this.dataSource.data = this.searchStore.$reservations();
      this.dataSource.paginator = this.$paginator() ?? null;
    });
  }

  protected search() {
    if (this.$tabGroup()?.selectedIndex === 0) {
      this.searchByClient();
    } else {
      this.searchByDates();
    }
  }

  private searchByClient() {
    if (!this.searchForm.isClientValid()) {
      this.snackBar.open('Ingrese una cédula o un nombre para buscar', 'INFO', {
        duration: 2500,
      });
      return;
    }

    const { cedula, fullname } = this.searchForm.value();
    const dto = new FilterReservationDTO(cedula.trim() || null, fullname.trim() || null);
    this.searchStore.searchByClient(dto);
  }

  private searchByDates() {
    if (!this.searchForm.isDatesValid()) {
      this.snackBar.open('Seleccione un rango de fechas', 'INFO', {
        duration: 2500,
      });
      return;
    }

    const { startDate, endDate } = this.searchForm.value();
    if (!startDate || !endDate) return;

    const date1 = formatDate(startDate, "yyyy-MM-dd'T'00:00:00", 'en-US');
    const date2 = formatDate(endDate, "yyyy-MM-dd'T'23:59:59", 'en-US');
    this.searchStore.searchByDates(date1, date2);
  }

  protected showAll() {
    this.searchForm.reset();
    this.searchStore.loadAll();
  }

  protected viewDetails(reservation: Reservation) {
    this.dialog.open(ReservationDetailDialogComponent, {
      data: reservation,
      width: '600px',
      maxWidth: '95vw',
    });
  }
}
