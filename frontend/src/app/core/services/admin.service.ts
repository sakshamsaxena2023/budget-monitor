import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { User, ThresholdSettings, AuditLog, Pagination } from '../models/models';

@Injectable({
  providedIn: 'root',
})
export class AdminService {
  private api = inject(ApiService);

  // Users
  getUsers(params?: { role?: string; isActive?: boolean; search?: string; page?: number; limit?: number }): Observable<{ success: boolean; data: User[]; pagination: Pagination }> {
    return this.api.get<{ success: boolean; data: User[]; pagination: Pagination }>('/users', params);
  }

  createUser(data: Partial<User> & { password: string }): Observable<{ success: boolean; data: User; message: string }> {
    return this.api.post<{ success: boolean; data: User; message: string }>('/users', data);
  }

  updateUser(id: string, data: Partial<User>): Observable<{ success: boolean; data: User; message: string }> {
    return this.api.patch<{ success: boolean; data: User; message: string }>(`/users/${id}`, data);
  }

  // Threshold Settings
  getThresholds(): Observable<{ success: boolean; data: ThresholdSettings }> {
    return this.api.get<{ success: boolean; data: ThresholdSettings }>('/settings/thresholds');
  }

  updateThresholds(data: Partial<ThresholdSettings>): Observable<{ success: boolean; data: ThresholdSettings; message: string }> {
    return this.api.patch<{ success: boolean; data: ThresholdSettings; message: string }>('/settings/thresholds', data);
  }

  // Audit Logs
  getAuditLogs(params?: { action?: string; entityType?: string; userId?: string; search?: string; page?: number; limit?: number }): Observable<{ success: boolean; data: AuditLog[]; pagination: Pagination }> {
    return this.api.get<{ success: boolean; data: AuditLog[]; pagination: Pagination }>('/audit', params);
  }
}
