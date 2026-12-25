import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { ProfileManagementPage } from './profile-management.page';
import { ProfileManagementPageRoutingModule } from './profile-management-routing.module';
@NgModule({declarations:[ProfileManagementPage],imports:[SharedModule,ProfileManagementPageRoutingModule]})
export class ProfileManagementPageModule {}
