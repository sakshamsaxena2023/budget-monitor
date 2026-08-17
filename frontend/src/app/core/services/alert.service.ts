import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Alert, Pagination } from '../models/models';

@Injectable({
  providedIn: 'root',
})
export class AlertService {
  private api = inject(ApiService);

  getAlerts(params?: {
    type?: string;
    severity?: string;
    status?: string;
    financialYear?: string;
    search?: string;
    page?: number;
    limit?: number;
    departmentId?: string;
  }): Observable<{
    success: boolean;
    data: Alert[];
    summary: { active: number; critical: number; high: number; medium: number; low: number };
    pagination: Pagination;
  }> {
    return this.api.get<{
      success: boolean;
      data: Alert[];
      summary: { active: number; critical: number; high: number; medium: number; low: number };
      pagination: Pagination;
    }>('/alerts', params);
  }

  getAlertById(id: string): Observable<{ success: boolean; data: Alert }> {
    return this.api.get<{ success: boolean; data: Alert }>(`/alerts/${id}`);
  }

  resolveAlert(id: string, note?: string): Observable<{ success: boolean; data: Alert; message: string }> {
    return this.api.patch<{ success: boolean; data: Alert; message: string }>(`/alerts/${id}/resolve`, { note });
  }

  dismissAlert(id: string, reason?: string): Observable<{ success: boolean; message: string }> {
    return this.api.patch<{ success: boolean; message: string }>(`/alerts/${id}/dismiss`, { reason });
  }

  runManualCheck(): Observable<{ success: boolean; message: string; data: any }> {
    return this.api.post<{ success: boolean; message: string; data: any }>('/alerts/run-check', {});
  }
}
