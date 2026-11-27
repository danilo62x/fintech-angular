import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { IconComponent } from '@app/components/ui/icon-base.component';
import { EMPTY_TX_FILTERS, type TxFilters } from '@app/data/query';
import type { Account } from '@app/data/types';

const CATEGORIES = ['income', 'transfer', 'food', 'shopping', 'transport', 'housing', 'health', 'leisure', 'investment', 'crypto', 'bills'];
const METHODS = ['pix', 'ted', 'boleto', 'card', 'crypto'];
const STATUSES = ['completed', 'pending', 'failed'];

const selectClass = 'h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring';

@Component({
  selector: 'app-filter-bar',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="surface-card rounded-2xl border p-4" *transloco="let t">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div class="relative flex-1">
          <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <app-icon name="search" [size]="16" />
          </span>
          <input
            [ngModel]="filters.query"
            (ngModelChange)="change.emit({ query: $event })"
            [placeholder]="t('tx.searchPlaceholder')"
            class="focus-ring h-10 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select [class]="selectClass" [ngModel]="filters.period" (ngModelChange)="change.emit({ period: $event })">
            <option value="all">{{ t('tx.filters.allPeriods') }}</option>
            <option value="7d">{{ t('tx.filters.last7') }}</option>
            <option value="30d">{{ t('tx.filters.last30') }}</option>
            <option value="90d">{{ t('tx.filters.last90') }}</option>
          </select>

          <select [class]="selectClass" [ngModel]="filters.accountId" (ngModelChange)="change.emit({ accountId: $event })">
            <option value="">{{ t('tx.filters.allAccounts') }}</option>
            @for (a of accounts; track a.id) { <option [value]="a.id">{{ a.name }}</option> }
          </select>

          <select [class]="selectClass" [ngModel]="filters.category" (ngModelChange)="change.emit({ category: $event })">
            <option value="">{{ t('tx.filters.allCategories') }}</option>
            @for (c of CATEGORIES; track c) { <option [value]="c">{{ t('tx.categories.' + c) }}</option> }
          </select>

          <select [class]="selectClass" [ngModel]="filters.method" (ngModelChange)="change.emit({ method: $event })">
            <option value="">{{ t('tx.filters.allMethods') }}</option>
            @for (m of METHODS; track m) { <option [value]="m">{{ t('tx.methods.' + m) }}</option> }
          </select>

          <select [class]="selectClass" [ngModel]="filters.status" (ngModelChange)="change.emit({ status: $event })">
            <option value="">{{ t('tx.filters.allStatuses') }}</option>
            @for (s of STATUSES; track s) { <option [value]="s">{{ t('tx.statuses.' + s) }}</option> }
          </select>

          @if (hasFilters) {
            <button
              type="button"
              (click)="reset.emit()"
              class="flex h-10 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="x" [size]="15" /> {{ t('tx.filters.clear') }}
            </button>
          }

          @if (exportable) {
            <button
              type="button"
              (click)="exportClick.emit()"
              class="flex h-10 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="download" [size]="15" /> {{ t('tx.export') }}
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class FilterBarComponent {
  @Input({ required: true }) filters: TxFilters = EMPTY_TX_FILTERS;
  @Input() accounts: Account[] = [];
  @Input() exportable = false;
  @Output() change = new EventEmitter<Partial<TxFilters>>();
  @Output() reset = new EventEmitter<void>();
  @Output() exportClick = new EventEmitter<void>();

  protected readonly CATEGORIES = CATEGORIES;
  protected readonly METHODS = METHODS;
  protected readonly STATUSES = STATUSES;
  protected readonly selectClass = selectClass;

  get hasFilters() {
    return JSON.stringify(this.filters) !== JSON.stringify(EMPTY_TX_FILTERS);
  }
}
