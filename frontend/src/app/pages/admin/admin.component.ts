import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminService } from '../../core/services/admin.service';
import { DepartmentService } from '../../core/services/department.service';
import { User, ThresholdSettings, Department, UserRole } from '../../core/models/models';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="admin-page">
      <!-- Header -->
      <div class="flex justify-between items-center" style="margin-bottom: 20px;">
        <div>
          <h1 class="text-2xl font-bold">Admin Control Panel</h1>
          <p class="text-xs text-muted" style="margin-top: 2px;">
            System configuration, rule-based monitoring thresholds, and user access management.
          </p>
        </div>
        <button class="btn btn-primary btn-sm" (click)="openCreateUserModal()">
          + Provision User
        </button>
      </div>

      <!-- Configurable Threshold Settings Section -->
      <div class="card" style="padding: 20px; margin-bottom: 24px;">
        <div class="flex justify-between items-center" style="margin-bottom: 16px;">
          <div>
            <h2 class="text-sm font-bold">Rule-Based Monitoring Thresholds</h2>
            <span class="text-xs text-muted">Configurable parameters for automated financial anomaly & utilization detection</span>
          </div>
          <button class="btn btn-primary btn-sm" [disabled]="savingThresholds" (click)="saveThresholds()">
            {{ savingThresholds ? 'Saving...' : 'Save Configuration' }}
          </button>
        </div>

        <div *ngIf="thresholdSaveMsg" class="alert-panel alert-low" style="margin-bottom: 16px;">
          <span>✓</span>
          <span>{{ thresholdSaveMsg }}</span>
        </div>

        <div class="content-grid">
          <!-- Left Column -->
          <div class="flex flex-col gap-4">
            <div class="form-group" style="margin-bottom: 0;">
              <div class="flex justify-between items-center">
                <label class="form-label">Warning Utilization Threshold (%)</label>
                <span class="font-bold text-sm text-blue">{{ thresholds.warningThreshold }}%</span>
              </div>
              <input type="range" class="w-full" min="50" max="80" [(ngModel)]="thresholds.warningThreshold" />
              <span class="text-xs text-muted">Generates THRESHOLD_WARNING alert when budget crosses this percentage.</span>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <div class="flex justify-between items-center">
                <label class="form-label">High Risk Utilization Threshold (%)</label>
                <span class="font-bold text-sm text-amber">{{ thresholds.highThreshold }}%</span>
              </div>
              <input type="range" class="w-full" min="70" max="92" [(ngModel)]="thresholds.highThreshold" />
              <span class="text-xs text-muted">Triggers THRESHOLD_HIGH alert indicating elevated overspend risk.</span>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <div class="flex justify-between items-center">
                <label class="form-label">Critical Utilization Ceiling (%)</label>
                <span class="font-bold text-sm text-red">{{ thresholds.criticalThreshold }}%</span>
              </div>
              <input type="range" class="w-full" min="85" max="98" [(ngModel)]="thresholds.criticalThreshold" />
              <span class="text-xs text-muted">Triggers THRESHOLD_CRITICAL alert requiring executive intervention.</span>
            </div>
          </div>

          <!-- Right Column -->
          <div class="flex flex-col gap-4">
            <div class="form-group" style="margin-bottom: 0;">
              <div class="flex justify-between items-center">
                <label class="form-label">Under-Utilization Minimum (%)</label>
                <span class="font-bold text-sm text-amber">{{ thresholds.underUtilThreshold }}%</span>
              </div>
              <input type="range" class="w-full" min="20" max="60" [(ngModel)]="thresholds.underUtilThreshold" />
              <span class="text-xs text-muted">Minimum expected utilization when financial year time progress is exceeded.</span>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <div class="flex justify-between items-center">
                <label class="form-label">Under-Utilization Time Gate (% FY Elapsed)</label>
                <span class="font-bold text-sm text-primary">{{ thresholds.underUtilTimeThreshold }}%</span>
              </div>
              <input type="range" class="w-full" min="50" max="90" [(ngModel)]="thresholds.underUtilTimeThreshold" />
              <span class="text-xs text-muted">Evaluation fires only after this percentage of the financial year has passed.</span>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <div class="flex justify-between items-center">
                <label class="form-label">Spending Spike Multiplier</label>
                <span class="font-bold text-sm text-purple">{{ thresholds.spendingSpikeMultiplier }}x</span>
              </div>
              <input type="range" class="w-full" min="1.5" max="5.0" step="0.1" [(ngModel)]="thresholds.spendingSpikeMultiplier" />
              <span class="text-xs text-muted">Disbursements exceeding moving average by this factor trigger SPENDING_SPIKE alert.</span>
            </div>
          </div>
        </div>
      </div>

      <!-- User Administration Table -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="text-sm font-bold">Authorized Officers & Access Control (RBAC)</h2>
            <span class="text-xs text-muted">Manage system users, official designations, and department scopes</span>
          </div>
        </div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Officer Name</th>
                <th>Official Email</th>
                <th>Assigned Role</th>
                <th>Department Scope</th>
                <th>Designation</th>
                <th>Status</th>
                <th>Last Login</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let u of users">
                <td class="font-semibold text-primary">{{ u.fullName }}</td>
                <td class="text-xs text-secondary">{{ u.email }}</td>
                <td>
                  <span *ngIf="u.role === 'ADMIN'" class="badge badge-purple">ADMINISTRATOR</span>
                  <span *ngIf="u.role === 'FINANCE_OFFICER'" class="badge badge-blue">FINANCE OFFICER</span>
                  <span *ngIf="u.role === 'DEPARTMENT_HEAD'" class="badge badge-green">DEPT HEAD</span>
                </td>
                <td>
                  <span class="text-xs text-secondary">{{ getDeptName(u.departmentId) }}</span>
                </td>
                <td class="text-xs text-muted">{{ u.designation || 'State Official' }}</td>
                <td>
                  <span *ngIf="u.isActive" class="badge badge-green">ACTIVE</span>
                  <span *ngIf="!u.isActive" class="badge badge-red">DEACTIVATED</span>
                </td>
                <td class="text-xs text-muted">{{ u.lastLogin ? (u.lastLogin | date:'short') : 'Never' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Provision User Modal -->
      <div *ngIf="showCreateUserModal" class="modal-backdrop">
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="font-bold text-md">Provision New System User</h3>
            <button class="btn btn-ghost btn-sm" (click)="showCreateUserModal = false">✕</button>
          </div>
          <div class="modal-body">
            <div *ngIf="userModalError" class="alert-panel alert-critical">
              <span>⚠️</span>
              <span>{{ userModalError }}</span>
            </div>

            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input type="text" class="form-input" [(ngModel)]="newUser.fullName" placeholder="Shri / Smt / Dr ..." />
            </div>

            <div class="form-group">
              <label class="form-label">Official Email</label>
              <input type="email" class="form-input" [(ngModel)]="newUser.email" placeholder="officer@budgetmonitor.gov.in" />
            </div>

            <div class="form-group">
              <label class="form-label">Initial Password</label>
              <input type="password" class="form-input" [(ngModel)]="newUser.password" placeholder="Minimum 8 characters..." />
            </div>

            <div class="form-group">
              <label class="form-label">Role Assignment</label>
              <select class="form-select" [(ngModel)]="newUser.role">
                <option value="DEPARTMENT_HEAD">Department Head (Scoped to Department)</option>
                <option value="FINANCE_OFFICER">Finance Officer (Allocations & Approvals)</option>
                <option value="ADMIN">Administrator (Full System Control)</option>
              </select>
            </div>

            <div class="form-group" *ngIf="newUser.role === 'DEPARTMENT_HEAD'">
              <label class="form-label">Assign Department</label>
              <select class="form-select" [(ngModel)]="newUser.departmentId">
                <option value="">Select Department</option>
                <option *ngFor="let d of departments" [value]="d._id">{{ d.name }} ({{ d.code }})</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Official Designation</label>
              <input type="text" class="form-input" [(ngModel)]="newUser.designation" placeholder="e.g. Deputy Secretary" />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showCreateUserModal = false">Cancel</button>
            <button class="btn btn-primary" [disabled]="submittingUser" (click)="submitCreateUser()">
              {{ submittingUser ? 'Provisioning...' : 'Provision User' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AdminComponent implements OnInit {
  private adminService = inject(AdminService);
  private deptService = inject(DepartmentService);

  users: User[] = [];
  departments: Department[] = [];
  thresholds: ThresholdSettings = {
    key: 'GLOBAL',
    warningThreshold: 70,
    highThreshold: 85,
    criticalThreshold: 95,
    overBudgetThreshold: 100,
    underUtilThreshold: 40,
    underUtilTimeThreshold: 70,
    spendingSpikeMultiplier: 2.5,
  };

  savingThresholds = false;
  thresholdSaveMsg = '';

  showCreateUserModal = false;
  submittingUser = false;
  userModalError = '';
  newUser: any = {
    fullName: '',
    email: '',
    password: '',
    role: 'DEPARTMENT_HEAD',
    departmentId: '',
    designation: '',
  };

  ngOnInit(): void {
    this.loadThresholds();
    this.loadUsers();
    this.loadDepartments();
  }

  loadThresholds(): void {
    this.adminService.getThresholds().subscribe({
      next: (res) => {
        if (res.data) this.thresholds = res.data;
      },
    });
  }

  loadUsers(): void {
    this.adminService.getUsers({ limit: 50 }).subscribe({
      next: (res) => (this.users = res.data),
    });
  }

  loadDepartments(): void {
    this.deptService.getDepartments({ limit: 50 }).subscribe({
      next: (res) => (this.departments = res.data),
    });
  }

  saveThresholds(): void {
    this.savingThresholds = true;
    this.thresholdSaveMsg = '';
    this.adminService.updateThresholds(this.thresholds).subscribe({
      next: (res) => {
        this.savingThresholds = false;
        this.thresholds = res.data;
        this.thresholdSaveMsg = 'Thresholds updated successfully. Live monitoring rules will apply these new parameters immediately.';
      },
      error: () => (this.savingThresholds = false),
    });
  }

  getDeptName(dept: any): string {
    if (!dept) return 'All State Departments';
    return typeof dept === 'object' ? dept.name : 'Assigned Department';
  }

  openCreateUserModal(): void {
    this.userModalError = '';
    this.newUser = {
      fullName: '',
      email: '',
      password: '',
      role: 'DEPARTMENT_HEAD',
      departmentId: this.departments[0]?._id || '',
      designation: '',
    };
    this.showCreateUserModal = true;
  }

  submitCreateUser(): void {
    if (!this.newUser.fullName || !this.newUser.email || !this.newUser.password) {
      this.userModalError = 'Please fill in Name, Email, and Password';
      return;
    }

    this.submittingUser = true;
    this.adminService.createUser(this.newUser).subscribe({
      next: () => {
        this.submittingUser = false;
        this.showCreateUserModal = false;
        this.loadUsers();
      },
      error: (err) => {
        this.submittingUser = false;
        this.userModalError = err.error?.message || 'Failed to provision user';
      },
    });
  }
}
