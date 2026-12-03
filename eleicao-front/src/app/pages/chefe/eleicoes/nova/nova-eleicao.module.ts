import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { ComponentesModule } from '../../../../components/componentes.module';
import { NovaEleicaoPage } from './nova-eleicao.page';

@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    ComponentesModule,
    RouterModule.forChild([{ path: '', component: NovaEleicaoPage }]),
  ],
  declarations: [NovaEleicaoPage],
})
export class NovaEleicaoPageModule {}
