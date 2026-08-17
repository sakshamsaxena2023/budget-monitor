import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="kpi-card" [ngClass]="color">
      <div class="flex items-center justify-between">
        <span class="kpi-label">{{ label }}</span>
        <span *ngIf="icon" class="text-secondary">{{ icon }}</span>
      </div>
      <div class="kpi-value">{{ value }}</div>
      <div class="kpi-delta" *ngIf="subtitle || delta">
        <span *ngIf="delta" [ngClass]="deltaPositive ? 'text-green' : 'text-red'">
          {{ deltaPositive ? '↑' : '↓' }} {{ delta }}
        </span>
        <span *ngIf="subtitle" class="text-muted">{{ subtitle }}</span>
      </div>
    </div>
  `,
})
export class KpiCardComponent {
  @Input() label: string = '';
  @Input() value: string | number = '';
  @Input() subtitle?: string;
  @Input() delta?: string;
  @Input() deltaPositive: boolean = true;
  @Input() color: 'blue' | 'green' | 'amber' | 'red' | 'purple' = 'blue';
  @Input() icon?: string;
}
