import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { InvestService } from '@app/core/services/invest.service';
import { UiService } from '@app/core/services/ui.service';
import { portfolioStats, portfolioAllocation, holdingValue, holdingPnlPercent } from '@app/data/query';
import { formatCurrency, formatPercent, formatCrypto, deltaColor } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { KpiCardComponent } from '@app/components/fin/kpi-card.component';
import { PortfolioDonutComponent } from '@app/components/fin/portfolio-donut.component';
import { MarketTableComponent } from '@app/components/fin/market-table.component';
import { TabsComponent, type TabItem } from '@app/components/ui/tabs.component';
import { ModalComponent } from '@app/components/ui/modal.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Currency, Holding, MarketAsset } from '@app/data/types';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

type Trade = { kind: 'buy'; asset: MarketAsset } | { kind: 'sell'; holding: Holding };

@Component({
  selector: 'app-investments-page',
  standalone: true,
  imports: [
    FormsModule,
    TranslocoModule,
    PageHeaderComponent,
    KpiCardComponent,
    PortfolioDonutComponent,
    MarketTableComponent,
    TabsComponent,
    ModalComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('invest.title')" [subtitle]="t('invest.subtitle')" [crumbs]="crumbs()" />

      <div class="mb-6 grid gap-4 sm:grid-cols-3">
        <app-kpi-card [title]="t('invest.kpis.value')" [value]="fmt(stats().value)" icon="wallet" accent="brand" />
        <app-kpi-card [title]="t('invest.kpis.invested')" [value]="fmt(stats().cost)" icon="coins" accent="info" />
        <app-kpi-card
          [title]="t('invest.kpis.pnl')"
          [value]="fmt(stats().pnl)"
          [icon]="stats().pnl >= 0 ? 'trending-up' : 'trending-down'"
          [accent]="stats().pnl >= 0 ? 'success' : 'error'"
          [trend]="stats().pnl >= 0 ? 'up' : 'down'"
          [trendValue]="pct(stats().pnlPercent)"
        />
      </div>

      <app-tabs [tabs]="tabs()" [value]="tab()" (onChange)="tab.set($event)" />

      @if (tab() === 0) {
        <!-- Portfolio -->
        <div class="space-y-6">
          <div class="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
            <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
              <h3 class="text-sm font-semibold text-heading">{{ t('invest.portfolio.allocation') }}</h3>
              <div class="mt-3">
                <app-portfolio-donut [allocation]="allocation()" [total]="stats().value" />
              </div>
            </div>

            <div class="surface-card overflow-hidden rounded-2xl border shadow-theme-sm">
              <div class="overflow-x-auto">
                <table class="w-full text-left text-sm">
                  <thead>
                    <tr class="border-b border-themed text-muted">
                      <th class="px-5 py-3 font-medium">{{ t('invest.holdings.asset') }}</th>
                      <th class="px-5 py-3 font-medium">{{ t('invest.holdings.qty') }}</th>
                      <th class="hidden px-5 py-3 font-medium sm:table-cell">{{ t('invest.holdings.price') }}</th>
                      <th class="px-5 py-3 font-medium">{{ t('invest.holdings.value') }}</th>
                      <th class="px-5 py-3 font-medium">{{ t('invest.holdings.pnl') }}</th>
                      <th class="px-5 py-3 text-right font-medium">{{ t('invest.market.action') }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (h of invest.holdings(); track h.id) {
                      <tr class="border-b border-themed last:border-0 hover:bg-gray-50 dark:hover:bg-white/5">
                        <td class="px-5 py-3">
                          <div class="flex items-center gap-3">
                            <span class="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/15">
                              <app-icon
                                [name]="h.assetClass === 'crypto' ? 'bitcoin' : h.assetClass === 'fund' ? 'pie-chart' : 'bar-chart'"
                                [size]="16"
                              />
                            </span>
                            <div>
                              <p class="font-semibold text-heading">{{ h.symbol }}</p>
                              <p class="text-xs text-muted">{{ h.name }}</p>
                            </div>
                          </div>
                        </td>
                        <td class="px-5 py-3 tabular-nums text-body">{{ h.quantity }}</td>
                        <td class="hidden px-5 py-3 tabular-nums text-body sm:table-cell">{{ fmt(h.price) }}</td>
                        <td class="px-5 py-3 font-medium tabular-nums text-heading">{{ fmt(value(h)) }}</td>
                        <td [class]="'px-5 py-3 font-medium tabular-nums ' + delta(pnl(h))">{{ pct(pnl(h)) }}</td>
                        <td class="px-5 py-3 text-right">
                          <button
                            type="button"
                            (click)="openSell(h)"
                            class="rounded-lg border border-themed px-3 py-1.5 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                          >
                            {{ t('invest.sell') }}
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      } @else {
        <!-- Market -->
        <app-market-table [assets]="invest.market()" [buyable]="true" (buy)="openBuy($event)" />
      }

      <app-modal [open]="trade() !== null" (closed)="trade.set(null)" [title]="modalTitle()" [hasFooter]="true">
        @if (trade(); as tr) {
          @if (tr.kind === 'buy') {
            <div class="space-y-3">
              <p class="text-sm text-muted">{{ t('invest.price') }}: {{ fmt(tr.asset.price) }}</p>
              <label class="block text-sm font-medium text-heading">{{ t('invest.buyAmount') }}</label>
              <div class="relative">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted">R$</span>
                <input
                  type="number"
                  [min]="0"
                  [(ngModel)]="amount"
                  placeholder="0,00"
                  class="focus-ring h-12 w-full rounded-lg border border-themed bg-transparent pl-10 pr-3 text-lg font-semibold tabular-nums text-heading"
                />
              </div>
              @if (num() > 0) {
                <p class="text-xs text-muted">≈ {{ crypto(num() / tr.asset.price, tr.asset.symbol) }}</p>
              }
            </div>
          } @else {
            <div class="space-y-3">
              <p class="text-sm text-muted">{{ t('invest.available') }}: {{ tr.holding.quantity }} {{ tr.holding.symbol }}</p>
              <label class="block text-sm font-medium text-heading">{{ t('invest.sellQty') }}</label>
              <input
                type="number"
                [min]="0"
                step="any"
                [(ngModel)]="amount"
                placeholder="0"
                class="focus-ring h-12 w-full rounded-lg border border-themed bg-transparent px-3 text-lg font-semibold tabular-nums text-heading"
              />
              @if (num() > 0) {
                <p class="text-xs text-muted">≈ {{ fmt(num() * tr.holding.price) }}</p>
              }
            </div>
          }
        }

        <ng-container modalFooter>
          <button type="button" (click)="trade.set(null)" class="rounded-lg border border-themed px-4 py-2 text-sm text-body">
            {{ t('common.cancel') }}
          </button>
          <button type="button" (click)="submitTrade()" class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
            {{ t('common.confirm') }}
          </button>
        </ng-container>
      </app-modal>
    </ng-container>
  `,
})
export class InvestmentsPageComponent {
  protected invest = inject(InvestService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  readonly tab = signal(0);
  readonly trade = signal<Trade | null>(null);
  protected amount: string | number = '';

  readonly stats = computed(() => portfolioStats(this.invest.holdings()));
  readonly allocation = computed(() => portfolioAllocation(this.invest.holdings()));
  readonly num = computed(() => Number(this.amount));

  constructor() {
    usePageTitle('invest.title');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  tabs(): TabItem[] {
    return [
      { label: this.transloco.translate('invest.tabs.portfolio'), icon: 'pie-chart' },
      { label: this.transloco.translate('invest.tabs.market'), icon: 'bitcoin' },
    ];
  }

  crumbs(): Crumb[] {
    return [
      { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: this.transloco.translate('invest.title') },
    ];
  }

  modalTitle() {
    const tr = this.trade();
    if (!tr) return '';
    return tr.kind === 'buy'
      ? this.transloco.translate('invest.buyTitle', { symbol: tr.asset.symbol })
      : this.transloco.translate('invest.sellTitle', { symbol: tr.holding.symbol });
  }

  fmt(v: number) {
    return formatCurrency(v, this.lang(), 'BRL');
  }
  pct(v: number) {
    return formatPercent(v, this.lang());
  }
  crypto(v: number, sym: string) {
    return formatCrypto(v, sym as Currency, this.lang());
  }
  delta(v: number) {
    return deltaColor(v);
  }
  value(h: Holding) {
    return holdingValue(h);
  }
  pnl(h: Holding) {
    return holdingPnlPercent(h);
  }

  openBuy(asset: MarketAsset) {
    this.trade.set({ kind: 'buy', asset });
    this.amount = '';
  }
  openSell(holding: Holding) {
    this.trade.set({ kind: 'sell', holding });
    this.amount = '';
  }

  submitTrade() {
    const val = Number(this.amount);
    if (val <= 0) {
      this.ui.notifyError(this.transloco.translate('invest.invalidAmount'));
      return;
    }
    const tr = this.trade();
    if (tr?.kind === 'buy') {
      this.invest.buy(tr.asset.id, val);
      this.ui.notifySuccess(this.transloco.translate('invest.bought', { symbol: tr.asset.symbol }));
    } else if (tr?.kind === 'sell') {
      const ok = this.invest.sell(tr.holding.id, val);
      if (!ok) {
        this.ui.notifyError(this.transloco.translate('invest.invalidQty'));
        return;
      }
      this.ui.notifySuccess(this.transloco.translate('invest.sold', { symbol: tr.holding.symbol }));
    }
    this.trade.set(null);
    this.amount = '';
  }
}
