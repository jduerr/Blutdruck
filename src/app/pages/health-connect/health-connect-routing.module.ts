import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HealthConnectPage } from './health-connect.page';
const routes: Routes = [{path:'',component:HealthConnectPage}];
@NgModule({imports:[RouterModule.forChild(routes)],exports:[RouterModule]})
export class HealthConnectPageRoutingModule {}
