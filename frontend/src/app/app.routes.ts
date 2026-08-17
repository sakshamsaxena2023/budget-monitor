import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'budgets',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/budgets/budgets.component').then((m) => m.BudgetsComponent),
  },
  {
    path: 'budgets/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/budget-detail/budget-detail.component').then((m) => m.BudgetDetailComponent),
  },
  {
    path: 'expenditures',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/expenditures/expenditures.component').then((m) => m.ExpendituresComponent),
  },
  {
    path: 'departments',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/departments/departments.component').then((m) => m.DepartmentsComponent),
  },
  {
    path: 'departments/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/department-detail/department-detail.component').then((m) => m.DepartmentDetailComponent),
  },
  {
    path: 'alerts',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/alerts/alerts.component').then((m) => m.AlertsComponent),
  },
  {
    path: 'reports',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/reports/reports.component').then((m) => m.ReportsComponent),
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    loadComponent: () =>
      import('./pages/admin/admin.component').then((m) => m.AdminComponent),
  },
  {
    path: 'audit-logs',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'FINANCE_OFFICER'] },
    loadComponent: () =>
      import('./pages/audit-logs/audit-logs.component').then((m) => m.AuditLogsComponent),
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
