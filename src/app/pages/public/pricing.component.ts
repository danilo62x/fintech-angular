import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { IconComponent } from '@app/components/ui/icon-base.component';

const PLANS = [
  { key: 'free', features: ['f1', 'f2', 'f3'], popular: false },
  { key: 'plus', features: ['f1', 'f2', 'f3', 'f4', 'f5'], popular: true },
  { key: 'black', features: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7'], popular: false },
];

const FAQS = ['q1', 'q2', 'q3', 'q4'];

@Component({
  selector: 'app-pricing-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8" *transloco="let t">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-title-md font-bold text-heading">{{ t('pricing.title') }}</h1>
        <p class="mt-4 text-muted">{{ t('pricing.subtitle') }}</p>
      </div>

      <div class="mt-14 grid gap-6 lg:grid-cols-3">
        @for (p of plans; track p.key) {
          <div [class]="'relative rounded-2xl border p-7 ' + (p.popular ? 'border-brand-500 shadow-theme-lg' : 'border-themed surface-card')">
            @if (p.popular) {
              <span class="absolute -top-3 left-7 rounded-full bg-brand-500 px-3 py-0.5 text-xs font-medium text-white">
                {{ t('pricing.popular') }}
              </span>
            }
            <h3 class="text-lg font-bold text-heading">{{ t('pricing.plans.' + p.key + '.name') }}</h3>
            <p class="mt-1 text-sm text-muted">{{ t('pricing.plans.' + p.key + '.tagline') }}</p>
            <p class="mt-5 text-4xl font-bold text-heading">{{ t('pricing.plans.' + p.key + '.price') }}</p>
            <p class="mt-1 text-sm text-muted">{{ t('pricing.plans.' + p.key + '.period') }}</p>
            <ul class="mt-6 space-y-3 text-sm">
              @for (f of p.features; track f) {
                <li class="flex items-center gap-2 text-body">
                  <app-icon name="check-circle" [size]="16" class="text-success-500" />
                  {{ t('pricing.plans.' + p.key + '.' + f) }}
                </li>
              }
            </ul>
            <a
              routerLink="/registro"
              [class]="
                'mt-7 flex h-11 items-center justify-center rounded-lg text-sm font-medium transition ' +
                (p.popular ? 'bg-brand-500 text-white hover:bg-brand-600' : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
              "
            >
              {{ t('pricing.choose') }}
            </a>
          </div>
        }
      </div>

      <!-- FAQ -->
      <div class="mx-auto mt-20 max-w-3xl">
        <h2 class="text-center text-title-sm font-bold text-heading">{{ t('pricing.faqTitle') }}</h2>
        <div class="mt-8 space-y-3">
          @for (q of faqs; track q) {
            @let isOpen = open() === q;
            <div class="surface-card overflow-hidden rounded-xl border">
              <button
                type="button"
                (click)="open.set(isOpen ? null : q)"
                class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span class="text-sm font-medium text-heading">{{ t('pricing.faq.' + q + '.q') }}</span>
                <app-icon name="chevron-down" [size]="18" [class]="'text-muted transition ' + (isOpen ? 'rotate-180' : '')" />
              </button>
              @if (isOpen) {
                <p class="border-t border-themed px-5 py-4 text-sm text-muted">{{ t('pricing.faq.' + q + '.a') }}</p>
              }
            </div>
          }
        </div>
      </div>
    </section>
  `,
})
export class PricingPageComponent {
  readonly plans = PLANS;
  readonly faqs = FAQS;
  readonly open = signal<string | null>('q1');

  constructor() {
    usePageTitle('nav.pricing');
  }
}
