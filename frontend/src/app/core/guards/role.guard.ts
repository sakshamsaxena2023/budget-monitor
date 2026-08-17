import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/models';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const allowedRoles = route.data['roles'] as UserRole[];

  if (!authService.isAuthenticated) {
    router.navigate(['/login']);
    return false;
  }

  if (allowedRoles && !authService.hasRole(...allowedRoles)) {
    router.navigate(['/dashboard']);
    return false;
  }

  return true;
};
