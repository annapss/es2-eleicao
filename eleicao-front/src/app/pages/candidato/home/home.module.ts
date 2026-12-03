import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { ComponentesModule } from '../../../components/componentes.module';
import { CandidatoHomePage } from './home.page';

@NgModule({
  imports: [
    CommonModule,
    IonicModule,
    ComponentesModule,
    RouterModule.forChild([{ path: '', component: CandidatoHomePage }]),
  ],
  declarations: [CandidatoHomePage],
})
export class CandidatoHomePageModule {}
