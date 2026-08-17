import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService } from '../../core/services/report.service';
import { CurrencyInrPipe } from '../../shared/pipes/currency-inr.pipe';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyInrPipe],
  template: `
    <div class="reports-page">
      <!-- Header -->
      <div class="flex justify-between items-center" style="margin-bottom: 20px;">
        <div>
          <h1 class="text-2xl font-bold">Official Financial Intelligence Reports</h1>
          <p class="text-xs text-muted" style="margin-top: 2px;">
            Exportable audit-ready governance reports in CSV and JSON formats for state legislative oversight.
          </p>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-xs text-muted">Financial Year:</span>
          <select class="form-select" [(ngModel)]="selectedFY" style="width: 140px;" (change)="loadActiveReport()">
            <option value="2024-2025">FY 2024-2025</option>
            <option value="2023-2024">FY 2023-2024</option>
          </select>
        </div>
      </div>

      <!-- Report Type Cards Grid -->
      <div class="content-grid" style="margin-bottom: 24px;">
        <div
          class="card"
          [style.borderColor]="activeReportType === 'budget_utilization' ? 'var(--blue-bright)' : ''"
          style="padding: 20px; cursor: pointer;"
          (click)="selectReport('budget_utilization')"
        >
          <div class="flex justify-between items-start" style="margin-bottom: 10px;">
            <div class="flex items-center gap-2">
              <span style="font-size: 20px;">📊</span>
              <h3 class="font-bold text-md text-primary">Budget Utilization Report</h3>
            </div>
            <button class="btn btn-primary btn-sm" (click)="downloadCsv('budget-utilization', $event)">
              ⬇ Download CSV
            </button>
          </div>
          <p class="text-xs text-muted">
            Department-by-department sanctioned allocation, disbursed amount, unspent balance, and utilization pace.
          </p>
        </div>

        <div
          class="card"
          [style.borderColor]="activeReportType === 'expenditure_detail' ? 'var(--blue-bright)' : ''"
          style="padding: 20px; cursor: pointer;"
          (click)="selectReport('expenditure_detail')"
        >
          <div class="flex justify-between items-start" style="margin-bottom: 10px;">
            <div class="flex items-center gap-2">
              <span style="font-size: 20px;">📑</span>
              <h3 class="font-bold text-md text-primary">Expenditure Detail Report</h3>
            </div>
            <button class="btn btn-primary btn-sm" (click)="downloadCsv('expenditure-detail', $event)">
              ⬇ Download CSV
            </button>
          </div>
          <p class="text-xs text-muted">
            Granular transaction-level disbursement records with vendor GST details, dates, and classification codes.
          </p>
        </div>

        <div
          class="card"
          [style.borderColor]="activeReportType === 'department_summary' ? 'var(--blue-bright)' : ''"
          style="padding: 20px; cursor: pointer;"
          (click)="selectReport('department_summary')"
        >
          <div class="flex justify-between items-start" style="margin-bottom: 10px;">
            <div class="flex items-center gap-2">
              <span style="font-size: 20px;">🏛️</span>
              <h3 class="font-bold text-md text-primary">Department Summary Report</h3>
            </div>
            <button class="btn btn-primary btn-sm" (click)="downloadCsv('department-summary', $event)">
              ⬇ Download CSV
            </button>
          </div>
          <p class="text-xs text-muted">
            State ministerial summary comparing allocated funds against aggregate departmental utilization.
          </p>
        </div>

        <div
          class="card"
          [style.borderColor]="activeReportType === 'alert_report' ? 'var(--blue-bright)' : ''"
          style="padding: 20px; cursor: pointer;"
          (click)="selectReport('alert_report')"
        >
          <div class="flex justify-between items-start" style="margin-bottom: 10px;">
            <div class="flex items-center gap-2">
              <span style="font-size: 20px;">🚨</span>
              <h3 class="font-bold text-md text-primary">Alert & Monitoring Report</h3>
            </div>
            <button class="btn btn-primary btn-sm" (click)="downloadCsv('alert-report', $event)">
              ⬇ Download CSV
            </button>
          </div>
          <p class="text-xs text-muted">
            Complete log of financial anomalies, threshold triggers, under-utilization warnings, and resolutions.
          </p>
        </div>
      </div>

      <!-- Live On-Screen Report Preview -->
      <div class="card">
        <div class="card-header flex justify-between items-center">
          <div>
            <h2 class="text-sm font-bold">Report Preview: {{ getReportTitle() }}</h2>
            <span class="text-xs text-muted">Live preview of records generated for {{ selectedFY }}</span>
          </div>
          <span class="badge badge-green">{{ reportData.length }} RECORDS</span>
        </div>

        <div class="data-table-container">
          <div *ngIf="loading" class="text-center text-muted py-12">Generating report preview...</div>

          <!-- Budget Utilization Table Preview -->
          <table *ngIf="!loading && activeReportType === 'budget_utilization'" class="data-table">
            <thead>
              <tr>
                <th>Budget Title</th>
                <th>Department</th>
                <th>Category</th>
                <th>Allocated Amount</th>
                <th>Utilized</th>
                <th>Remaining</th>
                <th>Utilization %</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of reportData">
                <td class="font-semibold">{{ row.title }}</td>
                <td><span class="badge badge-gray">{{ row.departmentId?.name || 'Department' }}</span></td>
                <td>{{ row.category }}</td>
                <td class="font-medium">{{ row.allocatedAmount | currencyInr }}</td>
                <td class="font-medium">{{ row.utilizedAmount | currencyInr }}</td>
                <td class="font-medium text-green">{{ (row.remainingAmount || (row.allocatedAmount - row.utilizedAmount)) | currencyInr }}</td>
                <td class="font-bold">{{ row.utilizationPct }}%</td>
              </tr>
            </tbody>
          </table>

          <!-- Expenditure Detail Table Preview -->
          <table *ngIf="!loading && activeReportType === 'expenditure_detail'" class="data-table">
            <thead>
              <tr>
                <th>Txn ID</th>
                <th>Department</th>
                <th>Budget Head</th>
                <th>Category</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of reportData">
                <td class="font-semibold mono text-xs">{{ row.transactionId }}</td>
                <td>{{ row.departmentId?.name || 'Department' }}</td>
                <td>{{ row.budgetId?.title || 'Budget Head' }}</td>
                <td>{{ row.category }}</td>
                <td>{{ row.date | date:'shortDate' }}</td>
                <td class="font-bold">{{ row.amount | currencyInr }}</td>
                <td><span class="badge badge-green">{{ row.status }}</span></td>
              </tr>
            </tbody>
          </table>

          <!-- Department Summary Table Preview -->
          <table *ngIf="!loading && activeReportType === 'department_summary'" class="data-table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Code</th>
                <th>Total Allocated</th>
                <th>Total Utilized</th>
                <th>Budget Count</th>
                <th>Utilization %</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of reportData">
                <td class="font-semibold">{{ row.department }}</td>
                <td><span class="badge badge-gray">{{ row.code }}</span></td>
                <td class="font-medium">{{ row.totalAllocated | currencyInr }}</td>
                <td class="font-medium">{{ row.totalUtilized | currencyInr }}</td>
                <td>{{ row.budgetCount }}</td>
                <td class="font-bold">{{ row.utilizationPct }}%</td>
              </tr>
            </tbody>
          </table>

          <!-- Alert Report Table Preview -->
          <table *ngIf="!loading && activeReportType === 'alert_report'" class="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Severity</th>
                <th>Department</th>
                <th>Trigger Value</th>
                <th>Threshold</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of reportData">
                <td class="font-semibold">{{ row.type }}</td>
                <td><span class="badge badge-red">{{ row.severity }}</span></td>
                <td>{{ row.departmentId?.name }}</td>
                <td>{{ row.triggerValue }}</td>
                <td>{{ row.thresholdValue }}</td>
                <td><span class="badge badge-green">{{ row.status }}</span></td>
                <td>{{ row.createdAt | date:'short' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class ReportsComponent implements OnInit {
  private reportService = inject(ReportService);

  selectedFY = '2024-2025';
  activeReportType = 'budget_utilization';
  reportData: any[] = [];
  loading = false;

  ngOnInit(): void {
    this.loadActiveReport();
  }

  selectReport(type: string): void {
    this.activeReportType = type;
    this.loadActiveReport();
  }

  loadActiveReport(): void {
    this.loading = true;
    if (this.activeReportType === 'budget_utilization') {
      this.reportService.getBudgetUtilizationReport(this.selectedFY).subscribe({
        next: (res) => {
          this.reportData = res.data;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
    } else if (this.activeReportType === 'expenditure_detail') {
      this.reportService.getExpenditureDetailReport(this.selectedFY).subscribe({
        next: (res) => {
          this.reportData = res.data;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
    } else if (this.activeReportType === 'department_summary') {
      this.reportService.getDepartmentSummaryReport(this.selectedFY).subscribe({
        next: (res) => {
          this.reportData = res.data;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
    } else if (this.activeReportType === 'alert_report') {
      this.reportService.getAlertReport(this.selectedFY).subscribe({
        next: (res) => {
          this.reportData = res.data;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
    }
  }

  downloadCsv(endpoint: string, event: Event): void {
    event.stopPropagation();
    this.reportService.downloadCsv(endpoint, this.selectedFY);
  }

  getReportTitle(): string {
    if (this.activeReportType === 'budget_utilization') return 'Budget Utilization Report';
    if (this.activeReportType === 'expenditure_detail') return 'Expenditure Detail Report';
    if (this.activeReportType === 'department_summary') return 'Department Summary Report';
    if (this.activeReportType === 'alert_report') return 'Alert & Monitoring Report';
    return 'Official Report';
  }
}
