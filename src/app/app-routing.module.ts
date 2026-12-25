import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  { path: '', redirectTo: 'tabs/monitor', pathMatch: 'full' },
  { path: 'tabs', loadChildren: () => import('./tabs/tabs.module').then(m => m.TabsPageModule) },
  { path: '**', redirectTo: 'tabs/monitor' }
];
@NgModule({ imports: [RouterModule.forRoot(routes, { preloadingStrategy: undefined })], exports: [RouterModule] })
export class AppRoutingModule {}
