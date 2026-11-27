import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { ApexChartComponent } from '@app/components/ui/apex-chart.component';
import { formatCurrency } from '@app/lib/format';
import type { AllocationSlice } from '@app/data/query';

const PALETTE = ['#465fff', '#12b76a', '#f79009', '#0ba5ec', '#f04438', '#7592ff', '#6ce9a6', '#fdb022'];

/** Portfolio allocation donut (Apex). */
@Component({
  selector: 'app-portfolio-donut',
  standalone: true,
  imports: [ApexChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-apex-chart type="donut" [height]="height" [series]="series()" [options]="options()" />`,
})
export class PortfolioDonutComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  @Input({ required: true }) set allocation(v: AllocationSlice[]) {
    this._allocation.set(v);
  }
  @Input({ required: true }) set total(v: number) {
    this._total.set(v);
  }
  @Input() height = 280;

  private _allocation = signal<AllocationSlice[]>([]);
  private _total = signal(0);

  constructor() {
    this.transloco.langChanges$.subscribe((l) => this.lang.set(l));
  }

  readonly series = computed(() => this._allocation().map((a) => a.value));

  readonly options = computed<ApexOptions>(() => {
    const lang = this.lang();
    const total = this._total();
    return {
      labels: this._allocation().map((a) => a.label),
      colors: PALETTE,
      legend: { position: 'bottom' },
      stroke: { width: 0 },
      dataLabels: { enabled: false },
      plotOptions: {
        pie: {
          donut: {
            size: '70%',
            labels: {
              show: true,
              total: {
                show: true,
                label: this.transloco.translate('invest.portfolio.total'),
                formatter: () => formatCurrency(total, lang, 'BRL'),
              },
            },
          },
        },
      },
      tooltip: { y: { formatter: (v: number) => formatCurrency(v, lang, 'BRL') } },
    };
  });
}
