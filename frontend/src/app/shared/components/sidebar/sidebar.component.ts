import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  adminOnly?: boolean;
  financeOrAdmin?: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <aside class="sidebar">
      <!-- Logo Branding -->
      <div class="sidebar-logo">
        <div class="sidebar-logo-mark">⚡</div>
        <div class="flex flex-col">
          <span style="font-weight: 700; font-size: 13px; letter-spacing: -0.01em;">BUDGETIQ</span>
          <span style="font-size: 9px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.1em;">
            FINANCIAL MONITOR
          </span>
        </div>
      </div>

      <!-- Navigation Sections -->
      <div class="sidebar-section-label">OVERVIEW</div>
      <a routerLink="/dashboard" routerLinkActive="active" class="sidebar-item">
        <span class="nav-icon">📊</span>
        <span>Dashboard</span>
      </a>
      <a routerLink="/alerts" routerLinkActive="active" class="sidebar-item">
        <span class="nav-icon">🚨</span>
        <span>Monitoring & Alerts</span>
      </a>

      <div class="sidebar-section-label">FINANCIAL MANAGEMENT</div>
      <a routerLink="/budgets" routerLinkActive="active" class="sidebar-item">
        <span class="nav-icon">💰</span>
        <span>Budget Allocations</span>
      </a>
      <a routerLink="/expenditures" routerLinkActive="active" class="sidebar-item">
        <span class="nav-icon">📝</span>
        <span>Expenditures</span>
      </a>
      <a routerLink="/departments" routerLinkActive="active" class="sidebar-item">
        <span class="nav-icon">🏛️</span>
        <span>Departments</span>
      </a>

      <div class="sidebar-section-label">INTELLIGENCE & GOVERNANCE</div>
      <a routerLink="/reports" routerLinkActive="active" class="sidebar-item">
        <span class="nav-icon">📑</span>
        <span>Official Reports</span>
      </a>
      <a *ngIf="canViewAudit" routerLink="/audit-logs" routerLinkActive="active" class="sidebar-item">
        <span class="nav-icon">🛡️</span>
        <span>Audit Trail</span>
      </a>

      <div *ngIf="isAdmin" class="sidebar-section-label">SYSTEM ADMINISTRATION</div>
      <a *ngIf="isAdmin" routerLink="/admin" routerLinkActive="active" class="sidebar-item">
        <span class="nav-icon">⚙️</span>
        <span>Admin Control</span>
      </a>

      <!-- Stack Tag in Sidebar Footer -->
      <div class="sidebar-footer">
        <div class="stack-badge">
          <span class="stack-dot"></span>
          <span>MEAN STACK ARCHITECTURE</span>
        </div>
        <div class="text-xs text-muted" style="font-size: 10px; margin-top: 4px;">
          Angular 17 • Express • MongoDB
        </div>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar-footer {
      margin-top: auto;
      padding: 16px;
      border-top: 1px solid var(--sidebar-border);
      position: sticky;
      bottom: 0;
      background: var(--sidebar-bg);
    }
    .stack-badge {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 9px;
      font-weight: 700;
      color: var(--green-bright);
      letter-spacing: 0.08em;
    }
    .stack-dot {
      width: 6px;
      height: 6px;
      background: var(--green-bright);
      border-radius: 50%;
      box-shadow: 0 0 8px rgba(16, 217, 126, 0.6);
    }
  `],
})
export class SidebarComponent {
  private auth = inject(AuthService);

  get isAdmin(): boolean {
    return this.auth.hasRole('ADMIN');
  }

  get canViewAudit(): boolean {
    return this.auth.hasRole('ADMIN', 'FINANCE_OFFICER');
  }
}
