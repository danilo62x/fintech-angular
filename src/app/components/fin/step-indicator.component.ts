import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { IconComponent } from '@app/components/ui/icon-base.component';

/** Horizontal stepper for the transfer wizard. */
@Component({
  selector: 'app-step-indicator',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="flex items-center">
      @for (label of steps; track label; let i = $index) {
        @let done = i < current;
        @let active = i === current;
        @let isLast = i === steps.length - 1;
        <li [class]="'flex items-center ' + (isLast ? '' : 'flex-1')">
          <div class="flex flex-col items-center gap-1.5">
            <span
              [class]="
                'flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-semibold transition ' +
                (done
                  ? 'border-brand-500 bg-brand-500 text-white'
                  : active
                    ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                    : 'border-themed text-muted')
              "
            >
              @if (done) { <app-icon name="check" [size]="16" /> } @else { {{ i + 1 }} }
            </span>
            <span [class]="'hidden text-xs font-medium sm:block ' + (active || done ? 'text-heading' : 'text-muted')">
              {{ label }}
            </span>
          </div>
          @if (!isLast) {
            <span [class]="'mx-2 h-0.5 flex-1 ' + (done ? 'bg-brand-500' : 'bg-gray-200 dark:bg-gray-700')"></span>
          }
        </li>
      }
    </ol>
  `,
})
export class StepIndicatorComponent {
  @Input() steps: string[] = [];
  /** zero-based current step */
  @Input() current = 0;
}
