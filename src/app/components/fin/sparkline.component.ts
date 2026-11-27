import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';
import { NgApexchartsModule } from 'ng-apexcharts';
import type { ApexOptions } from 'apexcharts';

/** Tiny axis-less area sparkline for asset rows. */
@Component({
  selector: 'app-sparkline',
  standalone: true,
  imports: [NgApexchartsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <apx-chart
      [series]="series()"
      [chart]="$any(opts().chart)"
      [stroke]="$any(opts().stroke)"
      [fill]="$any(opts().fill)"
      [colors]="$any(opts().colors)"
      [tooltip]="$any(opts().tooltip)"
    />
  `,
})
export class SparklineComponent {
  @Input({ required: true }) set data(v: number[]) {
    this._data.set(v);
  }
  /** sign drives the line color (green up / red down) */
  @Input({ required: true }) set change(v: number) {
    this._change.set(v);
  }
  @Input() width = 96;
  @Input() height = 36;

  private _data = signal<number[]>([]);
  private _change = signal(0);

  readonly series = computed(() => [{ data: this._data() }]);

  readonly opts = computed<ApexOptions>(() => {
    const color = this._change() >= 0 ? '#12b76a' : '#f04438';
    return {
      chart: {
        type: 'area',
        width: this.width,
        height: this.height,
        sparkline: { enabled: true },
        animations: { enabled: false },
      },
      stroke: { curve: 'smooth', width: 2 },
      fill: {
        type: 'gradient',
        gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0, stops: [0, 100] },
      },
      colors: [color],
      tooltip: { enabled: false },
    };
  });
}
