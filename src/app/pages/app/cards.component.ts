import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { BankService } from '@app/core/services/bank.service';
import { UiService } from '@app/core/services/ui.service';
import { sortByDateDesc } from '@app/data/query';
import { formatCurrency } from '@app/lib/format';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { CreditCardVisualComponent } from '@app/components/fin/credit-card-visual.component';
import { TransactionRowComponent } from '@app/components/fin/transaction-row.component';
import { ModalComponent } from '@app/components/ui/modal.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

@Component({
  selector: 'app-cards-page',
  standalone: true,
  imports: [
    FormsModule,
    TranslocoModule,
    PageHeaderComponent,
    CreditCardVisualComponent,
    TransactionRowComponent,
    ModalComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('cards.title')" [subtitle]="t('cards.subtitle')" [crumbs]="crumbs()">
        <button
          type="button"
          (click)="openCreate()"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="plus" [size]="16" /> {{ t('cards.createVirtual') }}
        </button>
      </app-page-header>

      @if (active(); as a) {
        <div class="grid gap-6 lg:grid-cols-[340px_1fr]">
          <!-- Card list -->
          <div class="space-y-3">
            @for (card of bank.cards(); track card.id) {
              <button
                type="button"
                (click)="activeId.set(card.id)"
                [class]="'block w-full rounded-2xl transition ' + (card.id === activeId() ? 'ring-2 ring-brand-500' : 'opacity-90 hover:opacity-100')"
              >
                <app-credit-card-visual [card]="card" [compact]="true" />
              </button>
            }
          </div>

          <!-- Active card detail -->
          <div class="space-y-6">
            <div class="grid gap-4 sm:grid-cols-3">
              <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
                <p class="text-sm text-muted">{{ t('cards.invoice') }}</p>
                <p class="mt-1 text-xl font-bold tabular-nums text-heading">{{ fmt(a.invoice) }}</p>
              </div>
              <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
                <p class="text-sm text-muted">{{ t('cards.limit') }}</p>
                <p class="mt-1 text-xl font-bold tabular-nums text-heading">{{ fmt(a.limit) }}</p>
              </div>
              <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
                <p class="text-sm text-muted">{{ t('cards.available') }}</p>
                <p class="mt-1 text-xl font-bold tabular-nums text-heading">{{ fmt(a.limit - a.invoice) }}</p>
              </div>
            </div>

            <div class="surface-card flex items-center justify-between rounded-2xl border p-5 shadow-theme-sm">
              <div>
                <p class="text-sm font-medium text-heading">{{ t('cards.status') }}</p>
                <p class="text-xs text-muted">{{ a.status === 'active' ? t('cards.statusActive') : t('cards.statusLocked') }}</p>
              </div>
              <button
                type="button"
                (click)="toggleLock(a.id, a.status)"
                [class]="
                  'inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition ' +
                  (a.status === 'active'
                    ? 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800'
                    : 'bg-success-500 text-white hover:bg-success-600')
                "
              >
                <app-icon [name]="a.status === 'active' ? 'lock' : 'check'" [size]="16" />
                {{ a.status === 'active' ? t('cards.lock') : t('cards.unlock') }}
              </button>
            </div>

            <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
              <h3 class="text-sm font-semibold text-heading">{{ t('cards.transactions') }}</h3>
              <div class="mt-3 space-y-1">
                @if (cardTx().length === 0) {
                  <p class="py-8 text-center text-sm text-muted">{{ t('common.noResults') }}</p>
                } @else {
                  @for (tx of cardTx(); track tx.id) { <app-transaction-row [tx]="tx" /> }
                }
              </div>
            </div>
          </div>
        </div>
      }

      <app-modal
        [open]="createOpen()"
        (closed)="createOpen.set(false)"
        [title]="t('cards.createVirtual')"
        [subtitle]="t('cards.createSubtitle')"
        [hasFooter]="true"
      >
        <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('cards.linkedAccount') }}</label>
        <select [(ngModel)]="accountId" class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body">
          @for (acc of fiatAccounts(); track acc.id) { <option [value]="acc.id">{{ acc.name }}</option> }
        </select>

        <ng-container modalFooter>
          <button type="button" (click)="createOpen.set(false)" class="rounded-lg border border-themed px-4 py-2 text-sm text-body">
            {{ t('common.cancel') }}
          </button>
          <button type="button" (click)="handleCreate()" class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
            {{ t('common.confirm') }}
          </button>
        </ng-container>
      </app-modal>
    </ng-container>
  `,
})
export class CardsPageComponent {
  protected bank = inject(BankService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  readonly activeId = signal(this.bank.cards()[0]?.id ?? '');
  readonly createOpen = signal(false);
  protected accountId = this.bank.accounts()[0]?.id ?? '';

  readonly active = computed(() => this.bank.cards().find((c) => c.id === this.activeId()) ?? this.bank.cards()[0]);
  readonly fiatAccounts = computed(() => this.bank.accounts().filter((a) => a.type !== 'crypto'));
  readonly cardTx = computed(() => {
    const a = this.active();
    if (!a) return [];
    return sortByDateDesc(
      this.bank.transactions().filter((tx) => tx.method === 'card' && tx.accountId === a.accountId)
    ).slice(0, 8);
  });

  constructor() {
    usePageTitle('cards.title');
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  crumbs(): Crumb[] {
    return [
      { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: this.transloco.translate('cards.title') },
    ];
  }

  fmt(v: number) {
    return formatCurrency(v, this.lang(), 'BRL');
  }

  openCreate() {
    this.accountId = this.fiatAccounts()[0]?.id ?? '';
    this.createOpen.set(true);
  }

  toggleLock(id: string, status: string) {
    this.bank.toggleCardLock(id);
    this.ui.notifySuccess(
      status === 'active'
        ? this.transloco.translate('cards.lockedToast')
        : this.transloco.translate('cards.unlockedToast')
    );
  }

  handleCreate() {
    this.bank.createVirtualCard(this.accountId);
    this.createOpen.set(false);
    this.ui.notifySuccess(this.transloco.translate('cards.created'));
  }
}
