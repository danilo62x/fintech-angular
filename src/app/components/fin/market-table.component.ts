import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { formatCurrency, formatPercent, formatCompact, deltaColor } from '@app/lib/format';
import { SparklineComponent } from './sparkline.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { MarketAsset } from '@app/data/types';

/** Crypto market table with price, 24h change, market cap and sparkline. */
@Component({
  selector: 'app-market-table',
  standalone: true,
  imports: [TranslocoModule, SparklineComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="surface-card overflow-hidden rounded-2xl border" *transloco="let t">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-themed text-muted">
              <th class="px-5 py-3 font-medium">{{ t('invest.market.asset') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('invest.market.price') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('invest.market.change') }}</th>
              <th class="hidden px-5 py-3 font-medium md:table-cell">{{ t('invest.market.cap') }}</th>
              <th class="hidden px-5 py-3 font-medium sm:table-cell">{{ t('invest.market.last24h') }}</th>
              @if (buyable) { <th class="px-5 py-3 font-medium text-right">{{ t('invest.market.action') }}</th> }
            </tr>
          </thead>
          <tbody>
            @for (a of assets; track a.id) {
              <tr class="border-b border-themed last:border-0 hover:bg-gray-50 dark:hover:bg-white/5">
                <td class="px-5 py-3">
                  <div class="flex items-center gap-3">
                    <span
                      class="flex h-9 w-9 items-center justify-center rounded-full bg-warning-50 text-warning-600 dark:bg-warning-500/15"
                    >
                      <app-icon name="coins" [size]="16" />
                    </span>
                    <div>
                      <p class="font-semibold text-heading">{{ a.symbol }}</p>
                      <p class="text-xs text-muted">{{ a.name }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-5 py-3 font-medium tabular-nums text-heading">{{ price(a) }}</td>
                <td [class]="'px-5 py-3 font-medium tabular-nums ' + delta(a)">{{ percent(a) }}</td>
                <td class="hidden px-5 py-3 tabular-nums text-muted md:table-cell">{{ cap(a) }}</td>
                <td class="hidden px-5 py-3 sm:table-cell">
                  <app-sparkline [data]="a.sparkline" [change]="a.change24h" />
                </td>
                @if (buyable) {
                  <td class="px-5 py-3 text-right">
                    <button
                      type="button"
                      (click)="buy.emit(a)"
                      class="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-brand-600"
                    >
                      {{ t('invest.buy') }}
                    </button>
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class MarketTableComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  @Input() assets: MarketAsset[] = [];
  /** when true, render a Buy action column */
  @Input() buyable = false;
  @Output() buy = new EventEmitter<MarketAsset>();

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  price(a: MarketAsset) {
    return formatCurrency(a.price, this.lang(), 'BRL');
  }
  percent(a: MarketAsset) {
    return formatPercent(a.change24h, this.lang());
  }
  cap(a: MarketAsset) {
    return formatCompact(a.marketCap, this.lang());
  }
  delta(a: MarketAsset) {
    return deltaColor(a.change24h);
  }
}
