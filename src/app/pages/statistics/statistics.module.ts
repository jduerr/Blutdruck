import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { StatisticsPage } from './statistics.page';
import { StatisticsPageRoutingModule } from './statistics-routing.module';
@NgModule({ declarations: [StatisticsPage], imports: [SharedModule, StatisticsPageRoutingModule] })
export class StatisticsPageModule {}
