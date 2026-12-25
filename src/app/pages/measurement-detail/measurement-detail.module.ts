import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { MeasurementDetailPage } from './measurement-detail.page';
import { MeasurementDetailPageRoutingModule } from './measurement-detail-routing.module';
@NgModule({ declarations: [MeasurementDetailPage], imports: [SharedModule, MeasurementDetailPageRoutingModule] })
export class MeasurementDetailPageModule {}
