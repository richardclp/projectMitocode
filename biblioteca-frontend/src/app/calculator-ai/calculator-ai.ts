import { Component, computed, signal } from '@angular/core';

type Operator = '+' | '-' | '*' | '/';

@Component({
  imports: [],
  selector: 'app-calculator-ai',
  styleUrl: './calculator-ai.css',
  templateUrl: './calculator-ai.html',
})
export class CalculatorAi {
  protected readonly current = signal('0');
  protected readonly previous = signal<number | null>(null);
  protected readonly operator = signal<Operator | null>(null);
  protected readonly overwrite = signal(true);
  protected readonly hasError = signal(false);

  protected readonly digits = ['7', '8', '9', '4', '5', '6', '1', '2', '3'];

  protected readonly expression = computed(() => {
    const prev = this.previous();
    const op = this.operator();
    return prev !== null && op ? `${prev} ${this.symbol(op)}` : '';
  });

  protected inputDigit(digit: string) {
    if (this.hasError()) this.clear();
    if (this.overwrite()) {
      this.current.set(digit);
      this.overwrite.set(false);
    } else {
      this.current.update((c) => (c === '0' ? digit : c.length < 15 ? c + digit : c));
    }
  }

  protected inputDecimal() {
    if (this.hasError()) this.clear();
    if (this.overwrite()) {
      this.current.set('0.');
      this.overwrite.set(false);
    } else if (!this.current().includes('.')) {
      this.current.update((c) => c + '.');
    }
  }

  protected chooseOperator(op: Operator) {
    if (this.hasError()) return;
    if (this.operator() && !this.overwrite()) {
      this.calculate();
      if (this.hasError()) return;
    }
    this.previous.set(Number(this.current()));
    this.operator.set(op);
    this.overwrite.set(true);
  }

  protected equals() {
    if (this.hasError() || !this.operator()) return;
    this.calculate();
    this.previous.set(null);
    this.operator.set(null);
  }

  protected clear() {
    this.current.set('0');
    this.previous.set(null);
    this.operator.set(null);
    this.overwrite.set(true);
    this.hasError.set(false);
  }

  protected backspace() {
    if (this.hasError()) return this.clear();
    if (this.overwrite()) return;
    this.current.update((c) => (c.length > 1 ? c.slice(0, -1) : '0'));
  }

  private calculate() {
    const a = this.previous();
    const op = this.operator();
    if (a === null || !op) return;
    const b = Number(this.current());

    if (op === '/' && b === 0) {
      this.current.set('No se puede dividir entre 0');
      this.hasError.set(true);
      this.previous.set(null);
      this.operator.set(null);
      return;
    }

    const result = { '+': a + b, '-': a - b, '*': a * b, '/': a / b }[op];
    this.current.set(String(Number(result.toPrecision(12))));
    this.overwrite.set(true);
  }

  private symbol(op: Operator): string {
    return { '+': '+', '-': '−', '*': '×', '/': '÷' }[op];
  }
}
