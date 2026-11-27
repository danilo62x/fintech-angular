import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { TransferWizardComponent } from '@app/components/fin/transfer-wizard.component';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

@Component({
  selector: 'app-transfer-page',
  standalone: true,
  imports: [TranslocoModule, PageHeaderComponent, TransferWizardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('transfer.title')" [subtitle]="t('transfer.subtitle')" [crumbs]="crumbs()" />
      <app-transfer-wizard />
    </ng-container>
  `,
})
export class TransferPageComponent {
  private transloco = inject(TranslocoService);

  constructor() {
    usePageTitle('transfer.title');
  }

  crumbs(): Crumb[] {
    return [
      { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: this.transloco.translate('transfer.title') },
    ];
  }
}
