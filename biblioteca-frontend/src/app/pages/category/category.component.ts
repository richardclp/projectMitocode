import { Component, effect, inject, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Category } from '../../model/category';
import { CategoryStore } from '../../store/category.store';

@Component({
  imports: [
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatPaginatorModule,
    MatSortModule,
    MatIconModule,
    RouterOutlet,
    RouterLink,
  ],
  selector: 'app-category',
  styleUrl: './category.component.css',
  templateUrl: './category.component.html',
})
export class CategoryComponent {
  private readonly categoryStore = inject(CategoryStore);
  protected readonly $categories = this.categoryStore.$categories;

  protected readonly dataSource = new MatTableDataSource<Category>();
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
    effect(() => {
      const data = this.$categories();
      const paginator = this.$paginator();
      const sort = this.$sort();

      this.dataSource.data = data;
      this.dataSource.paginator = paginator ?? null;
      this.dataSource.sort = sort ?? null;
    });
  }

  protected applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }
}
