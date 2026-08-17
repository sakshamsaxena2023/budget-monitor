import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { AlertService } from '../../../core/services/alert.service';
import { User } from '../../../core/models/models';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <header class="topnav">
      <div class="flex items-center gap-3">
        <span class="badge badge-blue">FY 2024-2025</span>
        <span class="text-xs text-muted">Government Financial Command Center</span>
      </div>

      <div style="margin-left: auto;" class="flex items-center gap-4">
        <!-- Live System Clock -->
        <div class="text-xs mono text-muted flex items-center gap-2">
          <span style="display:inline-block; width:6px; height:6px; background:var(--green-bright); border-radius:50%;"></span>
          {{ currentTime }}
        </div>

        <!-- Alert Notification Indicator -->
        <a routerLink="/alerts" class="btn btn-ghost btn-sm relative" title="Active Monitoring Alerts">
          <span>🔔</span>
          <span *ngIf="activeAlertCount > 0" class="alert-count-bubble">
            {{ activeAlertCount }}
          </span>
        </a>

        <!-- User Profile Pill -->
        <div class="flex items-center gap-2" *ngIf="user">
          <div class="user-avatar">{{ userInitials }}</div>
          <div class="flex flex-col text-xs">
            <span class="text-primary font-medium">{{ user.fullName }}</span>
            <span class="text-muted" style="font-size: 10px;">{{ roleDisplay }}</span>
          </div>
        </div>

        <!-- Logout Button -->
        <button class="btn btn-secondary btn-sm" (click)="logout()">
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  `,
  styles: [`
    .user-avatar {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      background: var(--sidebar-active-border);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
    }
    .alert-count-bubble {
      position: absolute;
      top: -4px;
      right: -4px;
      background: var(--red-bright);
      color: #fff;
      font-size: 9px;
      font-weight: 700;
      padding: 1px 4px;
      border-radius: 999px;
      min-width: 14px;
      text-align: center;
    }
  `],
})
export class NavbarComponent implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private alertService = inject(AlertService);

  user: User | null = null;
  currentTime: string = '';
  activeAlertCount: number = 0;
  private timer: any;

  ngOnInit(): void {
    this.auth.currentUser$.subscribe((u) => (this.user = u));
    this.updateTime();
    this.timer = setInterval(() => this.updateTime(), 1000);

    this.alertService.getAlerts({ status: 'ACTIVE', limit: 1 }).subscribe({
      next: (res) => {
        if (res.summary) {
          this.activeAlertCount = res.summary.active;
        }
      },
      error: () => {},
    });
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  updateTime(): void {
    const now = new Date();
    this.currentTime = now.toLocaleTimeString('en-IN', { hour12: false });
  }

  get userInitials(): string {
    if (!this.user?.fullName) return 'U';
    return this.user.fullName
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  get roleDisplay(): string {
    if (this.user?.role === 'ADMIN') return 'ADMINISTRATOR';
    if (this.user?.role === 'FINANCE_OFFICER') return 'FINANCE OFFICER';
    if (this.user?.role === 'DEPARTMENT_HEAD') return 'DEPT HEAD';
    return 'USER';
  }

  logout(): void {
    this.auth.logout();
  }
}
