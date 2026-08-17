import { Component, inject, OnInit, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { DashboardService } from '../../core/services/dashboard.service';
import { AuthService } from '../../core/services/auth.service';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ProgressBarComponent } from '../../shared/components/progress-bar/progress-bar.component';
import { AlertBadgeComponent } from '../../shared/components/alert-badge/alert-badge.component';
import { CurrencyInrPipe } from '../../shared/pipes/currency-inr.pipe';
import {
  DashboardSummary,
  DepartmentUtilization,
  MonthlyExpenditure,
  CategoryDistribution,
  Alert,
} from '../../core/models/models';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    KpiCardComponent,
    ProgressBarComponent,
    AlertBadgeComponent,
    CurrencyInrPipe,
  ],
  template: `
    <div class="dashboard-page">
      <!-- Page Header -->
      <div class="flex justify-between items-center" style="margin-bottom: 20px;">
        <div>
          <h1 class="text-2xl font-bold">Executive Financial Command Center</h1>
          <p class="text-xs text-muted" style="margin-top: 2px;">
            Centralized public budget allocation, real-time expenditure tracking, and rule-based anomaly monitoring.
          </p>
        </div>
        <div class="flex items-center gap-3">
          <span class="badge badge-green">● SYSTEM OPERATIONAL</span>
          <a routerLink="/alerts" class="btn btn-secondary btn-sm">View All Alerts</a>
          <a *ngIf="canManageBudgets" routerLink="/budgets" class="btn btn-primary btn-sm">+ Allocate Budget</a>
        </div>
      </div>

      <!-- Financial Year Progress Banner -->
      <div class="card" style="padding: 14px 20px; margin-bottom: 20px; background: var(--bg-surface);">
        <div class="flex justify-between items-center" style="margin-bottom: 8px;">
          <div class="flex items-center gap-2">
            <span class="font-semibold text-xs text-secondary">FINANCIAL YEAR 2024-2025 ELAPSED:</span>
            <span class="font-bold text-xs text-primary">{{ summary?.fyProgress || 0 }}%</span>
          </div>
          <div class="text-xs text-muted">April 1, 2024 → March 31, 2025</div>
        </div>
        <app-progress-bar [percentage]="summary?.fyProgress || 0" [showLabel]="false" [height]="4"></app-progress-bar>
      </div>

      <!-- 8 KPI Cards Grid -->
      <div class="kpi-grid" style="margin-bottom: 24px;">
        <app-kpi-card
          label="Total Allocation"
          [value]="(summary?.totalAllocated || 0) | currencyInr:'short'"
          subtitle="Annual Approved FY 24-25"
          color="blue"
          icon="🏛️"
        ></app-kpi-card>

        <app-kpi-card
          label="Total Expenditure"
          [value]="(summary?.totalUtilized || 0) | currencyInr:'short'"
          subtitle="Disbursed & Approved"
          color="purple"
          icon="💳"
        ></app-kpi-card>

        <app-kpi-card
          label="Remaining Balance"
          [value]="(summary?.totalRemaining || 0) | currencyInr:'short'"
          subtitle="Available for allocation"
          color="green"
          icon="💰"
        ></app-kpi-card>

        <app-kpi-card
          label="Overall Utilization"
          [value]="(summary?.utilizationPct || 0) + '%'"
          [subtitle]="'Pace vs ' + (summary?.fyProgress || 0) + '% FY elapsed'"
          [color]="(summary?.utilizationPct || 0) > 85 ? 'amber' : 'blue'"
          icon="📈"
        ></app-kpi-card>

        <app-kpi-card
          label="Monitored Departments"
          [value]="summary?.totalDepartments || 0"
          subtitle="State ministries"
          color="blue"
          icon="🏢"
        ></app-kpi-card>

        <app-kpi-card
          label="Active Budgets"
          [value]="summary?.activeBudgets || 0"
          subtitle="Provisioned heads"
          color="blue"
          icon="📋"
        ></app-kpi-card>

        <app-kpi-card
          label="Active Alerts"
          [value]="summary?.activeAlerts || 0"
          [subtitle]="(summary?.criticalAlerts || 0) + ' Critical requiring action'"
          [color]="(summary?.criticalAlerts || 0) > 0 ? 'red' : 'amber'"
          icon="🚨"
        ></app-kpi-card>

        <app-kpi-card
          label="Under-utilized Heads"
          [value]="summary?.underUtilizedBudgets || 0"
          subtitle="Below 40% threshold"
          color="amber"
          icon="⚠️"
        ></app-kpi-card>
      </div>

      <!-- Main Visualizations Grid -->
      <div class="content-grid" style="margin-bottom: 24px;">
        <!-- Department-wise Utilization Bar Chart -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="text-sm font-bold">Department Budget Utilization</h2>
              <span class="text-xs text-muted">Approved Allocation vs Actual Expenditure</span>
            </div>
            <span class="badge badge-blue">7 DEPARTMENTS</span>
          </div>
          <div class="card-body">
            <div style="position: relative; height: 280px; width: 100%;">
              <canvas #deptChart></canvas>
            </div>
          </div>
        </div>

        <!-- Monthly Expenditure Trend Line Chart -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="text-sm font-bold">Monthly Expenditure Trend</h2>
              <span class="text-xs text-muted">FY 2024-2025 Month-by-Month Spending Pace</span>
            </div>
            <span class="badge badge-green">REAL-TIME</span>
          </div>
          <div class="card-body">
            <div style="position: relative; height: 280px; width: 100%;">
              <canvas #trendChart></canvas>
            </div>
          </div>
        </div>
      </div>

      <!-- Second Grid: Category Distribution & Live Monitoring Alerts -->
      <div class="content-grid" style="margin-bottom: 24px;">
        <!-- Budget Allocation Category Distribution -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="text-sm font-bold">Budget Distribution by Category</h2>
              <span class="text-xs text-muted">Major public expenditure classifications</span>
            </div>
          </div>
          <div class="card-body flex items-center justify-between">
            <div style="position: relative; height: 240px; width: 50%;">
              <canvas #categoryChart></canvas>
            </div>
            <div style="width: 45%;" class="flex flex-col gap-2">
              <div *ngFor="let cat of categoryData" class="flex justify-between items-center text-xs">
                <span class="text-secondary truncate">{{ cat._id.replace('_', ' ') }}</span>
                <span class="font-semibold text-primary">{{ cat.totalAllocated | currencyInr:'short' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- High & Critical Monitoring Alerts Feed -->
        <div class="card">
          <div class="card-header">
            <div class="flex items-center gap-2">
              <span class="font-bold text-sm">Financial Monitoring & Alerts</span>
              <span class="badge badge-red" *ngIf="recentAlerts.length > 0">{{ recentAlerts.length }} ACTIVE</span>
            </div>
            <a routerLink="/alerts" class="text-xs text-blue">View All →</a>
          </div>
          <div class="card-body" style="padding: 12px;">
            <div *ngIf="recentAlerts.length === 0" class="text-center text-muted py-8 text-xs">
              No active monitoring alerts. All budgets operating within configured thresholds.
            </div>
            <div *ngFor="let alert of recentAlerts" class="alert-panel" [ngClass]="getAlertClass(alert.severity)">
              <div style="font-size: 16px;">
                {{ alert.severity === 'CRITICAL' ? '🔴' : (alert.severity === 'HIGH' ? '🟠' : '🔵') }}
              </div>
              <div class="flex flex-col gap-1 w-full">
                <div class="flex justify-between items-center">
                  <span class="font-semibold text-xs text-primary">{{ alert.departmentId.name }}</span>
                  <app-alert-badge [severity]="alert.severity"></app-alert-badge>
                </div>
                <div class="text-xs text-secondary">{{ alert.message }}</div>
                <div class="flex justify-between items-center text-xs text-muted" style="font-size: 10px; margin-top: 4px;">
                  <span>Type: {{ alert.type.replace('_', ' ') }}</span>
                  <span>{{ alert.createdAt | date:'short' }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Department Matrix Performance Table -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="text-sm font-bold">Department Budget Utilization Matrix</h2>
            <span class="text-xs text-muted">Complete breakdown of allocations, utilization, and risk status</span>
          </div>
          <a routerLink="/departments" class="btn btn-secondary btn-sm">Manage Departments</a>
        </div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Code</th>
                <th>Allocated Budget</th>
                <th>Utilized Amount</th>
                <th>Remaining</th>
                <th>Utilization %</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let dept of departmentData">
                <td class="font-semibold">{{ dept.departmentName }}</td>
                <td><span class="badge badge-gray">{{ dept.departmentCode }}</span></td>
                <td class="font-medium">{{ dept.totalAllocated | currencyInr }}</td>
                <td class="font-medium">{{ dept.totalUtilized | currencyInr }}</td>
                <td class="font-medium text-green">{{ dept.remainingAmount | currencyInr }}</td>
                <td style="min-width: 140px;">
                  <app-progress-bar [percentage]="dept.utilizationPct"></app-progress-bar>
                </td>
                <td>
                  <span *ngIf="dept.utilizationPct >= 95" class="badge badge-red">CRITICAL</span>
                  <span *ngIf="dept.utilizationPct >= 85 && dept.utilizationPct < 95" class="badge badge-amber">HIGH RISK</span>
                  <span *ngIf="dept.utilizationPct >= 70 && dept.utilizationPct < 85" class="badge badge-blue">WARNING</span>
                  <span *ngIf="dept.utilizationPct >= 40 && dept.utilizationPct < 70" class="badge badge-green">OPTIMAL</span>
                  <span *ngIf="dept.utilizationPct < 40" class="badge badge-amber">UNDER-UTILIZED</span>
                </td>
                <td>
                  <a [routerLink]="['/departments', dept.departmentId]" class="btn btn-ghost btn-sm">Details →</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit, AfterViewInit {
  private dashboardService = inject(DashboardService);
  private auth = inject(AuthService);

  @ViewChild('deptChart') deptChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('trendChart') trendChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('categoryChart') categoryChartRef!: ElementRef<HTMLCanvasElement>;

  summary: DashboardSummary | null = null;
  departmentData: DepartmentUtilization[] = [];
  monthlyData: MonthlyExpenditure[] = [];
  categoryData: CategoryDistribution[] = [];
  recentAlerts: Alert[] = [];

  private deptChartInstance?: Chart;
  private trendChartInstance?: Chart;
  private categoryChartInstance?: Chart;

  get canManageBudgets(): boolean {
    return this.auth.hasRole('ADMIN', 'FINANCE_OFFICER');
  }

  ngOnInit(): void {
    this.loadData();
  }

  ngAfterViewInit(): void {
    // Charts will be rendered after data is loaded
  }

  loadData(): void {
    this.dashboardService.getSummary().subscribe({
      next: (res) => (this.summary = res.data),
    });

    this.dashboardService.getDepartmentUtilization().subscribe({
      next: (res) => {
        this.departmentData = res.data;
        this.renderDeptChart();
      },
    });

    this.dashboardService.getMonthlyExpenditure().subscribe({
      next: (res) => {
        this.monthlyData = res.data;
        this.renderTrendChart();
      },
    });

    this.dashboardService.getCategoryDistribution().subscribe({
      next: (res) => {
        this.categoryData = res.data;
        this.renderCategoryChart();
      },
    });

    this.dashboardService.getRecentAlerts().subscribe({
      next: (res) => (this.recentAlerts = res.data),
    });
  }

  renderDeptChart(): void {
    if (!this.deptChartRef?.nativeElement || !this.departmentData.length) return;
    if (this.deptChartInstance) this.deptChartInstance.destroy();

    const ctx = this.deptChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const labels = this.departmentData.map((d) => d.departmentCode);
    const allocated = this.departmentData.map((d) => d.totalAllocated / 10000000); // in Cr
    const utilized = this.departmentData.map((d) => d.totalUtilized / 10000000); // in Cr

    this.deptChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Allocated (₹ Cr)',
            data: allocated,
            backgroundColor: '#1E2F4A',
            borderColor: '#3B82F6',
            borderWidth: 1,
            borderRadius: 4,
          },
          {
            label: 'Utilized (₹ Cr)',
            data: utilized,
            backgroundColor: '#10D97E',
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: '#8B9BBE', font: { size: 11, family: 'Inter' } },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ₹${(ctx.parsed?.y ?? 0).toFixed(2)} Cr`,
            },
          },
        },
        scales: {
          x: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { color: '#8B9BBE', font: { size: 10 } },
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: {
              color: '#8B9BBE',
              font: { size: 10 },
              callback: (v) => `₹${v} Cr`,
            },
          },
        },
      },
    });
  }

  renderTrendChart(): void {
    if (!this.trendChartRef?.nativeElement || !this.monthlyData.length) return;
    if (this.trendChartInstance) this.trendChartInstance.destroy();

    const ctx = this.trendChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const monthNames = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
    const labels = this.monthlyData.map((d) => monthNames[(d.month - 4 + 12) % 12] || `M${d.month}`);
    const amounts = this.monthlyData.map((d) => d.amount / 10000000); // in Cr

    this.trendChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Monthly Expenditure (₹ Cr)',
            data: amounts,
            borderColor: '#3B82F6',
            backgroundColor: 'rgba(59, 130, 246, 0.12)',
            fill: true,
            tension: 0.35,
            pointBackgroundColor: '#3B82F6',
            pointRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `Disbursed: ₹${(ctx.parsed?.y ?? 0).toFixed(2)} Cr`,
            },
          },
        },
        scales: {
          x: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { color: '#8B9BBE', font: { size: 10 } },
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: {
              color: '#8B9BBE',
              font: { size: 10 },
              callback: (v) => `₹${v} Cr`,
            },
          },
        },
      },
    });
  }

  renderCategoryChart(): void {
    if (!this.categoryChartRef?.nativeElement || !this.categoryData.length) return;
    if (this.categoryChartInstance) this.categoryChartInstance.destroy();

    const ctx = this.categoryChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const labels = this.categoryData.map((c) => c._id.replace('_', ' '));
    const amounts = this.categoryData.map((c) => c.totalAllocated / 10000000);

    this.categoryChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: amounts,
            backgroundColor: ['#3B82F6', '#10D97E', '#F5A623', '#8B5CF6', '#F04438', '#06B6D4'],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.label}: ₹${ctx.parsed.toFixed(2)} Cr`,
            },
          },
        },
        cutout: '70%',
      },
    });
  }

  getAlertClass(severity: string): string {
    if (severity === 'CRITICAL') return 'alert-critical';
    if (severity === 'HIGH') return 'alert-high';
    if (severity === 'MEDIUM') return 'alert-medium';
    return 'alert-low';
  }
}
