import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BudgetService } from '../../core/services/budget.service';
import { DepartmentService } from '../../core/services/department.service';
import { AuthService } from '../../core/services/auth.service';
import { ProgressBarComponent } from '../../shared/components/progress-bar/progress-bar.component';
import { CurrencyInrPipe } from '../../shared/pipes/currency-inr.pipe';
import { Budget, Department, Pagination, BudgetCategory } from '../../core/models/models';

@Component({
  selector: 'app-budgets',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ProgressBarComponent, CurrencyInrPipe],
  template: `
    <div class="budgets-page">
      <!-- Header -->
      <div class="flex justify-between items-center" style="margin-bottom: 20px;">
        <div>
          <h1 class="text-2xl font-bold">Budget Allocations</h1>
          <p class="text-xs text-muted" style="margin-top: 2px;">
            Manage and track state department budget allocations, sub-heads, and utilization thresholds.
          </p>
        </div>
        <button *ngIf="canCreateBudget" class="btn btn-primary btn-sm" (click)="openCreateModal()">
          + Create Allocation
        </button>
      </div>

      <!-- Filters & Search Bar -->
      <div class="card" style="padding: 16px; margin-bottom: 20px;">
        <div class="flex items-center gap-4" style="flex-wrap: wrap;">
          <!-- Search -->
          <div style="flex: 1; min-width: 200px;">
            <input
              type="text"
              class="form-input"
              placeholder="Search budget titles..."
              [(ngModel)]="searchQuery"
              (keyup.enter)="loadBudgets()"
            />
          </div>

          <!-- Department Filter -->
          <div style="min-width: 180px;">
            <select class="form-select" [(ngModel)]="selectedDept" (change)="loadBudgets()">
              <option value="">All Departments</option>
              <option *ngFor="let d of departments" [value]="d._id">{{ d.name }} ({{ d.code }})</option>
            </select>
          </div>

          <!-- Category Filter -->
          <div style="min-width: 160px;">
            <select class="form-select" [(ngModel)]="selectedCategory" (change)="loadBudgets()">
              <option value="">All Categories</option>
              <option value="INFRASTRUCTURE">Civil Works & Infrastructure</option>
              <option value="HEALTHCARE">Healthcare & Medical</option>
              <option value="EDUCATION">Education & Training</option>
              <option value="SALARIES">Salaries & Allowances</option>
              <option value="EQUIPMENT">Equipment & Machinery</option>
              <option value="OPERATIONS">Operations & Maintenance</option>
            </select>
          </div>

          <!-- Status Filter -->
          <div style="min-width: 130px;">
            <select class="form-select" [(ngModel)]="selectedStatus" (change)="loadBudgets()">
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="CLOSED">Closed</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>

          <button class="btn btn-secondary btn-sm" (click)="resetFilters()">Reset</button>
          <button class="btn btn-primary btn-sm" (click)="loadBudgets()">Filter</button>
        </div>
      </div>

      <!-- Budgets Table -->
      <div class="card">
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Budget Title</th>
                <th>Department</th>
                <th>Category</th>
                <th>Allocated Amount</th>
                <th>Utilized</th>
                <th>Remaining</th>
                <th>Utilization %</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="loading">
                <td colspan="9" class="text-center text-muted py-8">Loading budget records...</td>
              </tr>
              <tr *ngIf="!loading && budgets.length === 0">
                <td colspan="9" class="text-center text-muted py-8">No budget records found matching filters.</td>
              </tr>
              <tr *ngFor="let b of budgets">
                <td>
                  <div class="font-semibold text-primary">{{ b.title }}</div>
                  <div class="text-xs text-muted">FY {{ b.financialYear }}</div>
                </td>
                <td>
                  <span class="badge badge-gray">{{ getDeptCode(b.departmentId) }}</span>
                </td>
                <td>
                  <span class="text-xs text-secondary">{{ b.category.replace('_', ' ') }}</span>
                </td>
                <td class="font-medium">{{ b.allocatedAmount | currencyInr }}</td>
                <td class="font-medium">{{ b.utilizedAmount | currencyInr }}</td>
                <td class="font-medium text-green">{{ (b.remainingAmount || (b.allocatedAmount - b.utilizedAmount)) | currencyInr }}</td>
                <td style="min-width: 140px;">
                  <app-progress-bar [percentage]="b.utilizationPct || 0"></app-progress-bar>
                </td>
                <td>
                  <span *ngIf="b.status === 'ACTIVE'" class="badge badge-green">ACTIVE</span>
                  <span *ngIf="b.status === 'CLOSED'" class="badge badge-gray">CLOSED</span>
                  <span *ngIf="b.status === 'SUSPENDED'" class="badge badge-red">SUSPENDED</span>
                </td>
                <td>
                  <div class="flex items-center gap-2">
                    <a [routerLink]="['/budgets', b._id]" class="btn btn-ghost btn-sm">View →</a>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination Footer -->
        <div class="card-header flex justify-between items-center" *ngIf="pagination">
          <span class="text-xs text-muted">
            Showing {{ ((pagination.page - 1) * pagination.limit) + 1 }} to
            {{ Math.min(pagination.page * pagination.limit, pagination.total) }} of {{ pagination.total }} records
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

      <!-- Create Budget Modal -->
      <div *ngIf="showCreateModal" class="modal-backdrop">
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="font-bold text-md">Provision New Budget Allocation</h3>
            <button class="btn btn-ghost btn-sm" (click)="showCreateModal = false">✕</button>
          </div>
          <div class="modal-body">
            <div *ngIf="modalError" class="alert-panel alert-critical">
              <span>⚠️</span>
              <span>{{ modalError }}</span>
            </div>

            <div class="form-group">
              <label class="form-label">Budget Allocation Title</label>
              <input
                type="text"
                class="form-input"
                [(ngModel)]="newBudget.title"
                placeholder="e.g. Infrastructure Maintenance Phase II"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Target Department</label>
              <select class="form-select" [(ngModel)]="newBudget.departmentId">
                <option value="">Select Department</option>
                <option *ngFor="let d of departments" [value]="d._id">{{ d.name }} ({{ d.code }})</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Expenditure Category</label>
              <select class="form-select" [(ngModel)]="newBudget.category">
                <option value="INFRASTRUCTURE">Civil Works & Infrastructure</option>
                <option value="EQUIPMENT">Equipment & Supplies</option>
                <option value="OPERATIONS">Operations & Maintenance</option>
                <option value="SALARIES">Staff Salaries & Allowances</option>
                <option value="HEALTHCARE">Healthcare Services</option>
                <option value="EDUCATION">Education & Training</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Allocated Amount (₹)</label>
              <input
                type="number"
                class="form-input"
                [(ngModel)]="newBudget.allocatedAmount"
                placeholder="50000000"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Financial Year</label>
              <input
                type="text"
                class="form-input"
                [(ngModel)]="newBudget.financialYear"
                placeholder="2024-2025"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Description / Public Purpose</label>
              <textarea
                class="form-input"
                rows="3"
                [(ngModel)]="newBudget.description"
                placeholder="State objectives and sanctioned expenditure head..."
              ></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showCreateModal = false">Cancel</button>
            <button class="btn btn-primary" [disabled]="submitting" (click)="submitCreateBudget()">
              {{ submitting ? 'Provisioning...' : 'Provision Budget' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class BudgetsComponent implements OnInit {
  private budgetService = inject(BudgetService);
  private deptService = inject(DepartmentService);
  private auth = inject(AuthService);

  budgets: Budget[] = [];
  departments: Department[] = [];
  pagination: Pagination | null = null;
  loading = false;
  submitting = false;

  searchQuery = '';
  selectedDept = '';
  selectedCategory = '';
  selectedStatus = '';
  currentPage = 1;

  showCreateModal = false;
  modalError = '';
  newBudget: any = {
    title: '',
    departmentId: '',
    category: 'INFRASTRUCTURE',
    allocatedAmount: null,
    financialYear: '2024-2025',
    allocationDate: new Date().toISOString().split('T')[0],
    description: '',
  };

  Math = Math;

  get canCreateBudget(): boolean {
    return this.auth.hasRole('ADMIN', 'FINANCE_OFFICER');
  }

  ngOnInit(): void {
    this.loadDepartments();
    this.loadBudgets();
  }

  loadDepartments(): void {
    this.deptService.getDepartments({ limit: 50 }).subscribe({
      next: (res) => (this.departments = res.data),
    });
  }

  loadBudgets(): void {
    this.loading = true;
    this.budgetService
      .getBudgets({
        financialYear: '2024-2025',
        search: this.searchQuery || undefined,
        departmentId: this.selectedDept || undefined,
        category: this.selectedCategory || undefined,
        status: this.selectedStatus || undefined,
        page: this.currentPage,
        limit: 15,
      })
      .subscribe({
        next: (res) => {
          this.budgets = res.data;
          this.pagination = res.pagination;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedDept = '';
    this.selectedCategory = '';
    this.selectedStatus = '';
    this.currentPage = 1;
    this.loadBudgets();
  }

  changePage(page: number): void {
    this.currentPage = page;
    this.loadBudgets();
  }

  getDeptCode(dept: any): string {
    if (!dept) return 'N/A';
    return typeof dept === 'object' ? dept.code || dept.name : 'DEPT';
  }

  openCreateModal(): void {
    this.modalError = '';
    this.newBudget = {
      title: '',
      departmentId: this.departments[0]?._id || '',
      category: 'INFRASTRUCTURE',
      allocatedAmount: null,
      financialYear: '2024-2025',
      allocationDate: new Date().toISOString().split('T')[0],
      description: '',
    };
    this.showCreateModal = true;
  }

  submitCreateBudget(): void {
    if (!this.newBudget.title || !this.newBudget.departmentId || !this.newBudget.allocatedAmount) {
      this.modalError = 'Please fill in all required fields';
      return;
    }

    this.submitting = true;
    this.modalError = '';

    this.budgetService.createBudget(this.newBudget).subscribe({
      next: () => {
        this.submitting = false;
        this.showCreateModal = false;
        this.loadBudgets();
      },
      error: (err) => {
        this.submitting = false;
        this.modalError = err.error?.message || 'Failed to create budget allocation';
      },
    });
  }
}
