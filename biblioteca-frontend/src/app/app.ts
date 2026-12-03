import { Component, signal } from '@angular/core';
import { Calculator } from './calculator/calculator';
import { CalculatorAi } from './calculator-ai/calculator-ai';

@Component({
  imports: [Calculator, CalculatorAi],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('biblioteca-frontendd');
}
