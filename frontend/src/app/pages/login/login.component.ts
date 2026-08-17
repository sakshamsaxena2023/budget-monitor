import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-wrapper">
      <div class="login-container">
        <!-- Logo and Header -->
        <div class="login-header">
          <div class="login-logo-mark">⚡</div>
          <h1 style="font-size: 20px; font-weight: 700; margin-top: 12px; letter-spacing: -0.02em;">
            AI-Based Budget Utilization Monitoring System
          </h1>
          <p class="text-xs text-muted" style="margin-top: 4px;">
            National Government Financial Intelligence & Monitoring Platform
          </p>
        </div>

        <!-- Login Card -->
        <div class="card card-elevated" style="margin-top: 24px; padding: 24px;">
          <form (ngSubmit)="onSubmit()">
            <!-- Error Alert -->
            <div *ngIf="errorMessage" class="alert-panel alert-critical" style="margin-bottom: 16px;">
              <span>⚠️</span>
              <span>{{ errorMessage }}</span>
            </div>

            <div class="form-group">
              <label class="form-label">Official Email Address</label>
              <input
                type="email"
                class="form-input"
                [(ngModel)]="email"
                name="email"
                required
                placeholder="officer@budgetmonitor.gov.in"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Security Password</label>
              <input
                type="password"
                class="form-input"
                [(ngModel)]="password"
                name="password"
                required
                placeholder="••••••••••••"
              />
            </div>

            <button
              type="submit"
              class="btn btn-primary w-full"
              style="padding: 10px; margin-top: 8px;"
              [disabled]="loading"
            >
              <span *ngIf="loading">Authenticating...</span>
              <span *ngIf="!loading">Sign In to Command Center</span>
            </button>
          </form>

          <div class="divider"></div>

          <!-- One-Click Quick Role Switcher / Demo Logins -->
          <div>
            <div class="text-xs font-semibold text-muted" style="margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.08em;">
              Quick Demo Access (One-Click Sign In)
            </div>
            <div class="flex flex-col gap-2">
              <button class="demo-btn admin" (click)="quickLogin('admin@budgetmonitor.gov.in', 'Admin@1234')">
                <div class="flex justify-between items-center w-full">
                  <div class="flex flex-col text-left">
                    <span class="font-semibold text-xs text-primary">Administrator (Super Admin)</span>
                    <span class="text-muted" style="font-size: 10px;">admin&#64;budgetmonitor.gov.in</span>
                  </div>
                  <span class="badge badge-purple">FULL ACCESS</span>
                </div>
              </button>

              <button class="demo-btn finance" (click)="quickLogin('finance@budgetmonitor.gov.in', 'Finance@1234')">
                <div class="flex justify-between items-center w-full">
                  <div class="flex flex-col text-left">
                    <span class="font-semibold text-xs text-primary">Finance Officer</span>
                    <span class="text-muted" style="font-size: 10px;">finance&#64;budgetmonitor.gov.in</span>
                  </div>
                  <span class="badge badge-blue">ALLOCATIONS & APPROVALS</span>
                </div>
              </button>

              <button class="demo-btn dept" (click)="quickLogin('head.pid@budgetmonitor.gov.in', 'Dept@1234')">
                <div class="flex justify-between items-center w-full">
                  <div class="flex flex-col text-left">
                    <span class="font-semibold text-xs text-primary">Department Head (PID)</span>
                    <span class="text-muted" style="font-size: 10px;">head.pid&#64;budgetmonitor.gov.in</span>
                  </div>
                  <span class="badge badge-green">DEPARTMENT SCOPE</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        <!-- Compliance Footer -->
        <div class="text-center text-xs text-muted" style="margin-top: 24px;">
          MEAN Stack Architecture • Angular 17 • Node.js • Express • MongoDB<br />
          Official State Public Governance Demonstration
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      min-height: 100vh;
      background: radial-gradient(circle at 50% 20%, #111D33 0%, var(--bg-base) 70%);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .login-container {
      width: 100%;
      max-width: 440px;
    }
    .login-header {
      text-align: center;
    }
    .login-logo-mark {
      width: 44px;
      height: 44px;
      background: linear-gradient(135deg, var(--blue-muted), var(--purple-bright));
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      box-shadow: 0 4px 14px rgba(59, 130, 246, 0.4);
    }
    .demo-btn {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: 6px;
      padding: 8px 12px;
      cursor: pointer;
      transition: all 0.15s ease;
      font-family: inherit;
      width: 100%;
    }
    .demo-btn:hover {
      background: var(--bg-hover);
      border-color: var(--blue-muted);
    }
  `],
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = false;
  errorMessage = '';

  onSubmit(): void {
    if (!this.email || !this.password) {
      this.errorMessage = 'Please enter both email and password';
      return;
    }
    this.executeLogin(this.email, this.password);
  }

  quickLogin(email: string, pass: string): void {
    this.email = email;
    this.password = pass;
    this.executeLogin(email, pass);
  }

  private executeLogin(email: string, pass: string): void {
    this.loading = true;
    this.errorMessage = '';
    this.auth.login({ email, password: pass }).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.router.navigate(['/dashboard']);
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'Authentication failed. Please check credentials.';
      },
    });
  }
}
