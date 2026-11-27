import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { usePageTitle } from '@app/core/page-title';
import { AuthService } from '@app/core/services/auth.service';
import { BankService } from '@app/core/services/bank.service';
import { InvestService } from '@app/core/services/invest.service';
import { NET_WORTH } from '@app/data/mock';
import { totalBalance, monthFlow, spendingByCategory, portfolioValue, sortByDateDesc } from '@app/data/query';
import { formatCurrency, formatCompact } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { ApexChartComponent } from '@app/components/ui/apex-chart.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import { BalanceCardComponent } from '@app/components/fin/balance-card.component';
import { KpiCardComponent } from '@app/components/fin/kpi-card.component';
import { AccountCardComponent } from '@app/components/fin/account-card.component';
import { TransactionRowComponent } from '@app/components/fin/transaction-row.component';
import { AssetRowComponent } from '@app/components/fin/asset-row.component';

type Period = 'week' | 'month' | 'year';

const QUICK_ACTIONS = [
  { to: '/app/transferir', icon: 'send', key: 'transfer' },
  { to: '/app/transacoes', icon: 'file-invoice', key: 'pay' },
  { to: '/app/contas', icon: 'plus-circle', key: 'deposit' },
  { to: '/app/investimentos', icon: 'trending-up', key: 'invest' },
];

const CAT_COLORS = ['#465fff', '#12b76a', '#f79009', '#0ba5ec', '#f04438', '#7592ff', '#6ce9a6', '#fdb022'];

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    RouterLink,
    TranslocoModule,
    PageHeaderComponent,
    ApexChartComponent,
    IconComponent,
    BalanceCardComponent,
    KpiCardComponent,
    AccountCardComponent,
    TransactionRowComponent,
    AssetRowComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('dashboard.title')"
        [subtitle]="t('dashboard.welcome', { name: firstName() })"
      />

      <div class="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div class="space-y-6">
          <app-balance-card [value]="total()" [changePercent]="changePercent()" />

          <div class="grid gap-4 sm:grid-cols-2">
            <app-kpi-card
              [title]="t('dashboard.kpis.income')"
              [value]="fmt(flow().income)"
              icon="arrow-down-left"
              accent="success"
              trend="up"
              trendValue="8.2%"
            />
            <app-kpi-card
              [title]="t('dashboard.kpis.expense')"
              [value]="fmt(flow().expense)"
              icon="arrow-up-right"
              accent="error"
              trend="down"
              trendValue="3.1%"
            />
          </div>
        </div>

        <!-- Quick actions -->
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <h3 class="text-sm font-semibold text-heading">{{ t('dashboard.quickActions') }}</h3>
          <div class="mt-4 grid grid-cols-2 gap-3">
            @for (a of quickActions; track a.key) {
              <a
                [routerLink]="a.to"
                class="flex flex-col items-center gap-2 rounded-xl border border-themed p-4 text-center transition hover:border-brand-300 hover:bg-brand-50/40 dark:hover:bg-brand-500/5"
              >
                <span class="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                  <app-icon [name]="a.icon" [size]="20" />
                </span>
                <span class="text-xs font-medium text-body">{{ t('dashboard.actions.' + a.key) }}</span>
              </a>
            }
          </div>

          <h3 class="mt-6 text-sm font-semibold text-heading">{{ t('dashboard.accounts') }}</h3>
          <div class="mt-3 space-y-2">
            @for (a of topAccounts(); track a.id) {
              <app-account-card [account]="a" [balance]="a.type === 'crypto' ? cryptoVal() : undefined" />
            }
          </div>
        </div>
      </div>

      <!-- Net worth + spending -->
      <div class="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-sm font-semibold text-heading">{{ t('dashboard.netWorth') }}</h3>
              <p class="text-xs text-muted">{{ fmt(total()) }}</p>
            </div>
            <div class="flex rounded-lg border border-themed p-0.5">
              @for (p of periods; track p) {
                <button
                  type="button"
                  (click)="period.set(p)"
                  [class]="
                    'rounded-md px-3 py-1 text-xs font-medium transition ' +
                    (period() === p ? 'bg-brand-500 text-white' : 'text-muted hover:text-body')
                  "
                >
                  {{ t('dashboard.periods.' + p) }}
                </button>
              }
            </div>
          </div>
          <div class="mt-4">
            <app-apex-chart type="area" [height]="280" [series]="areaSeries()" [options]="areaOptions()" />
          </div>
        </div>

        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <h3 class="text-sm font-semibold text-heading">{{ t('dashboard.spending') }}</h3>
          @if (spending().length === 0) {
            <p class="py-12 text-center text-sm text-muted">{{ t('common.noResults') }}</p>
          } @else {
            <app-apex-chart type="donut" [height]="280" [series]="spendingSeries()" [options]="donutOptions()" />
          }
        </div>
      </div>

      <!-- Recent transactions + crypto market -->
      <div class="mt-6 grid gap-6 lg:grid-cols-2">
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold text-heading">{{ t('dashboard.recent') }}</h3>
            <a routerLink="/app/transacoes" class="text-xs font-medium text-brand-600 hover:text-brand-700">{{ t('common.viewAll') }}</a>
          </div>
          <div class="mt-3 space-y-1">
            @for (tx of recent(); track tx.id) { <app-transaction-row [tx]="tx" [showStatus]="true" /> }
          </div>
        </div>

        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold text-heading">{{ t('dashboard.market') }}</h3>
            <a routerLink="/app/investimentos" class="text-xs font-medium text-brand-600 hover:text-brand-700">{{ t('common.viewAll') }}</a>
          </div>
          <div class="mt-3 space-y-1">
            @for (a of movers(); track a.id) { <app-asset-row [asset]="a" /> }
          </div>
        </div>
      </div>
    </ng-container>
  `,
})
export class DashboardPageComponent {
  private auth = inject(AuthService);
  private bank = inject(BankService);
  private invest = inject(InvestService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  readonly period = signal<Period>('month');
  readonly quickActions = QUICK_ACTIONS;
  readonly periods: Period[] = ['week', 'month', 'year'];

  constructor() {
    usePageTitle('dashboard.title');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly firstName = computed(() => this.auth.user()?.name?.split(' ')[0] || '');
  readonly total = computed(() => totalBalance(this.bank.accounts(), this.invest.holdings()));
  readonly flow = computed(() => monthFlow(this.bank.transactions()));
  readonly spending = computed(() => spendingByCategory(this.bank.transactions()));
  readonly cryptoVal = computed(() => portfolioValue(this.invest.holdings()));
  readonly recent = computed(() => sortByDateDesc(this.bank.transactions()).slice(0, 6));
  readonly movers = computed(() => this.invest.market().slice(0, 4));
  readonly topAccounts = computed(() => this.bank.accounts().slice(0, 3));

  private readonly series = computed(() => NET_WORTH[this.period()]);
  readonly changePercent = computed(() => {
    const s = this.series();
    return s.length > 1 ? ((s[s.length - 1].value - s[0].value) / s[0].value) * 100 : 0;
  });

  readonly areaSeries = computed(() => [
    { name: this.transloco.translate('dashboard.netWorth'), data: this.series().map((p) => p.value) },
  ]);

  readonly areaOptions = computed<ApexOptions>(() => {
    const lang = this.lang();
    const period = this.period();
    return {
      chart: { type: 'area' },
      xaxis: {
        categories: this.series().map((p) => p.date),
        type: 'datetime',
        labels: { format: period === 'year' ? 'MMM' : 'dd/MM' },
      },
      yaxis: { labels: { formatter: (v: number) => formatCompact(v, lang) } },
      fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0.05 } },
      colors: ['#465fff'],
      tooltip: { y: { formatter: (v: number) => formatCurrency(v, lang, 'BRL') } },
    };
  });

  readonly spendingSeries = computed(() => this.spending().map((s) => s.amount));

  readonly donutOptions = computed<ApexOptions>(() => {
    const lang = this.lang();
    return {
      labels: this.spending().map((s) => this.transloco.translate('tx.categories.' + s.category)),
      colors: CAT_COLORS,
      legend: { position: 'bottom' },
      stroke: { width: 0 },
      plotOptions: { pie: { donut: { size: '68%' } } },
      tooltip: { y: { formatter: (v: number) => formatCurrency(v, lang, 'BRL') } },
    };
  });

  fmt(v: number) {
    return formatCurrency(v, this.lang(), 'BRL');
  }
}
