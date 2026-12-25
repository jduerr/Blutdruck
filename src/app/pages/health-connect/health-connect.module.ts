import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { HealthConnectPage } from './health-connect.page';
import { HealthConnectPageRoutingModule } from './health-connect-routing.module';
@NgModule({declarations:[HealthConnectPage],imports:[SharedModule,HealthConnectPageRoutingModule]})
export class HealthConnectPageModule {}
