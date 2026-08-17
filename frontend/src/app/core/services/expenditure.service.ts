import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Expenditure, Pagination } from '../models/models';

@Injectable({
  providedIn: 'root',
})
export class ExpenditureService {
  private api = inject(ApiService);

  getExpenditures(params?: {
    financialYear?: string;
    status?: string;
    category?: string;
    budgetId?: string;
    search?: string;
    page?: number;
    limit?: number;
    departmentId?: string;
  }): Observable<{ success: boolean; data: Expenditure[]; pagination: Pagination }> {
    return this.api.get<{ success: boolean; data: Expenditure[]; pagination: Pagination }>('/expenditures', params);
  }

  getExpenditureById(id: string): Observable<{ success: boolean; data: Expenditure }> {
    return this.api.get<{ success: boolean; data: Expenditure }>(`/expenditures/${id}`);
  }

  createExpenditure(data: FormData | Partial<Expenditure>): Observable<{ success: boolean; data: Expenditure; message: string }> {
    return this.api.post<{ success: boolean; data: Expenditure; message: string }>('/expenditures', data);
  }

  approveExpenditure(id: string): Observable<{ success: boolean; data: Expenditure; message: string }> {
    return this.api.patch<{ success: boolean; data: Expenditure; message: string }>(`/expenditures/${id}/approve`, {});
  }

  rejectExpenditure(id: string, reason: string): Observable<{ success: boolean; data: Expenditure; message: string }> {
    return this.api.patch<{ success: boolean; data: Expenditure; message: string }>(`/expenditures/${id}/reject`, { reason });
  }
}
