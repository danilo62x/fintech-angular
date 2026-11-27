import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { IconComponent } from '@app/components/ui/icon-base.component';

const FEATURES = [
  { icon: 'bank', key: 'account' },
  { icon: 'credit-card', key: 'card' },
  { icon: 'pix', key: 'pix' },
  { icon: 'bitcoin', key: 'crypto' },
  { icon: 'trending-up', key: 'invest' },
  { icon: 'shield-check', key: 'security' },
  { icon: 'smartphone', key: 'mobile' },
  { icon: 'globe', key: 'global' },
  { icon: 'qr', key: 'pay' },
];

@Component({
  selector: 'app-features-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-title-md font-bold text-heading">{{ t('features.title') }}</h1>
        <p class="mt-4 text-muted">{{ t('features.subtitle') }}</p>
      </div>

      <div class="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        @for (f of features; track f.key) {
          <div class="surface-card rounded-2xl border p-6 shadow-theme-sm transition hover:shadow-theme-md">
            <span class="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
              <app-icon [name]="f.icon" [size]="24" />
            </span>
            <h3 class="mt-5 text-lg font-semibold text-heading">{{ t('landing.features.items.' + f.key + '.title') }}</h3>
            <p class="mt-2 text-sm text-muted">{{ t('landing.features.items.' + f.key + '.desc') }}</p>
          </div>
        }
      </div>

      <div class="mt-14 flex justify-center">
        <a routerLink="/registro" class="inline-flex h-12 items-center gap-2 rounded-lg bg-brand-500 px-7 text-sm font-semibold text-white transition hover:bg-brand-600">
          <app-icon name="wallet" [size]="18" /> {{ t('landing.hero.ctaPrimary') }}
        </a>
      </div>
    </section>
  `,
})
export class FeaturesPageComponent {
  readonly features = FEATURES;

  constructor() {
    usePageTitle('nav.features');
  }
}
