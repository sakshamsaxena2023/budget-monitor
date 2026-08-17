import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root',
})
export class ReportService {
  private api = inject(ApiService);

  getReportTypes(): Observable<{ success: boolean; data: { id: string; name: string; formats: string[] }[] }> {
    return this.api.get<{ success: boolean; data: { id: string; name: string; formats: string[] }[] }>('/reports/types');
  }

  getBudgetUtilizationReport(financialYear: string = '2024-2025'): Observable<{ success: boolean; data: any[] }> {
    return this.api.get<{ success: boolean; data: any[] }>('/reports/budget-utilization', { financialYear, format: 'json' });
  }

  getExpenditureDetailReport(financialYear: string = '2024-2025'): Observable<{ success: boolean; data: any[] }> {
    return this.api.get<{ success: boolean; data: any[] }>('/reports/expenditure-detail', { financialYear, format: 'json' });
  }

  getDepartmentSummaryReport(financialYear: string = '2024-2025'): Observable<{ success: boolean; data: any[] }> {
    return this.api.get<{ success: boolean; data: any[] }>('/reports/department-summary', { financialYear, format: 'json' });
  }

  getAlertReport(financialYear: string = '2024-2025'): Observable<{ success: boolean; data: any[] }> {
    return this.api.get<{ success: boolean; data: any[] }>('/reports/alert-report', { financialYear, format: 'json' });
  }

  downloadCsv(reportType: string, financialYear: string = '2024-2025'): void {
    this.api.download(`/reports/${reportType}`, { financialYear, format: 'csv' }).subscribe((blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportType}_${financialYear}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    });
  }
}
