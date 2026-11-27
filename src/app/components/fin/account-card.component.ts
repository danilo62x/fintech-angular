import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { UiService } from '@app/core/services/ui.service';
import { formatAmount, maskTail } from '@app/lib/format';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Account } from '@app/data/types';

const TYPE_ICON: Record<Account['type'], string> = {
  checking: 'bank',
  savings: 'coins',
  crypto: 'bitcoin',
};

@Component({
  selector: 'app-account-card',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      *transloco="let t"
      type="button"
      (click)="clicked.emit()"
      class="surface-card flex w-full items-center gap-4 rounded-2xl border p-4 text-left shadow-theme-sm transition hover:shadow-theme-md"
    >
      <span
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white"
        [style.backgroundColor]="account.color"
      >
        <app-icon [name]="typeIcon" [size]="22" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="truncate font-semibold text-heading">{{ account.name }}</p>
        <p class="truncate text-xs text-muted">
          {{ t('accounts.types.' + account.type) }} · {{ mask(account.number) }}
        </p>
      </div>
      <div class="text-right">
        <p class="font-bold tabular-nums text-heading">
          {{ ui.balanceHidden() ? '••••' : display() }}
        </p>
      </div>
    </button>
  `,
})
export class AccountCardComponent {
  protected ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  @Input({ required: true }) set account(v: Account) {
    this._account.set(v);
    this.typeIcon = TYPE_ICON[v.type];
  }
  get account() {
    return this._account();
  }
  /** override balance (e.g. crypto wallet value computed from holdings) */
  @Input() set balance(v: number | undefined) {
    this._balance.set(v);
  }
  @Output() clicked = new EventEmitter<void>();

  private _account = signal<Account>({} as Account);
  private _balance = signal<number | undefined>(undefined);
  protected typeIcon = 'bank';
  protected mask = maskTail;

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly display = computed(() => {
    const a = this._account();
    const value = this._balance() ?? a.balance;
    return formatAmount(value, a.currency, this.lang());
  });
}
