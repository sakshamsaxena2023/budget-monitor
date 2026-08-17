import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router } from '@angular/router';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { SidebarComponent } from './shared/components/sidebar/sidebar.component';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent, SidebarComponent],
  template: `
    <div *ngIf="isAuthPage; else appShell">
      <router-outlet></router-outlet>
    </div>

    <ng-template #appShell>
      <div class="app-shell">
        <app-sidebar></app-sidebar>
        <app-navbar></app-navbar>
        <main class="main-content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </ng-template>
  `,
})
export class AppComponent {
  private router = inject(Router);
  private auth = inject(AuthService);

  get isAuthPage(): boolean {
    return this.router.url.startsWith('/login');
  }
}
