import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { DeviceManagementPage } from './device-management.page';
import { DeviceManagementPageRoutingModule } from './device-management-routing.module';
@NgModule({declarations:[DeviceManagementPage],imports:[SharedModule,DeviceManagementPageRoutingModule]})
export class DeviceManagementPageModule {}
