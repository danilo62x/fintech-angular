import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { BankService } from '@app/core/services/bank.service';
import { UiService } from '@app/core/services/ui.service';
import { formatCurrency, formatDateTime } from '@app/lib/format';
import { IconComponent } from '@app/components/ui/icon-base.component';
import { StepIndicatorComponent } from './step-indicator.component';
import type { TransferType } from '@app/data/types';

const TYPES: { id: TransferType; icon: string }[] = [
  { id: 'pix', icon: 'pix' },
  { id: 'ted', icon: 'bank' },
  { id: 'boleto', icon: 'file-invoice' },
  { id: 'crypto', icon: 'bitcoin' },
];

@Component({
  selector: 'app-transfer-wizard',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent, StepIndicatorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      @if (receipt(); as r) {
        <!-- receipt view -->
        <div class="surface-card mx-auto max-w-lg rounded-2xl border p-8 text-center shadow-theme-sm">
          <span
            class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-50 text-success-600 dark:bg-success-500/15"
          >
            <app-icon name="check-circle" [size]="32" />
          </span>
          <h3 class="mt-5 text-xl font-bold text-heading">{{ t('transfer.receipt.title') }}</h3>
          <p class="mt-1 text-sm text-muted">{{ t('transfer.receipt.subtitle') }}</p>

          <dl class="mt-6 space-y-3 rounded-xl border border-dashed border-themed p-5 text-left text-sm">
            <div class="flex items-center justify-between gap-4">
              <dt class="text-muted">{{ t('transfer.receipt.amount') }}</dt>
              <dd class="text-right text-base font-bold text-heading">{{ fmt(abs(r.amount)) }}</dd>
            </div>
            <div class="flex items-center justify-between gap-4">
              <dt class="text-muted">{{ t('transfer.receipt.to') }}</dt>
              <dd class="text-right font-medium text-body">{{ r.counterparty }}</dd>
            </div>
            <div class="flex items-center justify-between gap-4">
              <dt class="text-muted">{{ t('transfer.receipt.method') }}</dt>
              <dd class="text-right font-medium text-body">{{ t('tx.methods.' + r.method) }}</dd>
            </div>
            <div class="flex items-center justify-between gap-4">
              <dt class="text-muted">{{ t('transfer.receipt.date') }}</dt>
              <dd class="text-right font-medium text-body">{{ fmtDateTime(r.date) }}</dd>
            </div>
            <div class="flex items-center justify-between gap-4">
              <dt class="text-muted">{{ t('transfer.receipt.id') }}</dt>
              <dd class="text-right font-medium text-body">{{ r.id }}</dd>
            </div>
          </dl>

          <button
            type="button"
            (click)="bank.resetDraft()"
            class="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <app-icon name="plus" [size]="16" /> {{ t('transfer.receipt.new') }}
          </button>
        </div>
      } @else {
        @let d = bank.draft();
        <div class="surface-card mx-auto max-w-2xl rounded-2xl border p-6 shadow-theme-sm md:p-8">
          <app-step-indicator [steps]="steps()" [current]="d.step" />

          <div class="mt-8 min-h-[260px]">
            <!-- Step 0 — type -->
            @if (d.step === 0) {
              <div>
                <h3 class="mb-4 text-base font-semibold text-heading">{{ t('transfer.steps.type') }}</h3>
                <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  @for (tp of TYPES; track tp.id) {
                    @let active = d.type === tp.id;
                    <button
                      type="button"
                      (click)="
                        bank.setDraft({
                          type: tp.id,
                          beneficiaryId: null,
                          manualKey: '',
                          asset: tp.id === 'crypto' ? 'BTC' : null
                        })
                      "
                      [class]="
                        'flex flex-col items-center gap-2 rounded-xl border p-4 transition ' +
                        (active ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'border-themed hover:border-brand-300')
                      "
                    >
                      <span
                        [class]="
                          'flex h-11 w-11 items-center justify-center rounded-full ' +
                          (active ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300')
                        "
                      >
                        <app-icon [name]="tp.icon" [size]="20" />
                      </span>
                      <span [class]="'text-sm font-medium ' + (active ? 'text-brand-600 dark:text-brand-400' : 'text-body')">
                        {{ t('transfer.types.' + tp.id) }}
                      </span>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- Step 1 — destination -->
            @if (d.step === 1) {
              <div>
                <h3 class="mb-4 text-base font-semibold text-heading">{{ t('transfer.steps.destination') }}</h3>
                <div class="space-y-2">
                  @for (b of beneficiariesForType(); track b.id) {
                    @let active = d.beneficiaryId === b.id;
                    <button
                      type="button"
                      (click)="bank.setDraft({ beneficiaryId: b.id, manualKey: '' })"
                      [class]="
                        'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ' +
                        (active ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'border-themed hover:border-brand-300')
                      "
                    >
                      <span
                        class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/15"
                      >
                        <app-icon
                          [name]="b.kind === 'crypto' ? 'bitcoin' : b.kind === 'pix' ? 'pix' : 'bank'"
                          [size]="18"
                        />
                      </span>
                      <div class="min-w-0 flex-1">
                        <p class="truncate text-sm font-medium text-heading">{{ b.name }}</p>
                        <p class="truncate text-xs text-muted">{{ b.bank }} · {{ b.key }}</p>
                      </div>
                      @if (active) { <app-icon name="check" [size]="18" class="text-brand-500" /> }
                    </button>
                  }
                </div>
                <div class="mt-4">
                  <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('transfer.destination.manual') }}</label>
                  <input
                    [ngModel]="d.manualKey"
                    (ngModelChange)="bank.setDraft({ manualKey: $event, beneficiaryId: null })"
                    [placeholder]="
                      d.type === 'crypto'
                        ? t('transfer.destination.walletPlaceholder')
                        : t('transfer.destination.keyPlaceholder')
                    "
                    class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
                  />
                </div>
              </div>
            }

            <!-- Step 2 — amount + description -->
            @if (d.step === 2) {
              <div>
                <h3 class="mb-4 text-base font-semibold text-heading">{{ t('transfer.steps.amount') }}</h3>
                <div class="space-y-4">
                  <div>
                    <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('transfer.amount.from') }}</label>
                    <select
                      [ngModel]="d.fromAccountId"
                      (ngModelChange)="bank.setDraft({ fromAccountId: $event })"
                      class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
                    >
                      @for (a of fiatAccounts(); track a.id) {
                        <option [value]="a.id">
                          {{ a.name }} — {{ fmtAcc(a.balance, a.currency === 'USD' ? 'USD' : 'BRL') }}
                        </option>
                      }
                    </select>
                  </div>
                  <div>
                    <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('transfer.amount.value') }}</label>
                    <div class="relative">
                      <span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted">R$</span>
                      <input
                        type="number"
                        [min]="0"
                        step="0.01"
                        [ngModel]="d.amount || null"
                        (ngModelChange)="bank.setDraft({ amount: +$event || 0 })"
                        placeholder="0,00"
                        class="focus-ring h-12 w-full rounded-lg border border-themed bg-transparent pl-10 pr-3 text-lg font-semibold tabular-nums text-heading"
                      />
                    </div>
                    @if (fromAccount() && d.amount > fromAccount()!.balance) {
                      <p class="mt-1 text-xs text-error-500">{{ t('transfer.amount.insufficient') }}</p>
                    }
                  </div>
                  <div>
                    <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('transfer.amount.description') }}</label>
                    <input
                      [ngModel]="d.description"
                      (ngModelChange)="bank.setDraft({ description: $event })"
                      [placeholder]="t('transfer.amount.descriptionPlaceholder')"
                      class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
                    />
                  </div>
                </div>
              </div>
            }

            <!-- Step 3 — review + confirm -->
            @if (d.step === 3) {
              <div>
                <h3 class="mb-4 text-base font-semibold text-heading">{{ t('transfer.steps.review') }}</h3>
                <dl class="space-y-3 rounded-xl border border-themed p-5 text-sm">
                  <div class="flex items-center justify-between gap-4">
                    <dt class="text-muted">{{ t('transfer.review.type') }}</dt>
                    <dd class="text-right font-medium text-body">{{ d.type ? t('transfer.types.' + d.type) : '—' }}</dd>
                  </div>
                  <div class="flex items-center justify-between gap-4">
                    <dt class="text-muted">{{ t('transfer.review.to') }}</dt>
                    <dd class="text-right font-medium text-body">{{ beneficiary()?.name || d.manualKey || '—' }}</dd>
                  </div>
                  <div class="flex items-center justify-between gap-4">
                    <dt class="text-muted">{{ t('transfer.review.from') }}</dt>
                    <dd class="text-right font-medium text-body">{{ fromAccount()?.name || '—' }}</dd>
                  </div>
                  <div class="flex items-center justify-between gap-4">
                    <dt class="text-muted">{{ t('transfer.review.amount') }}</dt>
                    <dd class="text-right text-base font-bold text-heading">{{ fmt(d.amount) }}</dd>
                  </div>
                  @if (d.description) {
                    <div class="flex items-center justify-between gap-4">
                      <dt class="text-muted">{{ t('transfer.review.description') }}</dt>
                      <dd class="text-right font-medium text-body">{{ d.description }}</dd>
                    </div>
                  }
                </dl>
                <div class="mt-4">
                  <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('transfer.review.password') }}</label>
                  <input
                    type="password"
                    [(ngModel)]="password"
                    placeholder="••••••"
                    class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
                  />
                  <p class="mt-1 text-xs text-muted">{{ t('transfer.review.passwordHint') }}</p>
                </div>
              </div>
            }
          </div>

          <!-- nav -->
          <div class="mt-6 flex items-center justify-between border-t border-themed pt-5">
            <button
              type="button"
              (click)="back()"
              [disabled]="d.step === 0"
              class="flex h-11 items-center gap-1.5 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 disabled:opacity-40 dark:hover:bg-gray-800"
            >
              <app-icon name="chevron-left" [size]="16" /> {{ t('common.back') }}
            </button>

            @if (d.step < 3) {
              <button
                type="button"
                (click)="next()"
                [disabled]="!canNext()"
                class="flex h-11 items-center gap-1.5 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-40"
              >
                {{ t('common.next') }} <app-icon name="chevron-right" [size]="16" />
              </button>
            } @else {
              <button
                type="button"
                (click)="handleConfirm()"
                class="flex h-11 items-center gap-1.5 rounded-lg bg-success-500 px-5 text-sm font-medium text-white transition hover:bg-success-600"
              >
                <app-icon name="check" [size]="16" /> {{ t('transfer.review.confirm') }}
              </button>
            }
          </div>
        </div>
      }
    </ng-container>
  `,
})
export class TransferWizardComponent {
  protected bank = inject(BankService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  protected readonly TYPES = TYPES;
  protected password = '';
  protected abs = Math.abs;

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly steps = computed(() => [
    this.transloco.translate('transfer.steps.type'),
    this.transloco.translate('transfer.steps.destination'),
    this.transloco.translate('transfer.steps.amount'),
    this.transloco.translate('transfer.steps.review'),
  ]);

  readonly fromAccount = computed(() =>
    this.bank.accounts().find((a) => a.id === this.bank.draft().fromAccountId)
  );
  readonly beneficiary = computed(() =>
    this.bank.beneficiaries().find((b) => b.id === this.bank.draft().beneficiaryId)
  );
  readonly receipt = computed(() =>
    this.bank.transactions().find((tx) => tx.id === this.bank.lastReceiptId())
  );
  readonly fiatAccounts = computed(() => this.bank.accounts().filter((a) => a.type !== 'crypto'));
  readonly beneficiariesForType = computed(() => {
    const type = this.bank.draft().type;
    return this.bank
      .beneficiaries()
      .filter((b) => (type === 'crypto' ? b.kind === 'crypto' : b.kind !== 'crypto'));
  });

  fmt(v: number) {
    return formatCurrency(v, this.lang(), 'BRL');
  }
  fmtAcc(v: number, cur: 'BRL' | 'USD') {
    return formatCurrency(v, this.lang(), cur);
  }
  fmtDateTime(iso: string) {
    return formatDateTime(iso, this.lang());
  }

  canNext(): boolean {
    const d = this.bank.draft();
    if (d.step === 0) return d.type !== null;
    if (d.step === 1) return Boolean(d.beneficiaryId || d.manualKey.trim());
    if (d.step === 2) {
      const acc = this.fromAccount();
      return d.amount > 0 && !!acc && d.amount <= acc.balance;
    }
    return true;
  }

  next() {
    this.bank.setDraft({ step: Math.min(this.bank.draft().step + 1, 3) });
  }
  back() {
    this.bank.setDraft({ step: Math.max(this.bank.draft().step - 1, 0) });
  }

  handleConfirm() {
    if (!this.password) {
      this.ui.notifyError(this.transloco.translate('transfer.review.passwordRequired'));
      return;
    }
    const tx = this.bank.confirmTransfer();
    if (tx) {
      this.password = '';
      this.ui.notifySuccess(this.transloco.translate('transfer.review.success'));
    } else {
      this.ui.notifyError(this.transloco.translate('transfer.review.failed'));
    }
  }
}
