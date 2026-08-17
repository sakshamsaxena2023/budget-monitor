import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Department, Pagination } from '../models/models';

@Injectable({
  providedIn: 'root',
})
export class DepartmentService {
  private api = inject(ApiService);

  getDepartments(params?: { search?: string; isActive?: boolean; page?: number; limit?: number }): Observable<{ success: boolean; data: Department[]; pagination: Pagination }> {
    return this.api.get<{ success: boolean; data: Department[]; pagination: Pagination }>('/departments', params);
  }

  getDepartmentById(id: string, financialYear: string = '2024-2025'): Observable<{ success: boolean; data: Department }> {
    return this.api.get<{ success: boolean; data: Department }>(`/departments/${id}`, { financialYear });
  }

  createDepartment(data: Partial<Department>): Observable<{ success: boolean; data: Department; message: string }> {
    return this.api.post<{ success: boolean; data: Department; message: string }>('/departments', data);
  }

  updateDepartment(id: string, data: Partial<Department>): Observable<{ success: boolean; data: Department; message: string }> {
    return this.api.patch<{ success: boolean; data: Department; message: string }>(`/departments/${id}`, data);
  }
}
