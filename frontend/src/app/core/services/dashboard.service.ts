import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  DashboardSummary,
  DepartmentUtilization,
  MonthlyExpenditure,
  CategoryDistribution,
  Alert,
} from '../models/models';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private api = inject(ApiService);

  getSummary(financialYear: string = '2024-2025'): Observable<{ success: boolean; data: DashboardSummary }> {
    return this.api.get<{ success: boolean; data: DashboardSummary }>('/dashboard/summary', { financialYear });
  }

  getDepartmentUtilization(financialYear: string = '2024-2025'): Observable<{ success: boolean; data: DepartmentUtilization[] }> {
    return this.api.get<{ success: boolean; data: DepartmentUtilization[] }>('/dashboard/department-utilization', { financialYear });
  }

  getMonthlyExpenditure(financialYear: string = '2024-2025'): Observable<{ success: boolean; data: MonthlyExpenditure[] }> {
    return this.api.get<{ success: boolean; data: MonthlyExpenditure[] }>('/dashboard/monthly-expenditure', { financialYear });
  }

  getCategoryDistribution(financialYear: string = '2024-2025'): Observable<{ success: boolean; data: CategoryDistribution[] }> {
    return this.api.get<{ success: boolean; data: CategoryDistribution[] }>('/dashboard/category-distribution', { financialYear });
  }

  getRecentAlerts(financialYear: string = '2024-2025'): Observable<{ success: boolean; data: Alert[] }> {
    return this.api.get<{ success: boolean; data: Alert[] }>('/dashboard/recent-alerts', { financialYear });
  }
}
