import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { LoginComponent } from './features/auth/login.component';
import { RegisterComponent } from './features/auth/register.component';
import { OverviewComponent } from './features/dashboard/overview.component';
import { ProducerProfileComponent } from './features/profile/producer-profile.component';
import { FieldsListComponent } from './features/fields/fields-list.component';
import { FieldFormComponent } from './features/fields/field-form.component';
import { FieldDetailComponent } from './features/fields/field-detail.component';
import { AcceptFieldInviteComponent } from './features/fields/accept-field-invite.component';
import { SeasonWorkspaceComponent } from './features/seasons/season-workspace.component';
import { AnalyticsDashboardComponent } from './features/analytics/analytics-dashboard.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: '', component: OverviewComponent, canActivate: [authGuard] },
  { path: 'fields', component: FieldsListComponent, canActivate: [authGuard] },
  { path: 'fields/new', component: FieldFormComponent, canActivate: [authGuard] },
  { path: 'fields/invite/:token', component: AcceptFieldInviteComponent, canActivate: [authGuard] },
  { path: 'fields/:id', component: FieldDetailComponent, canActivate: [authGuard] },
  { path: 'fields/:id/edit', component: FieldFormComponent, canActivate: [authGuard] },
  { path: 'season', component: SeasonWorkspaceComponent, canActivate: [authGuard] },
  { path: 'analytics', component: AnalyticsDashboardComponent, canActivate: [authGuard] },
  { path: 'profile', component: ProducerProfileComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
