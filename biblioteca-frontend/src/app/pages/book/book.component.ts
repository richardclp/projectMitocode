import { Component, effect, inject, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { filter, switchMap, tap } from 'rxjs';
import { Book } from '../../model/book';
import { BookService } from '../../services/book.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { BookStore } from '../../store/book.store';
import { BookDialogData, BookEditComponent } from './book-edit/book-edit.component';

@Component({
  imports: [
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatPaginatorModule,
    MatSortModule,
    MatIconModule,
    MatSnackBarModule,
  ],
  providers: [BookStore],
  selector: 'app-book',
  styleUrl: './book.component.css',
  templateUrl: './book.component.html',
})
export class BookComponent {
  private readonly bookService = inject(BookService);
  private readonly bookStore = inject(BookStore);
  private readonly notificationService = inject(NotificationService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  protected readonly $books = this.bookStore.$books;

  protected readonly dataSource = new MatTableDataSource<Book>();
  protected readonly displayedColumns: string[] = [
    'id',
    'titulo',
    'autor',
    'isbn',
    'disponible',
    'actions',
  ];
  protected readonly $paginator = viewChild(MatPaginator);
  protected readonly $sort = viewChild(MatSort);

  constructor() {
    this.setupTableEffect();
    this.setupNotificationEffect();
  }

  private setupTableEffect() {
    effect(() => {
      const data = this.$books();
      const paginator = this.$paginator();
      const sort = this.$sort();

      this.dataSource.data = data;
      this.dataSource.paginator = paginator ?? null;
      this.dataSource.sort = sort ?? null;
    });
  }

  private setupNotificationEffect() {
    effect(() => {
      const message = this.notificationService.$message();
      if (message) {
        this.snackBar.open(message, 'INFO', {
          duration: 3000,
          horizontalPosition: 'left',
          verticalPosition: 'top',
        });
        this.notificationService.clear();
      }
    });
  }

  protected openDialog(id: number | null = null) {
    this.dialog
      .open<BookEditComponent, BookDialogData, boolean>(BookEditComponent, {
        data: { id },
        width: '520px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .pipe(
        filter((saved) => saved === true),
        tap(() => {
          this.bookStore.reload();
          this.notificationService.notify(id ? 'ACTUALIZADO' : 'CREADO');
        }),
      )
      .subscribe();
  }

  protected delete(id: number) {
    this.dialog
      .open(ConfirmDialogComponent)
      .afterClosed()
      .pipe(
        filter((confirmed) => confirmed === true),
        switchMap(() => this.bookService.delete(id)),
        tap(() => {
          this.bookStore.reload();
          this.notificationService.notify('ELIMINADO');
        }),
      )
      .subscribe();
  }

  protected applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }
}
