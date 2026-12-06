import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { ComponentesModule } from '../../../components/componentes.module';
import { EleitorDetalhePage } from './detalhe/eleitor-detalhe.page';
import { EleitorFormPage } from './form/eleitor-form.page';
import { EleitoresPage } from './lista/eleitores.page';

@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    ComponentesModule,
    RouterModule.forChild([
      { path: 'novo', component: EleitorFormPage },
      { path: ':id/editar', component: EleitorFormPage },
      { path: ':id', component: EleitorDetalhePage },
      { path: '', component: EleitoresPage },
    ]),
  ],
  declarations: [EleitoresPage, EleitorDetalhePage, EleitorFormPage],
})
export class EleitoresPageModule {}
