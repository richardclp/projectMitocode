import { Routes } from '@angular/router';
import { CategoryComponent } from './pages/category/category.component';
import { CategoryEditComponent } from './pages/category/category-edit/category-edit.component';
import { BookComponent } from './pages/book/book.component';

export const routes: Routes = [
  {
    path: 'pages/category',
    component: CategoryComponent,
    children: [
      { path: 'new', component: CategoryEditComponent },
      { path: 'edit/:id', component: CategoryEditComponent },
    ],
  },
  { path: 'pages/book', component: BookComponent },
];
