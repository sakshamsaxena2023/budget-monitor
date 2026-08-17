import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BudgetService } from '../../core/services/budget.service';
import { AuthService } from '../../core/services/auth.service';
import { ProgressBarComponent } from '../../shared/components/progress-bar/progress-bar.component';
import { CurrencyInrPipe } from '../../shared/pipes/currency-inr.pipe';
import { Budget } from '../../core/models/models';

@Component({
  selector: 'app-budget-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ProgressBarComponent, CurrencyInrPipe],
  template: `
    <div class="budget-detail-page" *ngIf="budget">
      <!-- Breadcrumb & Header -->
      <div class="flex justify-between items-center" style="margin-bottom: 20px;">
        <div>
          <div class="text-xs text-muted" style="margin-bottom: 4px;">
            <a routerLink="/budgets" class="text-blue">Budget Allocations</a> / {{ budget.title }}
          </div>
          <h1 class="text-2xl font-bold">{{ budget.title }}</h1>
          <p class="text-xs text-muted" style="margin-top: 2px;">
            {{ getDeptName(budget.departmentId) }} • FY {{ budget.financialYear }}
          </p>
        </div>
        <div class="flex items-center gap-3">
          <span *ngIf="budget.status === 'ACTIVE'" class="badge badge-green">ACTIVE HEAD</span>
          <span *ngIf="budget.status === 'CLOSED'" class="badge badge-gray">CLOSED HEAD</span>
          <button *ngIf="canClose && budget.status === 'ACTIVE'" class="btn btn-danger btn-sm" (click)="closeBudget()">
            Close Budget Head
          </button>
        </div>
      </div>

      <!-- Overview Cards -->
      <div class="content-grid" style="margin-bottom: 24px;">
        <!-- Utilization Metric Card -->
        <div class="card" style="padding: 20px;">
          <h2 class="text-sm font-bold" style="margin-bottom: 12px;">Utilization Gauge</h2>
          <div class="flex items-baseline gap-2" style="margin-bottom: 12px;">
            <span class="text-3xl font-bold" [ngClass]="getUtilColor(budget.utilizationPct || 0)">
              {{ budget.utilizationPct || 0 }}%
            </span>
            <span class="text-xs text-muted">of sanctioned allocation utilized</span>
          </div>
          <app-progress-bar [percentage]="budget.utilizationPct || 0" [height]="8" [showLabel]="false"></app-progress-bar>

          <div class="divider"></div>

          <div class="flex justify-between text-xs">
            <span class="text-muted">Warning Threshold:</span>
            <span class="font-semibold text-primary">{{ budget.warningThreshold }}%</span>
          </div>
          <div class="flex justify-between text-xs" style="margin-top: 6px;">
            <span class="text-muted">Critical Threshold:</span>
            <span class="font-semibold text-red">{{ budget.criticalThreshold }}%</span>
          </div>
        </div>

        <!-- Financial Summary Breakdown Card -->
        <div class="card" style="padding: 20px;">
          <h2 class="text-sm font-bold" style="margin-bottom: 16px;">Sanction & Disbursement</h2>
          <div class="flex flex-col gap-3">
            <div class="flex justify-between items-center text-sm">
              <span class="text-secondary">Approved Allocation:</span>
              <span class="font-bold text-primary">{{ budget.allocatedAmount | currencyInr }}</span>
            </div>
            <div class="flex justify-between items-center text-sm">
              <span class="text-secondary">Disbursed Expenditure:</span>
              <span class="font-bold text-primary">{{ budget.utilizedAmount | currencyInr }}</span>
            </div>
            <div class="flex justify-between items-center text-sm">
              <span class="text-secondary">Unspent Balance:</span>
              <span class="font-bold text-green">
                {{ (budget.remainingAmount || (budget.allocatedAmount - budget.utilizedAmount)) | currencyInr }}
              </span>
            </div>
            <div class="flex justify-between items-center text-sm">
              <span class="text-secondary">Classification Category:</span>
              <span class="badge badge-blue">{{ budget.category.replace('_', ' ') }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Description & Purpose -->
      <div class="card" style="padding: 20px; margin-bottom: 24px;" *ngIf="budget.description">
        <h2 class="text-sm font-bold" style="margin-bottom: 8px;">Public Purpose & Head Scope</h2>
        <p class="text-sm text-secondary">{{ budget.description }}</p>
      </div>

      <!-- Recent Expenditures Ledger for this Budget -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="text-sm font-bold">Recent Expenditures Disbursed Under This Head</h2>
            <span class="text-xs text-muted">Latest verified transactions charged against sanctioned allocation</span>
          </div>
          <a routerLink="/expenditures" class="btn btn-secondary btn-sm">Full Transaction Ledger →</a>
        </div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Date</th>
                <th>Description</th>
                <th>Vendor</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="!budget.recentExpenditures || budget.recentExpenditures.length === 0">
                <td colspan="6" class="text-center text-muted py-8">No expenditures charged to this budget head yet.</td>
              </tr>
              <tr *ngFor="let exp of budget.recentExpenditures">
                <td class="font-semibold text-primary">{{ exp.transactionId }}</td>
                <td>{{ exp.date | date:'mediumDate' }}</td>
                <td>{{ exp.description }}</td>
                <td><span class="text-xs text-secondary">{{ exp.vendorName || 'Government Treasury' }}</span></td>
                <td class="font-semibold">{{ exp.amount | currencyInr }}</td>
                <td>
                  <span *ngIf="exp.status === 'APPROVED'" class="badge badge-green">APPROVED</span>
                  <span *ngIf="exp.status === 'PENDING'" class="badge badge-amber">PENDING</span>
                  <span *ngIf="exp.status === 'REJECTED'" class="badge badge-red">REJECTED</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class BudgetDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private budgetService = inject(BudgetService);
  private auth = inject(AuthService);

  budget: Budget | null = null;

  get canClose(): boolean {
    return this.auth.hasRole('ADMIN');
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.budgetService.getBudgetById(id).subscribe({
        next: (res) => (this.budget = res.data),
        error: () => this.router.navigate(['/budgets']),
      });
    }
  }

  getDeptName(dept: any): string {
    if (!dept) return 'Government Department';
    return typeof dept === 'object' ? dept.name : 'Government Department';
  }

  getUtilColor(pct: number): string {
    if (pct >= 95) return 'text-red';
    if (pct >= 85) return 'text-amber';
    if (pct < 40) return 'text-amber';
    return 'text-green';
  }

  closeBudget(): void {
    if (!this.budget || !confirm('Are you sure you want to close this budget head?')) return;
    this.budgetService.closeBudget(this.budget._id).subscribe({
      next: () => {
        if (this.budget) this.budget.status = 'CLOSED';
      },
    });
  }
}
