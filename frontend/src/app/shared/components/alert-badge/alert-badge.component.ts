import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-alert-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="badge" [ngClass]="badgeClass">
      <span class="badge-dot" [ngClass]="badgeClass"></span>
      {{ severity || type }}
    </span>
  `,
  styles: [`
    .badge-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      display: inline-block;
    }
    .badge-dot.badge-red { background: var(--red-bright); }
    .badge-dot.badge-amber { background: var(--amber-bright); }
    .badge-dot.badge-blue { background: var(--blue-bright); }
    .badge-dot.badge-green { background: var(--green-bright); }
  `],
})
export class AlertBadgeComponent {
  @Input() severity?: string;
  @Input() type?: string;

  get badgeClass(): string {
    const s = (this.severity || '').toUpperCase();
    if (s === 'CRITICAL') return 'badge-red';
    if (s === 'HIGH') return 'badge-amber';
    if (s === 'MEDIUM') return 'badge-blue';
    if (s === 'LOW') return 'badge-green';
    return 'badge-gray';
  }
}
