import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import {
  createAngularTable,
  getCoreRowModel,
  getSortedRowModel,
  type ColumnDef,
  type SortingState,
} from '@tanstack/angular-table';
import { formatDate } from '@app/lib/format';
import { IconComponent } from '@app/components/ui/icon-base.component';
import { CategoryIconComponent } from './category-icon.component';
import { AmountTextComponent } from './amount-text.component';
import { StatusPillComponent } from './status-pill.component';
import type { Transaction } from '@app/data/types';

type Col = 'description' | 'category' | 'method' | 'date' | 'status' | 'amount';

/** Transactions table built on @tanstack/angular-table (sortable, themed). */
@Component({
  selector: 'app-transaction-table',
  standalone: true,
  imports: [
    TranslocoModule,
    IconComponent,
    CategoryIconComponent,
    AmountTextComponent,
    StatusPillComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="surface-card overflow-hidden rounded-2xl border" *transloco="let t">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            @for (hg of table.getHeaderGroups(); track hg.id) {
              <tr class="border-b border-themed">
                @for (header of hg.headers; track header.id) {
                  <th class="px-5 py-3 font-medium text-muted">
                    <button
                      type="button"
                      class="flex items-center gap-1 select-none"
                      (click)="header.column.getToggleSortingHandler()?.($event)"
                    >
                      {{ 'tx.columns.' + header.column.id | transloco }}
                      @if (header.column.getIsSorted() === 'asc') {
                        <app-icon name="arrow-up" [size]="14" />
                      } @else if (header.column.getIsSorted() === 'desc') {
                        <app-icon name="arrow-down" [size]="14" />
                      }
                    </button>
                  </th>
                }
              </tr>
            }
          </thead>
          <tbody>
            @if (table.getRowModel().rows.length === 0) {
              <tr>
                <td [attr.colspan]="6" class="px-5 py-10 text-center text-muted">
                  {{ 'common.noResults' | transloco }}
                </td>
              </tr>
            }
            @for (row of table.getRowModel().rows; track row.id) {
              @let tx = row.original;
              <tr
                (click)="rowClick.emit(tx)"
                class="cursor-pointer border-b border-themed last:border-0 hover:bg-gray-50 dark:hover:bg-white/5"
              >
                <td class="px-5 py-3 text-body">
                  <div class="flex items-center gap-3">
                    <app-category-icon [category]="tx.category" [size]="16" />
                    <div>
                      <p class="font-medium text-heading">{{ tx.description }}</p>
                      <p class="text-xs text-muted">{{ tx.counterparty }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-5 py-3 text-body">
                  <span class="text-muted">{{ 'tx.categories.' + tx.category | transloco }}</span>
                </td>
                <td class="px-5 py-3 text-body">
                  <span
                    class="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium uppercase text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                  >
                    {{ 'tx.methods.' + tx.method | transloco }}
                  </span>
                </td>
                <td class="px-5 py-3 text-body">
                  <span class="text-muted">{{ fmtDate(tx.date) }}</span>
                </td>
                <td class="px-5 py-3 text-body"><app-status-pill [status]="tx.status" /></td>
                <td class="px-5 py-3 text-body">
                  <app-amount-text [value]="tx.amount" [currency]="tx.currency" />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TransactionTableComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  @Input({ required: true }) set data(v: Transaction[]) {
    this._data.set(v);
  }
  @Output() rowClick = new EventEmitter<Transaction>();

  private _data = signal<Transaction[]>([]);
  private sorting = signal<SortingState>([]);

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  fmtDate(iso: string) {
    return formatDate(iso, this.lang());
  }

  private columns: ColumnDef<Transaction, any>[] = (
    ['description', 'category', 'method', 'date', 'status', 'amount'] as Col[]
  ).map((key) => ({
    id: key,
    accessorKey: key,
  }));

  protected table = createAngularTable(() => ({
    data: this._data(),
    columns: this.columns,
    state: { sorting: this.sorting() },
    onSortingChange: (updater) =>
      this.sorting.set(typeof updater === 'function' ? updater(this.sorting()) : updater),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  }));
}
