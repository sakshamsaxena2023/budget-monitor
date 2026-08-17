import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { DepartmentService } from '../../core/services/department.service';
import { BudgetService } from '../../core/services/budget.service';
import { ExpenditureService } from '../../core/services/expenditure.service';
import { AlertService } from '../../core/services/alert.service';
import { ProgressBarComponent } from '../../shared/components/progress-bar/progress-bar.component';
import { AlertBadgeComponent } from '../../shared/components/alert-badge/alert-badge.component';
import { CurrencyInrPipe } from '../../shared/pipes/currency-inr.pipe';
import { Department, Budget, Expenditure, Alert } from '../../core/models/models';

@Component({
  selector: 'app-department-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, ProgressBarComponent, AlertBadgeComponent, CurrencyInrPipe],
  template: `
    <div class="dept-detail-page" *ngIf="department">
      <!-- Breadcrumb & Header -->
      <div class="flex justify-between items-center" style="margin-bottom: 20px;">
        <div>
          <div class="text-xs text-muted" style="margin-bottom: 4px;">
            <a routerLink="/departments" class="text-blue">Departments</a> / {{ department.name }}
          </div>
          <h1 class="text-2xl font-bold">{{ department.name }} ({{ department.code }})</h1>
          <p class="text-xs text-muted" style="margin-top: 2px;">
            Head Officer: <span class="text-primary font-medium">{{ department.headOfficerName || 'Not Assigned' }}</span>
          </p>
        </div>
        <div class="flex items-center gap-3">
          <span *ngIf="department.isActive" class="badge badge-green">ACTIVE DEPARTMENT</span>
          <a routerLink="/budgets" class="btn btn-primary btn-sm">+ Allocate Budget Head</a>
        </div>
      </div>

      <!-- Department Financial Summary Banner -->
      <div class="card" style="padding: 20px; margin-bottom: 24px;" *ngIf="department.summary">
        <div class="flex justify-between items-center" style="margin-bottom: 14px;">
          <div>
            <span class="text-xs text-muted font-semibold uppercase">FY {{ department.summary.financialYear }} Budget Utilization</span>
            <div class="text-2xl font-bold text-primary" style="margin-top: 4px;">
              {{ department.summary.utilizationPct }}%
            </div>
          </div>
          <div class="flex gap-6 text-right">
            <div>
              <span class="text-xs text-muted">Total Sanctioned</span>
              <div class="text-md font-bold text-primary">{{ department.summary.totalAllocated | currencyInr }}</div>
            </div>
            <div>
              <span class="text-xs text-muted">Disbursed</span>
              <div class="text-md font-bold text-primary">{{ department.summary.totalUtilized | currencyInr }}</div>
            </div>
            <div>
              <span class="text-xs text-muted">Unspent Balance</span>
              <div class="text-md font-bold text-green">{{ department.summary.totalRemaining | currencyInr }}</div>
            </div>
          </div>
        </div>
        <app-progress-bar [percentage]="department.summary.utilizationPct" [showLabel]="false" [height]="8"></app-progress-bar>
      </div>

      <!-- Sub-Heads & Active Budgets for this Department -->
      <div class="card" style="margin-bottom: 24px;">
        <div class="card-header">
          <div>
            <h2 class="text-sm font-bold">Sanctioned Budget Heads</h2>
            <span class="text-xs text-muted">Active financial sub-heads under this department</span>
          </div>
          <span class="badge badge-blue">{{ budgets.length }} HEADS</span>
        </div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Budget Head Title</th>
                <th>Category</th>
                <th>Allocated</th>
                <th>Utilized</th>
                <th>Remaining</th>
                <th>Utilization %</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="budgets.length === 0">
                <td colspan="8" class="text-center text-muted py-8">No budget heads allocated to this department yet.</td>
              </tr>
              <tr *ngFor="let b of budgets">
                <td class="font-semibold text-primary">{{ b.title }}</td>
                <td><span class="text-xs text-secondary">{{ b.category.replace('_', ' ') }}</span></td>
                <td class="font-medium">{{ b.allocatedAmount | currencyInr }}</td>
                <td class="font-medium">{{ b.utilizedAmount | currencyInr }}</td>
                <td class="font-medium text-green">{{ (b.remainingAmount || (b.allocatedAmount - b.utilizedAmount)) | currencyInr }}</td>
                <td style="min-width: 130px;">
                  <app-progress-bar [percentage]="b.utilizationPct || 0"></app-progress-bar>
                </td>
                <td><span class="badge badge-green">{{ b.status }}</span></td>
                <td>
                  <a [routerLink]="['/budgets', b._id]" class="btn btn-ghost btn-sm">Details →</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Active Alerts for this Department -->
      <div class="card" style="margin-bottom: 24px;" *ngIf="alerts.length > 0">
        <div class="card-header">
          <div class="flex items-center gap-2">
            <span class="font-bold text-sm">Monitoring & Anomaly Alerts</span>
            <span class="badge badge-red">{{ alerts.length }} ACTIVE</span>
          </div>
          <a routerLink="/alerts" class="text-xs text-blue">View All System Alerts →</a>
        </div>
        <div class="card-body" style="padding: 12px;">
          <div *ngFor="let alert of alerts" class="alert-panel alert-critical" style="margin-bottom: 8px;">
            <span>⚠️</span>
            <div class="flex flex-col gap-1 w-full">
              <div class="flex justify-between items-center">
                <span class="font-semibold text-xs text-primary">{{ alert.type.replace('_', ' ') }}</span>
                <app-alert-badge [severity]="alert.severity"></app-alert-badge>
              </div>
              <div class="text-xs text-secondary">{{ alert.message }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent Expenditures -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="text-sm font-bold">Recent Department Transactions</h2>
            <span class="text-xs text-muted">Latest verified disbursements charged against department heads</span>
          </div>
          <a routerLink="/expenditures" class="btn btn-secondary btn-sm">Full Ledger →</a>
        </div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Txn ID</th>
                <th>Date</th>
                <th>Category</th>
                <th>Vendor / Beneficiary</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="expenditures.length === 0">
                <td colspan="6" class="text-center text-muted py-8">No recent transactions recorded for this department.</td>
              </tr>
              <tr *ngFor="let exp of expenditures">
                <td class="font-semibold mono text-xs">{{ exp.transactionId }}</td>
                <td class="text-xs">{{ exp.date | date:'mediumDate' }}</td>
                <td><span class="text-xs text-secondary">{{ exp.category.replace('_', ' ') }}</span></td>
                <td><span class="text-xs text-primary">{{ exp.vendorName || 'Government Treasury' }}</span></td>
                <td class="font-bold text-primary">{{ exp.amount | currencyInr }}</td>
                <td>
                  <span *ngIf="exp.status === 'APPROVED'" class="badge badge-green">APPROVED</span>
                  <span *ngIf="exp.status === 'PENDING'" class="badge badge-amber">PENDING</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class DepartmentDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private deptService = inject(DepartmentService);
  private budgetService = inject(BudgetService);
  private expService = inject(ExpenditureService);
  private alertService = inject(AlertService);

  department: Department | null = null;
  budgets: Budget[] = [];
  expenditures: Expenditure[] = [];
  alerts: Alert[] = [];

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadDepartment(id);
    }
  }

  loadDepartment(id: string): void {
    this.deptService.getDepartmentById(id).subscribe({
      next: (res) => {
        this.department = res.data;
        this.loadDepartmentData(id);
      },
      error: () => this.router.navigate(['/departments']),
    });
  }

  loadDepartmentData(deptId: string): void {
    this.budgetService.getBudgets({ departmentId: deptId, limit: 50 }).subscribe({
      next: (res) => (this.budgets = res.data),
    });

    this.expService.getExpenditures({ departmentId: deptId, limit: 10 }).subscribe({
      next: (res) => (this.expenditures = res.data),
    });

    this.alertService.getAlerts({ departmentId: deptId, status: 'ACTIVE' }).subscribe({
      next: (res) => (this.alerts = res.data),
    });
  }
}
