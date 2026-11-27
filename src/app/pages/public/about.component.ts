import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { IconComponent } from '@app/components/ui/icon-base.component';

const VALUES = [
  { icon: 'shield-check', key: 'trust' },
  { icon: 'zap', key: 'speed' },
  { icon: 'heart', key: 'care' },
];

const STATS = ['founded', 'clients', 'volume', 'team'];

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-title-md font-bold text-heading">{{ t('about.title') }}</h1>
        <p class="mt-4 text-muted">{{ t('about.subtitle') }}</p>
      </div>

      <div class="mt-12 surface-card rounded-2xl border p-8 text-body leading-relaxed">
        <p>{{ t('about.body1') }}</p>
        <p class="mt-4">{{ t('about.body2') }}</p>
      </div>

      <div class="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-4">
        @for (s of stats; track s) {
          <div class="surface-card rounded-2xl border p-5 text-center">
            <p class="text-2xl font-bold text-brand-500">{{ t('about.stats.' + s + '.value') }}</p>
            <p class="mt-1 text-xs text-muted">{{ t('about.stats.' + s + '.label') }}</p>
          </div>
        }
      </div>

      <div class="mt-10 grid gap-6 sm:grid-cols-3">
        @for (v of values; track v.key) {
          <div class="surface-card rounded-2xl border p-6">
            <span class="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
              <app-icon [name]="v.icon" [size]="24" />
            </span>
            <h3 class="mt-4 text-base font-semibold text-heading">{{ t('about.values.' + v.key + '.title') }}</h3>
            <p class="mt-2 text-sm text-muted">{{ t('about.values.' + v.key + '.desc') }}</p>
          </div>
        }
      </div>
    </section>
  `,
})
export class AboutPageComponent {
  readonly values = VALUES;
  readonly stats = STATS;

  constructor() {
    usePageTitle('nav.about');
  }
}
