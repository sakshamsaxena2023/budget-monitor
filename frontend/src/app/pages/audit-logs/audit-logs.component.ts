import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';
import { AuditLog, Pagination } from '../../core/models/models';

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="audit-page">
      <!-- Header -->
      <div class="flex justify-between items-center" style="margin-bottom: 20px;">
        <div>
          <h1 class="text-2xl font-bold">Governance & Security Audit Trail</h1>
          <p class="text-xs text-muted" style="margin-top: 2px;">
            Immutable, timestamped audit log of all financial allocations, disbursements, approvals, and configuration changes.
          </p>
        </div>
        <span class="badge badge-green">🛡️ IMMUTABLE AUDIT LOG</span>
      </div>

      <!-- Filters -->
      <div class="card" style="padding: 16px; margin-bottom: 20px;">
        <div class="flex items-center gap-4" style="flex-wrap: wrap;">
          <div style="flex: 1; min-width: 200px;">
            <input
              type="text"
              class="form-input"
              placeholder="Search by user email, action description..."
              [(ngModel)]="searchQuery"
              (keyup.enter)="loadLogs()"
            />
          </div>

          <div style="min-width: 180px;">
            <select class="form-select" [(ngModel)]="selectedAction" (change)="loadLogs()">
              <option value="">All Action Types</option>
              <option value="BUDGET_CREATED">BUDGET_CREATED</option>
              <option value="BUDGET_UPDATED">BUDGET_UPDATED</option>
              <option value="EXPENDITURE_CREATED">EXPENDITURE_CREATED</option>
              <option value="EXPENDITURE_APPROVED">EXPENDITURE_APPROVED</option>
              <option value="EXPENDITURE_REJECTED">EXPENDITURE_REJECTED</option>
              <option value="ALERT_RESOLVED">ALERT_RESOLVED</option>
              <option value="THRESHOLD_CHANGED">THRESHOLD_CHANGED</option>
              <option value="USER_CREATED">USER_CREATED</option>
              <option value="LOGIN">LOGIN</option>
            </select>
          </div>

          <div style="min-width: 140px;">
            <select class="form-select" [(ngModel)]="selectedEntity" (change)="loadLogs()">
              <option value="">All Entities</option>
              <option value="BUDGET">Budget</option>
              <option value="EXPENDITURE">Expenditure</option>
              <option value="ALERT">Alert</option>
              <option value="SETTINGS">Settings</option>
              <option value="USER">User</option>
              <option value="AUTH">Auth</option>
            </select>
          </div>

          <button class="btn btn-secondary btn-sm" (click)="resetFilters()">Reset</button>
          <button class="btn btn-primary btn-sm" (click)="loadLogs()">Filter</button>
        </div>
      </div>

      <!-- Audit Logs Table -->
      <div class="card">
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Officer / User</th>
                <th>Role</th>
                <th>Action Taken</th>
                <th>Entity Affected</th>
                <th>Audit Details</th>
                <th>IP Address</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="loading">
                <td colspan="7" class="text-center text-muted py-8">Loading audit trail records...</td>
              </tr>
              <tr *ngIf="!loading && logs.length === 0">
                <td colspan="7" class="text-center text-muted py-8">No audit log records match filter criteria.</td>
              </tr>
              <tr *ngFor="let log of logs">
                <td class="text-xs text-muted mono" style="white-space: nowrap;">
                  {{ log.createdAt | date:'yyyy-MM-dd HH:mm:ss' }}
                </td>
                <td>
                  <div class="font-medium text-xs text-primary">{{ log.userEmail || (log.userId?.email || 'System Daemon') }}</div>
                  <div class="text-xs text-muted" *ngIf="log.userId?.fullName">{{ log.userId?.fullName }}</div>
                </td>
                <td>
                  <span *ngIf="log.userRole === 'ADMIN'" class="badge badge-purple">ADMIN</span>
                  <span *ngIf="log.userRole === 'FINANCE_OFFICER'" class="badge badge-blue">FINANCE</span>
                  <span *ngIf="log.userRole === 'DEPARTMENT_HEAD'" class="badge badge-green">DEPT HEAD</span>
                  <span *ngIf="!log.userRole" class="badge badge-gray">SYSTEM</span>
                </td>
                <td>
                  <span class="font-semibold text-xs mono text-primary">{{ log.action }}</span>
                </td>
                <td>
                  <span class="badge badge-gray">{{ log.entityType }}</span>
                </td>
                <td class="text-xs text-secondary" style="max-width: 260px;">
                  <div class="truncate" [title]="getLogDescription(log)">
                    {{ getLogDescription(log) }}
                  </div>
                </td>
                <td class="text-xs text-muted mono">{{ log.ipAddress || '127.0.0.1' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="card-header flex justify-between items-center" *ngIf="pagination">
          <span class="text-xs text-muted">
            Showing {{ ((pagination.page - 1) * pagination.limit) + 1 }} to
            {{ Math.min(pagination.page * pagination.limit, pagination.total) }} of {{ pagination.total }} audit entries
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
      </div>
    </div>
  `,
})
export class AuditLogsComponent implements OnInit {
  private adminService = inject(AdminService);

  logs: AuditLog[] = [];
  pagination: Pagination | null = null;
  loading = false;

  searchQuery = '';
  selectedAction = '';
  selectedEntity = '';
  currentPage = 1;

  Math = Math;

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.loading = true;
    this.adminService
      .getAuditLogs({
        action: this.selectedAction || undefined,
        entityType: this.selectedEntity || undefined,
        search: this.searchQuery || undefined,
        page: this.currentPage,
        limit: 20,
      })
      .subscribe({
        next: (res) => {
          this.logs = res.data;
          this.pagination = res.pagination;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedAction = '';
    this.selectedEntity = '';
    this.currentPage = 1;
    this.loadLogs();
  }

  changePage(page: number): void {
    this.currentPage = page;
    this.loadLogs();
  }

  getLogDescription(log: AuditLog): string {
    if (log.description) return log.description;
    if (log.newValue) {
      try {
        return JSON.stringify(log.newValue);
      } catch {
        return 'Modified entity record';
      }
    }
    return `${log.action} executed on ${log.entityType} ${log.entityId || ''}`;
  }
}
