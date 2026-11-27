import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { UiService } from '@app/core/services/ui.service';
import { formatCurrency } from '@app/lib/format';
import { IconComponent } from '@app/components/ui/icon-base.component';

/** Hero total-balance card with a privacy eye toggle bound to fin-ui. */
@Component({
  selector: 'app-balance-card',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      *transloco="let t"
      class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 via-brand-500 to-brand-400 p-6 text-white shadow-theme-lg"
    >
      <div class="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10"></div>
      <div class="absolute -bottom-12 -left-6 h-36 w-36 rounded-full bg-white/5"></div>

      <div class="relative flex items-start justify-between">
        <div class="flex items-center gap-2 text-sm text-white/80">
          <app-icon name="wallet" [size]="16" />
          {{ t('dashboard.totalBalance') }}
        </div>
        <button
          type="button"
          (click)="ui.toggleBalanceHidden()"
          [attr.aria-label]="t('appNav.toggleBalance')"
          class="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
        >
          <app-icon [name]="ui.balanceHidden() ? 'eye-off' : 'eye'" [size]="18" />
        </button>
      </div>

      <div class="relative mt-4">
        <p class="text-3xl font-bold tabular-nums tracking-tight sm:text-4xl">
          {{ ui.balanceHidden() ? '••••••••' : display() }}
        </p>
        @if (changePercent != null) {
          <p class="mt-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium">
            <app-icon
              [name]="changePercent >= 0 ? 'arrow-up-right' : 'arrow-down-left'"
              [size]="12"
              [strokeWidth]="2.4"
            />
            {{ abs(changePercent).toFixed(1) }}% {{ t('dashboard.thisMonth') }}
          </p>
        }
      </div>

      <div class="relative mt-6 flex flex-wrap gap-2">
        <a
          routerLink="/app/transferir"
          class="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-brand-600 transition hover:bg-white/90"
        >
          <app-icon name="send" [size]="16" /> {{ t('dashboard.actions.transfer') }}
        </a>
        <a
          routerLink="/app/contas"
          class="inline-flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/25"
        >
          <app-icon name="plus" [size]="16" /> {{ t('dashboard.actions.deposit') }}
        </a>
      </div>
    </div>
  `,
})
export class BalanceCardComponent {
  protected ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  /** total balance in BRL */
  @Input({ required: true }) set value(v: number) {
    this._value.set(v);
  }
  /** optional month net delta % for the trend chip */
  @Input() changePercent?: number;

  private _value = signal(0);
  protected abs = Math.abs;

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly display = computed(() => formatCurrency(this._value(), this.lang(), 'BRL'));
}
