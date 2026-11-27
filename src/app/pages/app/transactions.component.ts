import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { BankService } from '@app/core/services/bank.service';
import { UiService } from '@app/core/services/ui.service';
import { EMPTY_TX_FILTERS, filterTransactions, sortByDateDesc, paginate, type TxFilters } from '@app/data/query';
import { formatCurrency, formatDateTime, formatSigned } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { FilterBarComponent } from '@app/components/fin/filter-bar.component';
import { TransactionTableComponent } from '@app/components/fin/transaction-table.component';
import { PaginationComponent } from '@app/components/ui/pagination.component';
import { DrawerComponent } from '@app/components/ui/drawer.component';
import { CategoryIconComponent } from '@app/components/fin/category-icon.component';
import { StatusPillComponent } from '@app/components/fin/status-pill.component';
import { EmptyStateComponent } from '@app/components/ui/empty-state.component';
import type { Transaction } from '@app/data/types';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-transactions-page',
  standalone: true,
  imports: [
    TranslocoModule,
    PageHeaderComponent,
    FilterBarComponent,
    TransactionTableComponent,
    PaginationComponent,
    DrawerComponent,
    CategoryIconComponent,
    StatusPillComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('tx.title')" [subtitle]="t('tx.subtitle')" [crumbs]="crumbs()" />

      <div class="space-y-4">
        <app-filter-bar
          [filters]="filters()"
          [accounts]="bank.accounts()"
          [exportable]="true"
          (change)="onChange($event)"
          (reset)="onReset()"
          (exportClick)="ui.notifySuccess(t('tx.exported'))"
        />

        @if (filtered().length === 0) {
          <div class="surface-card rounded-2xl border">
            <app-empty-state icon="repeat" [title]="t('tx.emptyTitle')" [description]="t('tx.emptyDesc')" />
          </div>
        } @else {
          <app-transaction-table [data]="pageRows()" (rowClick)="detail.set($event)" />
          <app-pagination
            [page]="safePage()"
            [pageCount]="pageCount()"
            [total]="filtered().length"
            [pageSize]="PAGE_SIZE"
            (onChange)="page.set($event)"
          />
        }
      </div>

      <app-drawer [open]="detail() !== null" (closed)="detail.set(null)" [title]="t('tx.detail.title')">
        @if (detail(); as d) {
          <div class="space-y-6">
            <div class="flex flex-col items-center text-center">
              <app-category-icon [category]="d.category" [size]="24" />
              <p class="mt-3 text-lg font-semibold text-heading">{{ d.description }}</p>
              <p
                [class]="
                  'mt-1 text-2xl font-bold tabular-nums ' +
                  (d.amount > 0 ? 'text-success-600 dark:text-success-500' : 'text-error-600 dark:text-error-500')
                "
              >
                {{ signed(d.amount, d.currency) }}
              </p>
              <div class="mt-2"><app-status-pill [status]="d.status" /></div>
            </div>

            <dl class="space-y-3 rounded-xl border border-themed p-4 text-sm">
              <div class="flex items-center justify-between gap-4">
                <dt class="text-muted">{{ t('tx.detail.counterparty') }}</dt>
                <dd class="text-right font-medium text-body">{{ d.counterparty }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-muted">{{ t('tx.columns.category') }}</dt>
                <dd class="text-right font-medium text-body">{{ t('tx.categories.' + d.category) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-muted">{{ t('tx.columns.method') }}</dt>
                <dd class="text-right font-medium text-body">{{ t('tx.methods.' + d.method) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-muted">{{ t('tx.detail.account') }}</dt>
                <dd class="text-right font-medium text-body">{{ accountName(d.accountId) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-muted">{{ t('tx.columns.date') }}</dt>
                <dd class="text-right font-medium text-body">{{ dateTime(d.date) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-muted">{{ t('tx.detail.id') }}</dt>
                <dd class="text-right font-medium text-body">{{ d.id }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-muted">{{ t('tx.detail.amount') }}</dt>
                <dd class="text-right font-medium text-body">{{ fmt(abs(d.amount)) }}</dd>
              </div>
            </dl>
          </div>
        }
      </app-drawer>
    </ng-container>
  `,
})
export class TransactionsPageComponent {
  protected bank = inject(BankService);
  protected ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  protected readonly PAGE_SIZE = PAGE_SIZE;
  protected abs = Math.abs;

  readonly filters = signal<TxFilters>({ ...EMPTY_TX_FILTERS });
  readonly page = signal(1);
  readonly detail = signal<Transaction | null>(null);

  readonly filtered = computed(() => sortByDateDesc(filterTransactions(this.bank.transactions(), this.filters())));
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  readonly safePage = computed(() => Math.min(this.page(), this.pageCount()));
  readonly pageRows = computed(() => paginate(this.filtered(), this.safePage(), PAGE_SIZE));

  constructor() {
    usePageTitle('tx.title');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  crumbs(): Crumb[] {
    return [
      { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: this.transloco.translate('tx.title') },
    ];
  }

  onChange(patch: Partial<TxFilters>) {
    this.filters.update((f) => ({ ...f, ...patch }));
    this.page.set(1);
  }

  onReset() {
    this.filters.set({ ...EMPTY_TX_FILTERS });
    this.page.set(1);
  }

  accountName(id: string) {
    return this.bank.accounts().find((a) => a.id === id)?.name ?? '—';
  }
  fmt(v: number) {
    return formatCurrency(v, this.lang(), 'BRL');
  }
  signed(v: number, cur: any) {
    return formatSigned(v, cur, this.lang());
  }
  dateTime(iso: string) {
    return formatDateTime(iso, this.lang());
  }
}
