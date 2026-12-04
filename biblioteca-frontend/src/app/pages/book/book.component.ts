import { Component, effect, inject, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Book } from '../../model/book';
import { BookService } from '../../services/book.service';
import { BookStore } from '../../store/book.store';
import { NotificationService } from '../../services/notification.service';
import { tap } from 'rxjs';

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
    RouterOutlet,
    RouterLink,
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
  }

  private setupTableEffect() {
    // Subscribe to books observable and set data source
    this.bookStore.$books.subscribe({
      next: (books) => {
        this.dataSource.data = books;
      },
      error: (err) => {
        console.error('Error loading books:', err);
      },
    });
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