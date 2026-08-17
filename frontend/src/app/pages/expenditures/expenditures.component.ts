import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ExpenditureService } from '../../core/services/expenditure.service';
import { BudgetService } from '../../core/services/budget.service';
import { DepartmentService } from '../../core/services/department.service';
import { AuthService } from '../../core/services/auth.service';
import { CurrencyInrPipe } from '../../shared/pipes/currency-inr.pipe';
import { Expenditure, Budget, Department, Pagination } from '../../core/models/models';

@Component({
  selector: 'app-expenditures',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, CurrencyInrPipe],
  template: `
    <div class="expenditures-page">
      <!-- Header -->
      <div class="flex justify-between items-center" style="margin-bottom: 20px;">
        <div>
          <h1 class="text-2xl font-bold">Expenditure Ledger</h1>
          <p class="text-xs text-muted" style="margin-top: 2px;">
            Record, verify, approve, and audit government financial transactions against sanctioned budgets.
          </p>
        </div>
        <button class="btn btn-primary btn-sm" (click)="openCreateModal()">
          + Record Expenditure
        </button>
      </div>

      <!-- Filter Controls -->
      <div class="card" style="padding: 16px; margin-bottom: 20px;">
        <div class="flex items-center gap-4" style="flex-wrap: wrap;">
          <div style="flex: 1; min-width: 200px;">
            <input
              type="text"
              class="form-input"
              placeholder="Search by Txn ID, description, vendor..."
              [(ngModel)]="searchQuery"
              (keyup.enter)="loadExpenditures()"
            />
          </div>

          <div style="min-width: 180px;">
            <select class="form-select" [(ngModel)]="selectedDept" (change)="loadExpenditures()">
              <option value="">All Departments</option>
              <option *ngFor="let d of departments" [value]="d._id">{{ d.name }} ({{ d.code }})</option>
            </select>
          </div>

          <div style="min-width: 140px;">
            <select class="form-select" [(ngModel)]="selectedStatus" (change)="loadExpenditures()">
              <option value="">All Statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending Review</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div style="min-width: 160px;">
            <select class="form-select" [(ngModel)]="selectedCategory" (change)="loadExpenditures()">
              <option value="">All Categories</option>
              <option value="CIVIL_WORKS">Civil Works & Construction</option>
              <option value="MEDICAL_EQUIPMENT">Medical Equipment</option>
              <option value="IT_INFRASTRUCTURE">IT Infrastructure</option>
              <option value="SALARIES">Staff Salaries</option>
              <option value="OPERATIONS">Operations & Maintenance</option>
            </select>
          </div>

          <button class="btn btn-secondary btn-sm" (click)="resetFilters()">Reset</button>
          <button class="btn btn-primary btn-sm" (click)="loadExpenditures()">Filter</button>
        </div>
      </div>

      <!-- Transaction Table -->
      <div class="card">
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Txn Reference</th>
                <th>Date</th>
                <th>Department</th>
                <th>Budget Head</th>
                <th>Category</th>
                <th>Vendor / Beneficiary</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="loading">
                <td colspan="9" class="text-center text-muted py-8">Loading expenditure ledger...</td>
              </tr>
              <tr *ngIf="!loading && expenditures.length === 0">
                <td colspan="9" class="text-center text-muted py-8">No expenditure transactions match criteria.</td>
              </tr>
              <tr *ngFor="let exp of expenditures" [style.background]="exp.isFlagged ? 'rgba(240, 68, 56, 0.05)' : ''">
                <td>
                  <div class="font-semibold text-primary mono text-xs">{{ exp.transactionId }}</div>
                  <div *ngIf="exp.isFlagged" class="badge badge-red" style="font-size: 8px; margin-top: 2px;">
                    FLAGGED ANOMALY
                  </div>
                </td>
                <td class="text-xs">{{ exp.date | date:'mediumDate' }}</td>
                <td><span class="badge badge-gray">{{ getDeptCode(exp.departmentId) }}</span></td>
                <td style="max-width: 180px;">
                  <div class="text-xs font-medium truncate" [title]="getBudgetTitle(exp.budgetId)">
                    {{ getBudgetTitle(exp.budgetId) }}
                  </div>
                </td>
                <td><span class="text-xs text-secondary">{{ exp.category.replace('_', ' ') }}</span></td>
                <td><span class="text-xs text-primary">{{ exp.vendorName || 'Government Treasury' }}</span></td>
                <td class="font-bold text-primary">{{ exp.amount | currencyInr }}</td>
                <td>
                  <span *ngIf="exp.status === 'APPROVED'" class="badge badge-green">APPROVED</span>
                  <span *ngIf="exp.status === 'PENDING'" class="badge badge-amber">PENDING</span>
                  <span *ngIf="exp.status === 'REJECTED'" class="badge badge-red">REJECTED</span>
                </td>
                <td>
                  <div class="flex items-center gap-2">
                    <!-- Approval Workflow Buttons (Finance/Admin) -->
                    <button
                      *ngIf="canApprove && exp.status === 'PENDING'"
                      class="btn btn-success btn-sm"
                      (click)="approveTransaction(exp._id)"
                      title="Approve & Disburse"
                    >
                      ✓ Approve
                    </button>
                    <button
                      *ngIf="canApprove && exp.status === 'PENDING'"
                      class="btn btn-danger btn-sm"
                      (click)="rejectTransaction(exp._id)"
                      title="Reject Transaction"
                    >
                      ✕ Reject
                    </button>
                    <span *ngIf="exp.status !== 'PENDING'" class="text-xs text-muted">Archived</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="card-header flex justify-between items-center" *ngIf="pagination">
          <span class="text-xs text-muted">
            Showing {{ ((pagination.page - 1) * pagination.limit) + 1 }} to
            {{ Math.min(pagination.page * pagination.limit, pagination.total) }} of {{ pagination.total }} transactions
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

      <!-- Record Expenditure Modal -->
      <div *ngIf="showCreateModal" class="modal-backdrop">
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="font-bold text-md">Record Expenditure Disbursement</h3>
            <button class="btn btn-ghost btn-sm" (click)="showCreateModal = false">✕</button>
          </div>
          <div class="modal-body">
            <div *ngIf="modalError" class="alert-panel alert-critical">
              <span>⚠️</span>
              <span>{{ modalError }}</span>
            </div>

            <div class="form-group">
              <label class="form-label">Department</label>
              <select class="form-select" [(ngModel)]="newExp.departmentId" (change)="onDeptChange()">
                <option value="">Select Department</option>
                <option *ngFor="let d of departments" [value]="d._id">{{ d.name }} ({{ d.code }})</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Charge Against Budget Head</label>
              <select class="form-select" [(ngModel)]="newExp.budgetId">
                <option value="">Select Budget Head</option>
                <option *ngFor="let b of deptBudgets" [value]="b._id">
                  {{ b.title }} (Balance: {{ (b.remainingAmount || (b.allocatedAmount - b.utilizedAmount)) | currencyInr }})
                </option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Disbursement Amount (₹)</label>
              <input type="number" class="form-input" [(ngModel)]="newExp.amount" placeholder="2500000" />
            </div>

            <div class="form-group">
              <label class="form-label">Expenditure Category</label>
              <select class="form-select" [(ngModel)]="newExp.category">
                <option value="CIVIL_WORKS">Civil Works & Construction</option>
                <option value="MEDICAL_EQUIPMENT">Medical Equipment & Supplies</option>
                <option value="IT_INFRASTRUCTURE">IT Infrastructure & Services</option>
                <option value="SALARIES">Staff Salaries & Allowances</option>
                <option value="OPERATIONS">Operations & Maintenance</option>
                <option value="TRAINING">Training & Capacity</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Vendor / Beneficiary Entity</label>
              <input type="text" class="form-input" [(ngModel)]="newExp.vendorName" placeholder="e.g. Larsen & Toubro Ltd" />
            </div>

            <div class="form-group">
              <label class="form-label">Transaction Date</label>
              <input type="date" class="form-input" [(ngModel)]="newExp.date" />
            </div>

            <div class="form-group">
              <label class="form-label">Sanction Description / Invoice Details</label>
              <textarea class="form-input" rows="3" [(ngModel)]="newExp.description" placeholder="Provide work order or contract details..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showCreateModal = false">Cancel</button>
            <button class="btn btn-primary" [disabled]="submitting" (click)="submitExpenditure()">
              {{ submitting ? 'Submitting...' : 'Submit Transaction' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ExpendituresComponent implements OnInit {
  private expService = inject(ExpenditureService);
  private budgetService = inject(BudgetService);
  private deptService = inject(DepartmentService);
  private auth = inject(AuthService);

  expenditures: Expenditure[] = [];
  departments: Department[] = [];
  deptBudgets: Budget[] = [];
  pagination: Pagination | null = null;
  loading = false;
  submitting = false;

  searchQuery = '';
  selectedDept = '';
  selectedStatus = '';
  selectedCategory = '';
  currentPage = 1;

  showCreateModal = false;
  modalError = '';
  newExp: any = {
    departmentId: '',
    budgetId: '',
    amount: null,
    category: 'CIVIL_WORKS',
    vendorName: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    financialYear: '2024-2025',
    paymentMethod: 'BANK_TRANSFER',
  };

  Math = Math;

  get canApprove(): boolean {
    return this.auth.hasRole('ADMIN', 'FINANCE_OFFICER');
  }

  ngOnInit(): void {
    this.loadDepartments();
    this.loadExpenditures();
  }

  loadDepartments(): void {
    this.deptService.getDepartments({ limit: 50 }).subscribe({
      next: (res) => (this.departments = res.data),
    });
  }

  loadExpenditures(): void {
    this.loading = true;
    this.expService
      .getExpenditures({
        financialYear: '2024-2025',
        search: this.searchQuery || undefined,
        departmentId: this.selectedDept || undefined,
        status: this.selectedStatus || undefined,
        category: this.selectedCategory || undefined,
        page: this.currentPage,
        limit: 15,
      })
      .subscribe({
        next: (res) => {
          this.expenditures = res.data;
          this.pagination = res.pagination;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedDept = '';
    this.selectedStatus = '';
    this.selectedCategory = '';
    this.currentPage = 1;
    this.loadExpenditures();
  }

  changePage(page: number): void {
    this.currentPage = page;
    this.loadExpenditures();
  }

  getDeptCode(dept: any): string {
    if (!dept) return 'N/A';
    return typeof dept === 'object' ? dept.code || dept.name : 'DEPT';
  }

  getBudgetTitle(budget: any): string {
    if (!budget) return 'Sanctioned Budget Head';
    return typeof deptTitle(budget) === 'string' ? budget.title || 'Sanctioned Head' : 'Sanctioned Head';
  }

  onDeptChange(): void {
    if (this.newExp.departmentId) {
      this.budgetService
        .getBudgets({ departmentId: this.newExp.departmentId, status: 'ACTIVE', limit: 50 })
        .subscribe({
          next: (res) => (this.deptBudgets = res.data),
        });
    } else {
      this.deptBudgets = [];
    }
  }

  openCreateModal(): void {
    this.modalError = '';
    this.newExp = {
      departmentId: this.departments[0]?._id || '',
      budgetId: '',
      amount: null,
      category: 'CIVIL_WORKS',
      vendorName: '',
      date: new Date().toISOString().split('T')[0],
      description: '',
      financialYear: '2024-2025',
      paymentMethod: 'BANK_TRANSFER',
    };
    this.onDeptChange();
    this.showCreateModal = true;
  }

  submitExpenditure(): void {
    if (!this.newExp.departmentId || !this.newExp.budgetId || !this.newExp.amount || !this.newExp.description) {
      this.modalError = 'Please fill in all required fields';
      return;
    }

    this.submitting = true;
    this.modalError = '';

    this.expService.createExpenditure(this.newExp).subscribe({
      next: () => {
        this.submitting = false;
        this.showCreateModal = false;
        this.loadExpenditures();
      },
      error: (err) => {
        this.submitting = false;
        this.modalError = err.error?.message || 'Failed to submit expenditure';
      },
    });
  }

  approveTransaction(id: string): void {
    this.expService.approveExpenditure(id).subscribe({
      next: () => this.loadExpenditures(),
    });
  }

  rejectTransaction(id: string): void {
    const reason = prompt('Please enter the reason for rejection:');
    if (reason) {
      this.expService.rejectExpenditure(id, reason).subscribe({
        next: () => this.loadExpenditures(),
      });
    }
  }
}

function deptTitle(b: any): string {
  return typeof b === 'object' ? b.title : 'Budget Head';
}
