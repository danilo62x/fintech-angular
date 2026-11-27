import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { formatSigned } from '@app/lib/format';
import type { Currency } from '@app/data/types';

/** Money amount: green for inflow, red for outflow when `signed`. */
@Component({
  selector: 'app-amount-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="'font-semibold tabular-nums ' + color() + ' ' + class">{{ text() }}</span>`,
})
export class AmountTextComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  @Input({ required: true }) set value(v: number) {
    this._value.set(v);
  }
  @Input({ required: true }) set currency(v: Currency) {
    this._currency.set(v);
  }
  @Input() set signed(v: boolean) {
    this._signed.set(v);
  }
  @Input() class = '';

  private _value = signal(0);
  private _currency = signal<Currency>('BRL');
  private _signed = signal(true);

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly text = computed(() => formatSigned(this._value(), this._currency(), this.lang()));
  readonly color = computed(() => {
    if (!this._signed()) return 'text-heading';
    const v = this._value();
    if (v > 0) return 'text-success-600 dark:text-success-500';
    if (v < 0) return 'text-error-600 dark:text-error-500';
    return 'text-body';
  });
}
