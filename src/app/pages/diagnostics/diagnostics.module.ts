import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { DiagnosticsPage } from './diagnostics.page';
import { DiagnosticsPageRoutingModule } from './diagnostics-routing.module';
@NgModule({declarations:[DiagnosticsPage],imports:[SharedModule,DiagnosticsPageRoutingModule]})
export class DiagnosticsPageModule {}
