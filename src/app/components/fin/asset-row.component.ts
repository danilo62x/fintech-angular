import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { formatCurrency, formatPercent, deltaColor } from '@app/lib/format';
import { SparklineComponent } from './sparkline.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { MarketAsset } from '@app/data/types';

/** Compact market asset row with price, sparkline and 24h change. */
@Component({
  selector: 'app-asset-row',
  standalone: true,
  imports: [TranslocoModule, SparklineComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      *transloco="let t"
      type="button"
      (click)="clicked.emit()"
      class="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-gray-50 dark:hover:bg-white/5"
    >
      <span
        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warning-50 text-warning-600 dark:bg-warning-500/15"
      >
        <app-icon name="coins" [size]="16" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="text-sm font-semibold text-heading">{{ asset.symbol }}</p>
        <p class="truncate text-xs text-muted">{{ asset.name }}</p>
      </div>
      <app-sparkline [data]="asset.sparkline" [change]="asset.change24h" />
      <div class="w-24 text-right">
        <p class="text-sm font-semibold tabular-nums text-heading">{{ price() }}</p>
        <p [class]="'text-xs font-medium tabular-nums ' + delta()">{{ percent() }}</p>
      </div>
      @if (interactive) {
        <app-icon name="chevron-right" [size]="16" class="text-gray-400" [attr.aria-label]="t('common.viewAll')" />
      }
    </button>
  `,
})
export class AssetRowComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  @Input({ required: true }) set asset(v: MarketAsset) {
    this._asset.set(v);
  }
  get asset() {
    return this._asset();
  }
  /** when true shows the chevron affordance */
  @Input() interactive = false;
  @Output() clicked = new EventEmitter<void>();

  private _asset = signal<MarketAsset>({} as MarketAsset);

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly price = computed(() => formatCurrency(this._asset().price, this.lang(), 'BRL'));
  readonly percent = computed(() => formatPercent(this._asset().change24h, this.lang()));
  readonly delta = computed(() => deltaColor(this._asset().change24h));
}
