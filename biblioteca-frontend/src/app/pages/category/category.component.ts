import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet, RouterLink, MatButtonModule],
  selector: 'app-category',
  styleUrl: './category.component.css',
  templateUrl: './category.component.html',
})
export class CategoryComponent {}
