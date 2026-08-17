import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Budget, Pagination } from '../models/models';

@Injectable({
  providedIn: 'root',
})
export class BudgetService {
  private api = inject(ApiService);

  getBudgets(params?: {
    financialYear?: string;
    category?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
    departmentId?: string;
  }): Observable<{ success: boolean; data: Budget[]; pagination: Pagination }> {
    return this.api.get<{ success: boolean; data: Budget[]; pagination: Pagination }>('/budgets', params);
  }

  getBudgetById(id: string): Observable<{ success: boolean; data: Budget }> {
    return this.api.get<{ success: boolean; data: Budget }>(`/budgets/${id}`);
  }

  createBudget(data: Partial<Budget>): Observable<{ success: boolean; data: Budget; message: string }> {
    return this.api.post<{ success: boolean; data: Budget; message: string }>('/budgets', data);
  }

  updateBudget(id: string, data: Partial<Budget>): Observable<{ success: boolean; data: Budget; message: string }> {
    return this.api.patch<{ success: boolean; data: Budget; message: string }>(`/budgets/${id}`, data);
  }

  closeBudget(id: string): Observable<{ success: boolean; message: string }> {
    return this.api.delete<{ success: boolean; message: string }>(`/budgets/${id}`);
  }
}
