import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { MonitorPage } from './monitor.page';
import { MonitorPageRoutingModule } from './monitor-routing.module';
@NgModule({ declarations: [MonitorPage], imports: [SharedModule, MonitorPageRoutingModule] })
export class MonitorPageModule {}
