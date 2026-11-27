import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { BankService } from '@app/core/services/bank.service';
import { InvestService } from '@app/core/services/invest.service';
import { UiService } from '@app/core/services/ui.service';
import { portfolioValue, sortByDateDesc } from '@app/data/query';
import { formatCurrency } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { ModalComponent } from '@app/components/ui/modal.component';
import { AccountCardComponent } from '@app/components/fin/account-card.component';
import { TransactionRowComponent } from '@app/components/fin/transaction-row.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Account } from '@app/data/types';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

type Op = 'deposit' | 'withdraw';

@Component({
  selector: 'app-accounts-page',
  standalone: true,
  imports: [
    FormsModule,
    TranslocoModule,
    PageHeaderComponent,
    ModalComponent,
    AccountCardComponent,
    TransactionRowComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('accounts.title')" [subtitle]="t('accounts.subtitle')" [crumbs]="crumbs()" />

      <div class="grid gap-4 sm:grid-cols-2">
        @for (acc of bank.accounts(); track acc.id) {
          <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
            <app-account-card [account]="acc" [balance]="acc.type === 'crypto' ? cryptoVal() : acc.balance" />
            <div class="mt-3 flex gap-2">
              <button
                type="button"
                (click)="openModal(acc, 'deposit')"
                class="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                <app-icon name="plus" [size]="15" /> {{ t('accounts.deposit') }}
              </button>
              <button
                type="button"
                (click)="openModal(acc, 'withdraw')"
                [disabled]="acc.type === 'crypto'"
                class="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-themed text-sm font-medium text-body transition hover:bg-gray-50 disabled:opacity-40 dark:hover:bg-gray-800"
              >
                <app-icon name="minus" [size]="15" /> {{ t('accounts.withdraw') }}
              </button>
            </div>
          </div>
        }
      </div>

      <app-modal
        [open]="selected() !== null"
        (closed)="selected.set(null)"
        [title]="op() === 'deposit' ? t('accounts.depositTitle') : t('accounts.withdrawTitle')"
        [subtitle]="selected()?.name"
        [hasFooter]="true"
      >
        <div class="space-y-4">
          <div>
            <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('accounts.amount') }}</label>
            <div class="relative">
              <span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted">R$</span>
              <input
                type="number"
                [min]="0"
                step="0.01"
                [(ngModel)]="amount"
                placeholder="0,00"
                class="focus-ring h-12 w-full rounded-lg border border-themed bg-transparent pl-10 pr-3 text-lg font-semibold tabular-nums text-heading"
              />
            </div>
            @if (selected(); as s) {
              <p class="mt-1.5 text-xs text-muted">
                {{ t('accounts.currentBalance') }}: {{ fmt(s.balance, s.currency === 'USD' ? 'USD' : 'BRL') }}
              </p>
            }
          </div>

          @if (accountTx().length > 0) {
            <div>
              <p class="mb-2 text-xs font-medium uppercase text-muted">{{ t('accounts.statement') }}</p>
              <div class="max-h-52 space-y-1 overflow-y-auto">
                @for (tx of accountTx(); track tx.id) { <app-transaction-row [tx]="tx" /> }
              </div>
            </div>
          }
        </div>

        <ng-container modalFooter>
          <button type="button" (click)="selected.set(null)" class="rounded-lg border border-themed px-4 py-2 text-sm text-body">
            {{ t('common.cancel') }}
          </button>
          <button type="button" (click)="submit()" class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
            {{ t('common.confirm') }}
          </button>
        </ng-container>
      </app-modal>
    </ng-container>
  `,
})
export class AccountsPageComponent {
  protected bank = inject(BankService);
  private invest = inject(InvestService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  readonly selected = signal<Account | null>(null);
  readonly op = signal<Op>('deposit');
  protected amount: number | null = null;

  readonly cryptoVal = computed(() => portfolioValue(this.invest.holdings()));
  readonly accountTx = computed(() => {
    const sel = this.selected();
    if (!sel) return [];
    return sortByDateDesc(this.bank.transactions().filter((tx) => tx.accountId === sel.id)).slice(0, 8);
  });

  constructor() {
    usePageTitle('accounts.title');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  crumbs(): Crumb[] {
    return [
      { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: this.transloco.translate('accounts.title') },
    ];
  }

  fmt(v: number, cur: 'BRL' | 'USD') {
    return formatCurrency(v, this.lang(), cur);
  }

  openModal(acc: Account, operation: Op) {
    this.selected.set(acc);
    this.op.set(operation);
    this.amount = null;
  }

  submit() {
    const sel = this.selected();
    if (!sel) return;
    const value = Number(this.amount);
    if (value <= 0) {
      this.ui.notifyError(this.transloco.translate('accounts.invalidAmount'));
      return;
    }
    if (this.op() === 'deposit') {
      this.bank.deposit(sel.id, value, this.transloco.translate('accounts.depositDesc'));
      this.ui.notifySuccess(this.transloco.translate('accounts.deposited'));
    } else {
      const ok = this.bank.withdraw(sel.id, value, this.transloco.translate('accounts.withdrawDesc'));
      if (!ok) {
        this.ui.notifyError(this.transloco.translate('accounts.insufficient'));
        return;
      }
      this.ui.notifySuccess(this.transloco.translate('accounts.withdrawn'));
    }
    this.selected.set(null);
  }
}
