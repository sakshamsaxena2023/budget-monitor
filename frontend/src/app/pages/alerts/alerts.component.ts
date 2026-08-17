import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AlertService } from '../../core/services/alert.service';
import { DepartmentService } from '../../core/services/department.service';
import { AuthService } from '../../core/services/auth.service';
import { AlertBadgeComponent } from '../../shared/components/alert-badge/alert-badge.component';
import { CurrencyInrPipe } from '../../shared/pipes/currency-inr.pipe';
import { Alert, Department, Pagination } from '../../core/models/models';

@Component({
  selector: 'app-alerts',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, AlertBadgeComponent, CurrencyInrPipe],
  template: `
    <div class="alerts-page">
      <!-- Header -->
      <div class="flex justify-between items-center" style="margin-bottom: 20px;">
        <div>
          <h1 class="text-2xl font-bold">Financial Monitoring & Alerts Command Center</h1>
          <p class="text-xs text-muted" style="margin-top: 2px;">
            Rule-based detection engine monitoring under-utilization, overspending, spending spikes, and threshold violations.
          </p>
        </div>
        <div class="flex items-center gap-3">
          <button
            *ngIf="isAdmin"
            class="btn btn-secondary btn-sm"
            [disabled]="evaluating"
            (click)="triggerEvaluationCycle()"
          >
            <span>{{ evaluating ? 'Evaluating Rules...' : '⚡ Run Evaluation Cycle' }}</span>
          </button>
        </div>
      </div>

      <!-- Severity Summary Cards Bar -->
      <div class="kpi-grid" style="margin-bottom: 20px;">
        <div class="card card-elevated flex items-center justify-between" style="padding: 14px 18px; border-left: 3px solid var(--red-bright);">
          <div>
            <div class="text-xs font-semibold text-muted">CRITICAL RISK</div>
            <div class="text-2xl font-bold text-red">{{ summary?.critical || 0 }}</div>
          </div>
          <span style="font-size: 20px;">🔴</span>
        </div>

        <div class="card card-elevated flex items-center justify-between" style="padding: 14px 18px; border-left: 3px solid var(--amber-bright);">
          <div>
            <div class="text-xs font-semibold text-muted">HIGH RISK</div>
            <div class="text-2xl font-bold text-amber">{{ summary?.high || 0 }}</div>
          </div>
          <span style="font-size: 20px;">🟠</span>
        </div>

        <div class="card card-elevated flex items-center justify-between" style="padding: 14px 18px; border-left: 3px solid var(--blue-bright);">
          <div>
            <div class="text-xs font-semibold text-muted">MEDIUM / WARNING</div>
            <div class="text-2xl font-bold text-blue">{{ summary?.medium || 0 }}</div>
          </div>
          <span style="font-size: 20px;">🔵</span>
        </div>

        <div class="card card-elevated flex items-center justify-between" style="padding: 14px 18px; border-left: 3px solid var(--green-bright);">
          <div>
            <div class="text-xs font-semibold text-muted">ACTIVE MONITORING</div>
            <div class="text-2xl font-bold text-green">{{ summary?.active || 0 }}</div>
          </div>
          <span style="font-size: 20px;">🛡️</span>
        </div>
      </div>

      <!-- Filters -->
      <div class="card" style="padding: 16px; margin-bottom: 20px;">
        <div class="flex items-center gap-4" style="flex-wrap: wrap;">
          <div style="min-width: 140px;">
            <select class="form-select" [(ngModel)]="selectedSeverity" (change)="loadAlerts()">
              <option value="">All Severities</option>
              <option value="CRITICAL">Critical Only</option>
              <option value="HIGH">High Risk</option>
              <option value="MEDIUM">Medium / Warning</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          <div style="min-width: 180px;">
            <select class="form-select" [(ngModel)]="selectedType" (change)="loadAlerts()">
              <option value="">All Alert Types</option>
              <option value="UNDER_UTILIZATION">Under-Utilization Rule</option>
              <option value="OVERSPENDING">Overspending Rule</option>
              <option value="SPENDING_SPIKE">Spending Spike Rule</option>
              <option value="BUDGET_DEVIATION">Budget Deviation Rule</option>
              <option value="THRESHOLD_CRITICAL">Threshold Critical (95%)</option>
              <option value="THRESHOLD_HIGH">Threshold High (85%)</option>
              <option value="THRESHOLD_WARNING">Threshold Warning (70%)</option>
            </select>
          </div>

          <div style="min-width: 140px;">
            <select class="form-select" [(ngModel)]="selectedStatus" (change)="loadAlerts()">
              <option value="ACTIVE">Active Alerts</option>
              <option value="RESOLVED">Resolved</option>
              <option value="DISMISSED">Dismissed</option>
              <option value="">All Statuses</option>
            </select>
          </div>

          <button class="btn btn-secondary btn-sm" (click)="resetFilters()">Reset Filters</button>
          <button class="btn btn-primary btn-sm" (click)="loadAlerts()">Apply Filters</button>
        </div>
      </div>

      <!-- Alert Feed -->
      <div class="flex flex-col gap-3">
        <div *ngIf="loading" class="card text-center text-muted py-12">
          Loading monitoring alerts feed...
        </div>

        <div *ngIf="!loading && alerts.length === 0" class="card text-center text-muted py-12">
          No monitoring alerts match the current filter selection.
        </div>

        <div
          *ngFor="let alert of alerts"
          class="card"
          [style.borderLeft]="'4px solid ' + getBorderColor(alert.severity)"
          style="padding: 18px 20px;"
        >
          <div class="flex justify-between items-start" style="margin-bottom: 8px;">
            <div class="flex items-center gap-3">
              <span style="font-size: 20px;">
                {{ alert.severity === 'CRITICAL' ? '🔴' : (alert.severity === 'HIGH' ? '🟠' : '🔵') }}
              </span>
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-bold text-sm text-primary">{{ alert.departmentId ? alert.departmentId.name : 'Department' }}</span>
                  <span class="badge badge-gray" *ngIf="alert.departmentId">{{ alert.departmentId.code }}</span>
                  <app-alert-badge [severity]="alert.severity"></app-alert-badge>
                </div>
                <div class="text-xs text-muted" style="margin-top: 2px;">
                  Detection Rule: <span class="font-semibold text-secondary">{{ alert.type.replace('_', ' ') }}</span> •
                  Generated: {{ alert.createdAt | date:'medium' }}
                </div>
              </div>
            </div>

            <!-- Action Buttons for Authorized Officers -->
            <div class="flex items-center gap-2" *ngIf="canResolve && alert.status === 'ACTIVE'">
              <button class="btn btn-success btn-sm" (click)="openResolveModal(alert)">
                Resolve Issue
              </button>
              <button class="btn btn-ghost btn-sm" (click)="dismissAlert(alert._id)">
                Dismiss
              </button>
            </div>
            <div *ngIf="alert.status === 'RESOLVED'" class="flex items-center gap-2">
              <span class="badge badge-green">RESOLVED</span>
              <span class="text-xs text-muted" *ngIf="alert.resolvedAt">
                on {{ alert.resolvedAt | date:'shortDate' }}
              </span>
            </div>
          </div>

          <!-- Alert Content Message -->
          <div class="text-sm text-primary" style="margin: 8px 0 12px 32px; line-height: 1.6;">
            {{ alert.message }}
          </div>

          <!-- Threshold Metrics Breakdown -->
          <div
            class="flex items-center gap-6 text-xs text-muted"
            style="margin-left: 32px; padding: 8px 12px; background: var(--bg-base); border-radius: 6px;"
          >
            <div *ngIf="alert.triggerValue !== undefined">
              <span>Trigger Metric: </span>
              <span class="font-semibold text-primary">
                {{ alert.type === 'SPENDING_SPIKE' ? alert.triggerValue + 'x avg' : (alert.triggerValue | number:'1.1-2') + '%' }}
              </span>
            </div>
            <div *ngIf="alert.thresholdValue !== undefined">
              <span>Sanctioned Threshold: </span>
              <span class="font-semibold text-primary">
                {{ alert.type === 'SPENDING_SPIKE' ? alert.thresholdValue + 'x' : (alert.thresholdValue | number:'1.1-2') + '%' }}
              </span>
            </div>
            <div *ngIf="alert.budgetId">
              <span>Budget Head: </span>
              <a [routerLink]="['/budgets', alert.budgetId._id]" class="text-blue font-semibold">
                {{ alert.budgetId.title || 'View Head' }} →
              </a>
            </div>
            <div *ngIf="alert.resolutionNote" style="margin-left: auto;">
              <span>Resolution Note: </span>
              <span class="text-secondary italic">"{{ alert.resolutionNote }}"</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div class="card-header flex justify-between items-center" style="margin-top: 20px;" *ngIf="pagination">
        <span class="text-xs text-muted">
          Showing {{ ((pagination.page - 1) * pagination.limit) + 1 }} to
          {{ Math.min(pagination.page * pagination.limit, pagination.total) }} of {{ pagination.total }} alerts
        </span>
        <div class="flex items-center gap-2">
          <button
            class="btn btn-secondary btn-sm"
            [disabled]="pagination.page <= 1"
            (click)="changePage(pagination.page - 1)"
          >
            Previous
          </button>
          <span class="text-xs font-semibold px-2">Page {{ pagination.page }} of {{ pagination.pages || 1 }}</span>
          <button
            class="btn btn-secondary btn-sm"
            [disabled]="pagination.page >= (pagination.pages || 1)"
            (click)="changePage(pagination.page + 1)"
          >
            Next
          </button>
        </div>
      </div>

      <!-- Resolve Alert Modal -->
      <div *ngIf="showResolveModal" class="modal-backdrop">
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="font-bold text-md">Resolve Monitoring Alert</h3>
            <button class="btn btn-ghost btn-sm" (click)="showResolveModal = false">✕</button>
          </div>
          <div class="modal-body">
            <p class="text-sm text-secondary" style="margin-bottom: 16px;">
              {{ activeAlert?.message }}
            </p>
            <div class="form-group">
              <label class="form-label">Corrective Action Taken / Resolution Note</label>
              <textarea
                class="form-input"
                rows="4"
                [(ngModel)]="resolutionNote"
                placeholder="Detail administrative actions taken to rectify the financial anomaly or budget variance..."
              ></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showResolveModal = false">Cancel</button>
            <button class="btn btn-primary" (click)="submitResolveAlert()">Confirm Resolution</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AlertsComponent implements OnInit {
  private alertService = inject(AlertService);
  private auth = inject(AuthService);

  alerts: Alert[] = [];
  summary: { active: number; critical: number; high: number; medium: number; low: number } | null = null;
  pagination: Pagination | null = null;
  loading = false;
  evaluating = false;

  selectedSeverity = '';
  selectedType = '';
  selectedStatus = 'ACTIVE';
  currentPage = 1;

  showResolveModal = false;
  activeAlert: Alert | null = null;
  resolutionNote = '';

  Math = Math;

  get isAdmin(): boolean {
    return this.auth.hasRole('ADMIN');
  }

  get canResolve(): boolean {
    return this.auth.hasRole('ADMIN', 'FINANCE_OFFICER');
  }

  ngOnInit(): void {
    this.loadAlerts();
  }

  loadAlerts(): void {
    this.loading = true;
    this.alertService
      .getAlerts({
        severity: this.selectedSeverity || undefined,
        type: this.selectedType || undefined,
        status: this.selectedStatus || undefined,
        financialYear: '2024-2025',
        page: this.currentPage,
        limit: 15,
      })
      .subscribe({
        next: (res) => {
          this.alerts = res.data;
          this.summary = res.summary;
          this.pagination = res.pagination;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
  }

  resetFilters(): void {
    this.selectedSeverity = '';
    this.selectedType = '';
    this.selectedStatus = 'ACTIVE';
    this.currentPage = 1;
    this.loadAlerts();
  }

  changePage(page: number): void {
    this.currentPage = page;
    this.loadAlerts();
  }

  getBorderColor(severity: string): string {
    if (severity === 'CRITICAL') return 'var(--red-bright)';
    if (severity === 'HIGH') return 'var(--amber-bright)';
    if (severity === 'MEDIUM') return 'var(--blue-bright)';
    return 'var(--green-bright)';
  }

  openResolveModal(alert: Alert): void {
    this.activeAlert = alert;
    this.resolutionNote = '';
    this.showResolveModal = true;
  }

  submitResolveAlert(): void {
    if (!this.activeAlert) return;
    this.alertService.resolveAlert(this.activeAlert._id, this.resolutionNote).subscribe({
      next: () => {
        this.showResolveModal = false;
        this.loadAlerts();
      },
    });
  }

  dismissAlert(id: string): void {
    if (!confirm('Are you sure you want to dismiss this monitoring alert?')) return;
    this.alertService.dismissAlert(id).subscribe({
      next: () => this.loadAlerts(),
    });
  }

  triggerEvaluationCycle(): void {
    this.evaluating = true;
    this.alertService.runManualCheck().subscribe({
      next: (res) => {
        this.evaluating = false;
        alert(`Monitoring cycle completed! ${res.data.evaluated} active budgets evaluated in ${res.data.elapsed}ms.`);
        this.loadAlerts();
      },
      error: () => {
        this.evaluating = false;
        alert('Failed to execute monitoring cycle');
      },
    });
  }
}
