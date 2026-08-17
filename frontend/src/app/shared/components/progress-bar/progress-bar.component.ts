import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-progress-bar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="progress-bar-container">
      <div *ngIf="showLabel" class="flex justify-between text-xs" style="margin-bottom: 2px;">
        <span class="text-secondary">{{ label || 'Utilization' }}</span>
        <span [ngClass]="colorClass" style="font-weight: 600;">{{ percentage | number:'1.1-1' }}%</span>
      </div>
      <div class="progress-bar" [style.height.px]="height">
        <div
          class="progress-fill"
          [ngClass]="colorClass"
          [style.width.%]="clampedPercentage"
        ></div>
      </div>
    </div>
  `,
})
export class ProgressBarComponent {
  @Input() percentage: number = 0;
  @Input() label?: string;
  @Input() showLabel: boolean = true;
  @Input() height: number = 6;

  get clampedPercentage(): number {
    return Math.min(Math.max(this.percentage, 0), 100);
  }

  get colorClass(): string {
    if (this.percentage >= 95) return 'red';
    if (this.percentage >= 85) return 'amber';
    if (this.percentage >= 70) return 'amber';
    if (this.percentage < 40) return 'blue';
    return 'green';
  }
}
