import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [FormsModule],
  selector: 'app-calculator',
  styleUrl: './calculator.css',
  templateUrl: './calculator.html',
})
export class Calculator {
  // One-Way Binding (evento (keyup) + lectura desde $event)
  protected readonly oneWayNum1 = signal(0);
  protected readonly oneWayNum2 = signal(0);
  protected readonly oneWayResult = signal(0);

  // Two-Way Binding ([(ngModel)] requiere FormsModule)
  protected number1 = 0;
  protected number2 = 0;
  protected readonly twoWayResult = signal(0);

  protected getNumber1(event: Event) {
    const input = event.target as HTMLInputElement;
    this.oneWayNum1.set(+input.value);
  }

  protected getNumber2(event: Event) {
    const input = event.target as HTMLInputElement;
    this.oneWayNum2.set(+input.value);
  }

  protected sumOneWay() {
    this.oneWayResult.set(this.oneWayNum1() + this.oneWayNum2());
  }

  protected sumTwoWay() {
    this.twoWayResult.set(Number(this.number1) + Number(this.number2));
  }
}
