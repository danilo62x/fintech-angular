import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '@app/core/page-title';
import { AuthService } from '@app/core/services/auth.service';
import { UiService } from '@app/core/services/ui.service';
import { PageHeaderComponent } from '@app/components/app/page-header.component';
import { TabsComponent, type TabItem } from '@app/components/ui/tabs.component';
import { SwitchToggleComponent } from '@app/components/ui/switch-toggle.component';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { Crumb } from '@app/components/ui/breadcrumb.component';

const inputClass = 'focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3.5 text-sm text-body';
type NotifKey = 'email' | 'push' | 'transactions' | 'marketing';
type LimitKey = 'pixDay' | 'cardDay' | 'withdrawDay';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [FormsModule, TranslocoModule, PageHeaderComponent, TabsComponent, SwitchToggleComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('settings.title')" [subtitle]="t('settings.subtitle')" [crumbs]="crumbs()" />

      <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
        <app-tabs [tabs]="tabs()" [value]="tab()" (onChange)="tab.set($event)" />

        @switch (tab()) {
          @case (0) {
            <!-- Profile -->
            <form class="max-w-lg space-y-4" (ngSubmit)="saveProfile()">
              <div class="flex items-center gap-4">
                <span class="flex h-16 w-16 items-center justify-center rounded-full bg-brand-500 text-xl font-bold text-white">
                  {{ initials() }}
                </span>
                <button type="button" class="rounded-lg border border-themed px-4 py-2 text-sm text-body">
                  {{ t('settings.profile.changePhoto') }}
                </button>
              </div>
              <div>
                <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.profile.name') }}</label>
                <input [(ngModel)]="name" name="name" [class]="inputClass" />
              </div>
              <div>
                <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.profile.email') }}</label>
                <input type="email" [(ngModel)]="email" name="email" [class]="inputClass" />
              </div>
              <div>
                <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.profile.document') }}</label>
                <input [value]="auth.user()?.document || ''" disabled [class]="inputClass + ' opacity-60'" />
              </div>
              <button type="submit" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
                {{ t('settings.profile.save') }}
              </button>
            </form>
          }
          @case (1) {
            <!-- Security -->
            <div class="max-w-lg space-y-6">
              <div class="surface-card flex items-center justify-between rounded-xl border p-4">
                <div class="flex items-center gap-3">
                  <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                    <app-icon name="shield-check" [size]="20" />
                  </span>
                  <div>
                    <p class="text-sm font-medium text-heading">{{ t('settings.security.twoFA') }}</p>
                    <p class="text-xs text-muted">{{ t('settings.security.twoFADesc') }}</p>
                  </div>
                </div>
                <app-switch-toggle [checked]="twoFA()" (checkedChange)="setTwoFA($event)" />
              </div>
              <form class="space-y-4" (ngSubmit)="ui.notifySuccess(t('settings.security.passwordUpdated'))">
                <div>
                  <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.security.current') }}</label>
                  <input type="password" [class]="inputClass" name="cur" ngModel />
                </div>
                <div>
                  <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.security.new') }}</label>
                  <input type="password" [class]="inputClass" name="new" ngModel />
                </div>
                <button type="submit" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
                  {{ t('settings.security.update') }}
                </button>
              </form>
            </div>
          }
          @case (2) {
            <!-- Notifications -->
            <div class="max-w-lg space-y-3">
              @for (k of notifKeys; track k) {
                <div class="surface-card flex items-center justify-between rounded-xl border p-4">
                  <div>
                    <p class="text-sm font-medium text-heading">{{ t('settings.notifications.' + k) }}</p>
                    <p class="text-xs text-muted">{{ t('settings.notifications.' + k + 'Desc') }}</p>
                  </div>
                  <app-switch-toggle [checked]="notif()[k]" (checkedChange)="setNotif(k, $event)" />
                </div>
              }
            </div>
          }
          @case (3) {
            <!-- Limits -->
            <div class="max-w-lg space-y-5">
              @for (k of limitKeys; track k) {
                <div>
                  <div class="mb-1.5 flex items-center justify-between">
                    <label class="text-sm font-medium text-heading">{{ t('settings.limits.' + k) }}</label>
                    <span class="text-sm font-semibold tabular-nums text-brand-600">R$ {{ limits()[k].toLocaleString('pt-BR') }}</span>
                  </div>
                  <input
                    type="range"
                    [min]="0"
                    [max]="10000"
                    [step]="500"
                    [ngModel]="limits()[k]"
                    (ngModelChange)="setLimit(k, +$event)"
                    class="w-full"
                  />
                </div>
              }
              <button type="button" (click)="ui.notifySuccess(t('settings.saved'))" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
                {{ t('common.save') }}
              </button>
            </div>
          }
        }
      </div>
    </ng-container>
  `,
})
export class SettingsPageComponent {
  protected auth = inject(AuthService);
  protected ui = inject(UiService);
  private transloco = inject(TranslocoService);

  protected readonly inputClass = inputClass;
  readonly tab = signal(0);
  protected name = this.auth.user()?.name ?? '';
  protected email = this.auth.user()?.email ?? '';
  readonly twoFA = signal(true);
  readonly notif = signal<Record<NotifKey, boolean>>({ email: true, push: true, transactions: true, marketing: false });
  readonly limits = signal<Record<LimitKey, number>>({ pixDay: 5000, cardDay: 3000, withdrawDay: 2000 });

  readonly notifKeys: NotifKey[] = ['email', 'push', 'transactions', 'marketing'];
  readonly limitKeys: LimitKey[] = ['pixDay', 'cardDay', 'withdrawDay'];

  readonly initials = computed(() =>
    this.name
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('')
  );

  constructor() {
    usePageTitle('settings.title');
  }

  tabs(): TabItem[] {
    return [
      { label: this.transloco.translate('settings.tabs.profile'), icon: 'user' },
      { label: this.transloco.translate('settings.tabs.security'), icon: 'shield' },
      { label: this.transloco.translate('settings.tabs.notifications'), icon: 'bell' },
      { label: this.transloco.translate('settings.tabs.limits'), icon: 'sliders' },
    ];
  }

  crumbs(): Crumb[] {
    return [
      { label: this.transloco.translate('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: this.transloco.translate('settings.title') },
    ];
  }

  saveProfile() {
    this.auth.updateProfile({ name: this.name, email: this.email });
    this.ui.notifySuccess(this.transloco.translate('settings.profile.saved'));
  }

  setTwoFA(v: boolean) {
    this.twoFA.set(v);
    this.ui.notifySuccess(this.transloco.translate('settings.saved'));
  }

  setNotif(k: NotifKey, v: boolean) {
    this.notif.update((n) => ({ ...n, [k]: v }));
    this.ui.notifySuccess(this.transloco.translate('settings.saved'));
  }

  setLimit(k: LimitKey, v: number) {
    this.limits.update((l) => ({ ...l, [k]: v }));
  }
}
