import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { BadgeComponent } from '@app/components/ui/badge.component';
import type { TxStatus } from '@app/data/types';

const MAP: Record<TxStatus, { color: 'success' | 'warning' | 'error'; icon: string }> = {
  completed: { color: 'success', icon: 'check' },
  pending: { color: 'warning', icon: 'clock' },
  failed: { color: 'error', icon: 'x' },
};

@Component({
  selector: 'app-status-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-badge [color]="cfg.color" [icon]="cfg.icon">{{ 'tx.statuses.' + status | transloco }}</app-badge>
  `,
})
export class StatusPillComponent {
  @Input({ required: true }) set status(v: TxStatus) {
    this._status = v;
    this.cfg = MAP[v];
  }
  get status() {
    return this._status;
  }
  private _status: TxStatus = 'completed';
  protected cfg = MAP.completed;
}
