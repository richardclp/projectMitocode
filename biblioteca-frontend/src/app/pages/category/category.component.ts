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
import { filter, switchMap, tap } from 'rxjs';
import { Category } from '../../model/category';
import { CategoryService } from '../../services/category.service';
import { NotificationService } from '../../services/notification.service';
import { CategoryStore } from '../../store/category.store';
import { CategoryDialogData, CategoryEditComponent } from './category-edit/category-edit.component';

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
  providers: [CategoryStore],
  selector: 'app-category',
  styleUrl: './category.component.css',
  templateUrl: './category.component.html',
})
export class CategoryComponent {
  private readonly categoryService = inject(CategoryService);
  private readonly categoryStore = inject(CategoryStore);
  private readonly notificationService = inject(NotificationService);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly $categories = this.categoryStore.$categories;

  protected readonly dataSource = new MatTableDataSource<Category>();

  private readonly dialog = inject(MatDialog);
  protected readonly displayedColumns: string[] = [
    'id',
    'nombre',
    'descripcion',
    'estado',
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
      const data = this.$categories();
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
      .open<CategoryEditComponent, CategoryDialogData, boolean>(CategoryEditComponent, {
        data: { id },
        width: '520px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .pipe(
        filter((saved) => saved === true),
        tap(() => {
          this.categoryStore.reload();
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
        switchMap(() => this.categoryService.delete(id)),
        tap(() => {
          this.categoryStore.reload();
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
