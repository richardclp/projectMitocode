import { Routes } from '@angular/router';
import { CategoryComponent } from './pages/category/category.component';
import { CategoryEditComponent } from './pages/category/category-edit/category-edit.component';
import { BookComponent } from './pages/book/book.component';
import { ClientComponent } from './pages/client/client.component';
import { ClientEditComponent } from './pages/client/client-edit/client-edit.component';

export const routes: Routes = [
  {
    path: 'pages/category',
    component: CategoryComponent,
    children: [
      { path: 'new', component: CategoryEditComponent },
      { path: 'edit/:id', component: CategoryEditComponent },
    ],
  },
  {
    path: 'pages/client',
    component: ClientComponent,
    children: [
      { path: 'new', component: ClientEditComponent },
      { path: 'edit/:id', component: ClientEditComponent },
    ],
  },
  {
    path: 'pages/book',
    component: BookComponent,
    children: [
      { path: 'new', component: BookEditComponent },
      { path: 'edit/:id', component: BookEditComponent },
    ],
  },
];