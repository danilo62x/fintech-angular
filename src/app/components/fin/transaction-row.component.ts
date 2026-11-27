import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { formatDate } from '@app/lib/format';
import { CategoryIconComponent } from './category-icon.component';
import { AmountTextComponent } from './amount-text.component';
import { StatusPillComponent } from './status-pill.component';
import type { Transaction } from '@app/data/types';

@Component({
  selector: 'app-transaction-row',
  standalone: true,
  imports: [TranslocoModule, CategoryIconComponent, AmountTextComponent, StatusPillComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      *transloco="let t"
      type="button"
      (click)="clicked.emit()"
      class="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-gray-50 dark:hover:bg-white/5"
    >
      <app-category-icon [category]="tx.category" />
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-medium text-heading">{{ tx.description }}</p>
        <p class="truncate text-xs text-muted">
          {{ t('tx.categories.' + tx.category) }} · {{ date() }}
        </p>
      </div>
      <div class="flex flex-col items-end gap-1">
        <app-amount-text [value]="tx.amount" [currency]="tx.currency" />
        @if (showStatus && tx.status !== 'completed') {
          <app-status-pill [status]="tx.status" />
        }
      </div>
    </button>
  `,
})
export class TransactionRowComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  @Input({ required: true }) set tx(v: Transaction) {
    this._tx.set(v);
  }
  get tx() {
    return this._tx();
  }
  @Input() showStatus = false;
  @Output() clicked = new EventEmitter<void>();

  private _tx = signal<Transaction>({} as Transaction);

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly date = computed(() => formatDate(this._tx().date, this.lang()));
}
