import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { AuthService } from '@app/core/services/auth.service';
import { IconComponent } from '@app/components/ui/icon-base.component';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      *transloco="let t"
      class="flex min-h-screen flex-col items-center justify-center px-4 text-center"
      style="background-color: var(--tx-body-bg)"
    >
      <span class="flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
        <app-icon name="alert-triangle" [size]="40" />
      </span>
      <p class="mt-6 text-title-md font-bold text-brand-500">404</p>
      <h1 class="mt-2 text-xl font-bold text-heading">{{ t('notFound.title') }}</h1>
      <p class="mt-2 max-w-sm text-sm text-muted">{{ t('notFound.desc') }}</p>
      <div class="mt-8 flex gap-3">
        <a routerLink="/" class="rounded-lg border border-themed px-5 py-2.5 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">
          {{ t('notFound.home') }}
        </a>
        @if (isAuth()) {
          <a routerLink="/app" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600">
            {{ t('notFound.dashboard') }}
          </a>
        }
      </div>
    </div>
  `,
})
export class NotFoundPageComponent {
  private auth = inject(AuthService);
  readonly isAuth = this.auth.isAuthenticated;

  constructor() {
    usePageTitle('notFound.title');
  }
}
