import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { HistoryPage } from './history.page';
import { HistoryPageRoutingModule } from './history-routing.module';
@NgModule({ declarations: [HistoryPage], imports: [SharedModule, HistoryPageRoutingModule] })
export class HistoryPageModule {}
