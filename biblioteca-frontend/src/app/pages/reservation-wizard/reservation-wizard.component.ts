import { DatePipe, formatDate } from '@angular/common';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { Book } from '../../model/book';
import { Reservation } from '../../model/reservation';
import { ReservationService } from '../../services/reservation.service';
import { ReservationWizardStore } from '../../store/reservation-wizard.store';
import { ReservationWizardForm } from '../forms/reservation-wizard.form';

@Component({
  selector: 'app-reservation-wizard',
  imports: [
    DatePipe,
    FormField,
    MatStepperModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatChipsModule,
    MatSnackBarModule,
  ],
  providers: [ReservationWizardForm, ReservationWizardStore, provideNativeDateAdapter()],
  templateUrl: './reservation-wizard.component.html',
  styleUrl: './reservation-wizard.component.css',
})
export class ReservationWizardComponent {
  protected readonly wizardForm = inject(ReservationWizardForm);
  private readonly wizardStore = inject(ReservationWizardStore);
  private readonly reservationService = inject(ReservationService);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly $stepper = viewChild(MatStepper);
  protected readonly minDate = new Date();

  protected readonly $clients = this.wizardStore.$clients;
  protected readonly $books = this.wizardStore.$books;
  protected readonly $loading = this.wizardStore.$loading;

  protected readonly $selectedBooks = signal<Book[]>([]);
  protected readonly $bookFilter = signal('');

  protected readonly $filteredBooks = computed(() => {
    const term = this.$bookFilter().trim().toLowerCase();
    const books = this.$books();
    if (!term) return books;

    return books.filter(
      (book) =>
        book.titulo.toLowerCase().includes(term) ||
        book.autor.toLowerCase().includes(term) ||
        book.isbn.toLowerCase().includes(term),
    );
  });

  protected readonly $step1Completed = computed(() => this.wizardForm.isHeaderValid());

  protected readonly $selectedClient = computed(() =>
    this.$clients().find((c) => c.id === this.wizardForm.value().idClient),
  );

  protected readonly $canSave = computed(
    () =>
      this.$step1Completed() && !!this.$selectedClient() && this.$selectedBooks().length > 0,
  );

  protected onFilterInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.$bookFilter.set(value);
  }

  protected isSelected(bookId: number): boolean {
    return this.$selectedBooks().some((book) => book.id === bookId);
  }

  protected toggleBook(book: Book) {
    if (!book.disponible) return;

    this.$selectedBooks.update((books) =>
      books.some((item) => item.id === book.id)
        ? books.filter((item) => item.id !== book.id)
        : [...books, book],
    );
  }

  protected removeBook(bookId: number) {
    this.$selectedBooks.update((books) => books.filter((book) => book.id !== bookId));
  }

  protected nextManualStep() {
    if (this.$selectedBooks().length === 0) {
      this.snackBar.open('Debe seleccionar al menos un libro disponible', 'INFO', {
        duration: 2500,
      });
      return;
    }

    this.$stepper()?.next();
  }

  protected save() {
    if (!this.$canSave()) return;

    const client = this.$selectedClient();
    const { fechaReserva } = this.wizardForm.value();
    if (!client || !fechaReserva) return;

    const reservation: Reservation = {
      client,
      fechaReserva: this.toLocalDateTime(fechaReserva),
      details: this.$selectedBooks().map((book) => ({ book })),
    };

    this.reservationService.saveTransactional(reservation).subscribe(() => {
      this.snackBar.open('RESERVA REGISTRADA', 'INFO', {
        duration: 3000,
      });
      this.cleanControls();
    });
  }

  private toLocalDateTime(date: Date): string {
    return formatDate(date, "yyyy-MM-dd'T'HH:mm:ss", 'en-US');
  }

  private cleanControls() {
    this.wizardForm.reset();
    this.$selectedBooks.set([]);
    this.$bookFilter.set('');
    this.$stepper()?.reset();
  }
}
