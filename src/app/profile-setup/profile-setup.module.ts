import { NgModule } from '@angular/core';
import { SharedModule } from '../shared/shared.module';
import { ProfileSetupComponent } from './profile-setup.component';

@NgModule({
  declarations: [ProfileSetupComponent],
  imports: [SharedModule],
  exports: [ProfileSetupComponent]
})
export class ProfileSetupModule {}
