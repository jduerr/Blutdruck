import { NgModule } from '@angular/core';
import { SharedModule } from '../shared/shared.module';
import { TabsPageRoutingModule } from './tabs-routing.module';
import { TabsPage } from './tabs.page';
@NgModule({ declarations: [TabsPage], imports: [SharedModule, TabsPageRoutingModule] })
export class TabsPageModule {}
