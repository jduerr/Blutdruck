import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

const routes: Routes = [{ path: '', component: TabsPage, children: [
  { path: 'monitor', loadChildren: () => import('../pages/monitor/monitor.module').then(m => m.MonitorPageModule) },
  { path: 'history', loadChildren: () => import('../pages/history/history.module').then(m => m.HistoryPageModule) },
  { path: 'statistics', loadChildren: () => import('../pages/statistics/statistics.module').then(m => m.StatisticsPageModule) },
  { path: 'settings', loadChildren: () => import('../pages/settings/settings.module').then(m => m.SettingsPageModule) },
  { path: 'detail/:id', loadChildren: () => import('../pages/measurement-detail/measurement-detail.module').then(m => m.MeasurementDetailPageModule) },
  { path: 'diagnostics', loadChildren: () => import('../pages/diagnostics/diagnostics.module').then(m => m.DiagnosticsPageModule) },
  { path: 'health-connect', loadChildren: () => import('../pages/health-connect/health-connect.module').then(m => m.HealthConnectPageModule) },
  { path: 'devices', loadChildren: () => import('../pages/device-management/device-management.module').then(m => m.DeviceManagementPageModule) },
  { path: 'profiles', loadChildren: () => import('../pages/profile-management/profile-management.module').then(m => m.ProfileManagementPageModule) },
  { path: '', redirectTo: 'monitor', pathMatch: 'full' }
]}];
@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class TabsPageRoutingModule {}
