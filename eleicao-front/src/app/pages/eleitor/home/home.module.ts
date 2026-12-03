import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { ComponentesModule } from '../../../components/componentes.module';
import { EleitorHomePage } from './home.page';

@NgModule({
  imports: [
    CommonModule,
    IonicModule,
    ComponentesModule,
    RouterModule.forChild([{ path: '', component: EleitorHomePage }]),
  ],
  declarations: [EleitorHomePage],
})
export class EleitorHomePageModule {}
