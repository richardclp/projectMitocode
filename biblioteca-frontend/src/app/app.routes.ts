import { Routes } from '@angular/router';
import { BookComponent } from './pages/book/book.component';
import { CategoryComponent } from './pages/category/category.component';
import { ClientComponent } from './pages/client/client.component';

export const routes: Routes = [
  { path: 'pages/category', component: CategoryComponent },
  { path: 'pages/client', component: ClientComponent },
  { path: 'pages/book', component: BookComponent },
  {
    path: 'pages/reservation-wizard',
    loadComponent: () =>
      import('./pages/reservation-wizard/reservation-wizard.component').then(
        (m) => m.ReservationWizardComponent,
      ),
  },
  {
    path: 'pages/reservation',
    loadComponent: () =>
      import('./pages/reservation/reservation.component').then(
        (m) => m.ReservationComponent,
      ),
  },
  {
    path: 'pages/report',
    loadComponent: () =>
      import('./pages/report/report.component').then((m) => m.ReportComponent),
  },
];
