import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { User, AuthResponse, UserRole } from '../models/models';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private api = inject(ApiService);
  private router = inject(Router);

  private currentUserSubject = new BehaviorSubject<User | null>(this.loadUserFromStorage());
  public currentUser$ = this.currentUserSubject.asObservable();

  public get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  public get isAuthenticated(): boolean {
    return !!this.getToken();
  }

  public get role(): UserRole | null {
    return this.currentUser?.role || null;
  }

  public get departmentId(): string | null {
    const dept = this.currentUser?.departmentId;
    if (!dept) return null;
    return typeof dept === 'object' ? dept._id : dept;
  }

  public hasRole(...roles: UserRole[]): boolean {
    if (!this.currentUser) return false;
    return roles.includes(this.currentUser.role);
  }

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/auth/login', credentials).pipe(
      tap((res) => {
        if (res.success && res.token) {
          localStorage.setItem('bm_access_token', res.token);
          localStorage.setItem('bm_refresh_token', res.refreshToken);
          localStorage.setItem('bm_user', JSON.stringify(res.user));
          this.currentUserSubject.next(res.user);
        }
      })
    );
  }

  logout(): void {
    this.api.post('/auth/logout', {}).subscribe({
      next: () => this.clearStorageAndRedirect(),
      error: () => this.clearStorageAndRedirect(),
    });
  }

  public clearStorageAndRedirect(): void {
    localStorage.removeItem('bm_access_token');
    localStorage.removeItem('bm_refresh_token');
    localStorage.removeItem('bm_user');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem('bm_access_token');
  }

  private loadUserFromStorage(): User | null {
    const userJson = localStorage.getItem('bm_user');
    if (!userJson) return null;
    try {
      return JSON.parse(userJson);
    } catch {
      return null;
    }
  }
}
