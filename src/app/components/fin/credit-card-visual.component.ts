import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { UiService } from '@app/core/services/ui.service';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Card } from '@app/data/types';

const BRAND_LABEL: Record<Card['brand'], string> = {
  visa: 'VISA',
  mastercard: 'Mastercard',
  elo: 'Elo',
};

/** Styled bank-card visual with gradient, brand, masked number and holder. */
@Component({
  selector: 'app-credit-card-visual',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      *transloco="let t"
      [class]="
        'relative aspect-[1.586/1] w-full overflow-hidden rounded-2xl bg-gradient-to-br ' +
        card.gradient +
        ' p-5 text-white shadow-theme-lg ' +
        (compact ? 'max-w-[280px]' : 'max-w-sm') +
        (locked ? ' opacity-80 grayscale' : '')
      "
    >
      <div class="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10"></div>
      <div class="absolute -bottom-10 -left-4 h-28 w-28 rounded-full bg-white/5"></div>

      <div class="relative flex items-start justify-between">
        <div class="flex items-center gap-2">
          <app-icon name="wallet" [size]="20" class="text-white/90" />
          <span class="text-xs font-medium uppercase tracking-wide text-white/80">
            {{ t('cards.kinds.' + card.kind) }}
          </span>
        </div>
        @if (locked) {
          <span class="inline-flex items-center gap-1 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-medium">
            <app-icon name="lock" [size]="11" /> {{ t('cards.locked') }}
          </span>
        }
      </div>

      <div class="relative mt-6 h-7 w-10 rounded-md bg-gradient-to-br from-yellow-200 to-yellow-400 opacity-90"></div>

      <p class="relative mt-4 font-mono text-lg tracking-[0.2em]">
        {{ ui.balanceHidden() ? '•••• •••• •••• ••••' : '•••• •••• •••• ' + card.last4 }}
      </p>

      <div class="relative mt-4 flex items-end justify-between">
        <div>
          <p class="text-[10px] uppercase text-white/60">{{ t('cards.holder') }}</p>
          <p class="text-sm font-semibold tracking-wide">{{ card.holder }}</p>
        </div>
        <div class="text-right">
          <p class="text-[10px] uppercase text-white/60">{{ t('cards.expiry') }}</p>
          <p class="text-sm font-semibold">{{ card.expiry }}</p>
        </div>
        <span class="text-base font-bold italic">{{ brandLabel }}</span>
      </div>
    </div>
  `,
})
export class CreditCardVisualComponent {
  protected ui = inject(UiService);

  @Input({ required: true }) set card(v: Card) {
    this._card = v;
    this.locked = v.status === 'locked';
    this.brandLabel = BRAND_LABEL[v.brand];
  }
  get card() {
    return this._card;
  }
  /** smaller variant for lists / dashboard */
  @Input() compact = false;

  private _card!: Card;
  protected locked = false;
  protected brandLabel = '';
}
