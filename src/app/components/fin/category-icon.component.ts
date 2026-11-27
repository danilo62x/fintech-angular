import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { IconComponent } from '@app/components/ui/icon-base.component';
import type { TxCategory } from '@app/data/types';

const ICON: Record<TxCategory, string> = {
  income: 'arrow-down-left',
  transfer: 'send',
  food: 'coffee',
  shopping: 'shopping-bag',
  transport: 'car',
  housing: 'home',
  health: 'heart',
  leisure: 'bolt',
  investment: 'trending-up',
  crypto: 'bitcoin',
  bills: 'file-invoice',
};

const TONE: Record<TxCategory, string> = {
  income: 'bg-success-50 text-success-600 dark:bg-success-500/15',
  transfer: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15',
  food: 'bg-warning-50 text-warning-600 dark:bg-warning-500/15',
  shopping: 'bg-blue-light-50 text-blue-light-600 dark:bg-blue-light-500/15',
  transport: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  housing: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15',
  health: 'bg-error-50 text-error-600 dark:bg-error-500/15',
  leisure: 'bg-warning-50 text-warning-600 dark:bg-warning-500/15',
  investment: 'bg-success-50 text-success-600 dark:bg-success-500/15',
  crypto: 'bg-warning-50 text-warning-600 dark:bg-warning-500/15',
  bills: 'bg-blue-light-50 text-blue-light-600 dark:bg-blue-light-500/15',
};

export function categoryIcon(category: TxCategory): string {
  return ICON[category];
}

@Component({
  selector: 'app-category-icon',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span [class]="'flex h-10 w-10 shrink-0 items-center justify-center rounded-full ' + tone">
      <app-icon [name]="iconName" [size]="size" />
    </span>
  `,
})
export class CategoryIconComponent {
  @Input({ required: true }) set category(v: TxCategory) {
    this._category = v;
    this.iconName = ICON[v];
    this.tone = TONE[v];
  }
  @Input() size = 18;

  private _category!: TxCategory;
  protected iconName = '';
  protected tone = '';
}
