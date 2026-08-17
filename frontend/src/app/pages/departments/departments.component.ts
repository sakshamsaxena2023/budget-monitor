import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DepartmentService } from '../../core/services/department.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { AuthService } from '../../core/services/auth.service';
import { ProgressBarComponent } from '../../shared/components/progress-bar/progress-bar.component';
import { CurrencyInrPipe } from '../../shared/pipes/currency-inr.pipe';
import { Department, DepartmentUtilization } from '../../core/models/models';

@Component({
  selector: 'app-departments',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ProgressBarComponent, CurrencyInrPipe],
  template: `
    <div class="departments-page">
      <!-- Header -->
      <div class="flex justify-between items-center" style="margin-bottom: 20px;">
        <div>
          <h1 class="text-2xl font-bold">Government Departments</h1>
          <p class="text-xs text-muted" style="margin-top: 2px;">
            State ministerial departments, annual sanctioned allocations, officer in charge, and utilization metrics.
          </p>
        </div>
        <button *ngIf="isAdmin" class="btn btn-primary btn-sm" (click)="openCreateModal()">
          + Add Department
        </button>
      </div>

      <!-- Department Cards Grid -->
      <div class="content-grid-3" style="margin-bottom: 24px;">
        <div *ngFor="let dept of departments" class="card" style="padding: 20px;">
          <div class="flex justify-between items-start" style="margin-bottom: 12px;">
            <div class="flex flex-col">
              <span class="badge badge-gray" style="align-self: flex-start; margin-bottom: 6px;">{{ dept.code }}</span>
              <h3 class="font-bold text-md text-primary">{{ dept.name }}</h3>
            </div>
            <span *ngIf="dept.isActive" class="badge badge-green">ACTIVE</span>
            <span *ngIf="!dept.isActive" class="badge badge-red">INACTIVE</span>
          </div>

          <p class="text-xs text-muted" style="margin-bottom: 14px; min-height: 36px;">
            {{ dept.description || 'Public service infrastructure and administrative governance.' }}
          </p>

          <div class="flex flex-col gap-2" style="margin-bottom: 16px;">
            <div class="flex justify-between text-xs">
              <span class="text-muted">Head Officer:</span>
              <span class="font-semibold text-primary">{{ dept.headOfficerName || 'Not Assigned' }}</span>
            </div>
            <div class="flex justify-between text-xs">
              <span class="text-muted">Annual Allocation:</span>
              <span class="font-bold text-primary">{{ dept.annualAllocation | currencyInr }}</span>
            </div>
          </div>

          <!-- Utilization Gauge for this Dept -->
          <div style="margin-bottom: 14px;">
            <app-progress-bar
              [percentage]="getDeptUtilization(dept._id)"
              [label]="'Budget Utilization'"
            ></app-progress-bar>
          </div>

          <div class="flex justify-between items-center" style="margin-top: auto; pt-2;">
            <a [routerLink]="['/departments', dept._id]" class="btn btn-secondary btn-sm w-full">
              Department Profile & Budgets →
            </a>
          </div>
        </div>
      </div>

      <!-- Create Department Modal -->
      <div *ngIf="showCreateModal" class="modal-backdrop">
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="font-bold text-md">Add New Government Department</h3>
            <button class="btn btn-ghost btn-sm" (click)="showCreateModal = false">✕</button>
          </div>
          <div class="modal-body">
            <div *ngIf="modalError" class="alert-panel alert-critical">
              <span>⚠️</span>
              <span>{{ modalError }}</span>
            </div>

            <div class="form-group">
              <label class="form-label">Department Official Name</label>
              <input type="text" class="form-input" [(ngModel)]="newDept.name" placeholder="e.g. Energy & Power Department" />
            </div>

            <div class="form-group">
              <label class="form-label">Department Code</label>
              <input type="text" class="form-input" [(ngModel)]="newDept.code" placeholder="e.g. EPD" />
            </div>

            <div class="form-group">
              <label class="form-label">Head Officer Name / Principal Secretary</label>
              <input type="text" class="form-input" [(ngModel)]="newDept.headOfficerName" placeholder="Shri ..." />
            </div>

            <div class="form-group">
              <label class="form-label">Annual Sanctioned Allocation (₹)</label>
              <input type="number" class="form-input" [(ngModel)]="newDept.annualAllocation" placeholder="450000000" />
            </div>

            <div class="form-group">
              <label class="form-label">Department Description</label>
              <textarea class="form-input" rows="3" [(ngModel)]="newDept.description" placeholder="Department mandate and key public services..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showCreateModal = false">Cancel</button>
            <button class="btn btn-primary" [disabled]="submitting" (click)="submitCreateDept()">
              {{ submitting ? 'Adding...' : 'Add Department' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DepartmentsComponent implements OnInit {
  private deptService = inject(DepartmentService);
  private dashboardService = inject(DashboardService);
  private auth = inject(AuthService);

  departments: Department[] = [];
  utilizationData: Record<string, number> = {};
  showCreateModal = false;
  submitting = false;
  modalError = '';

  newDept: any = {
    name: '',
    code: '',
    headOfficerName: '',
    annualAllocation: null,
    description: '',
    isActive: true,
  };

  get isAdmin(): boolean {
    return this.auth.hasRole('ADMIN');
  }

  ngOnInit(): void {
    this.loadDepartments();
  }

  loadDepartments(): void {
    this.deptService.getDepartments({ limit: 50 }).subscribe({
      next: (res) => {
        this.departments = res.data;
        this.loadUtilization();
      },
    });
  }

  loadUtilization(): void {
    this.dashboardService.getDepartmentUtilization().subscribe({
      next: (res) => {
        res.data.forEach((d) => {
          this.utilizationData[d.departmentId] = d.utilizationPct;
        });
      },
    });
  }

  getDeptUtilization(deptId: string): number {
    return this.utilizationData[deptId] || 0;
  }

  openCreateModal(): void {
    this.modalError = '';
    this.newDept = {
      name: '',
      code: '',
      headOfficerName: '',
      annualAllocation: null,
      description: '',
      isActive: true,
    };
    this.showCreateModal = true;
  }

  submitCreateDept(): void {
    if (!this.newDept.name || !this.newDept.code || !this.newDept.annualAllocation) {
      this.modalError = 'Please fill in Department Name, Code, and Annual Allocation';
      return;
    }

    this.submitting = true;
    this.deptService.createDepartment(this.newDept).subscribe({
      next: () => {
        this.submitting = false;
        this.showCreateModal = false;
        this.loadDepartments();
      },
      error: (err) => {
        this.submitting = false;
        this.modalError = err.error?.message || 'Failed to create department';
      },
    });
  }
}
