import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { ComponentesModule } from '../../../components/componentes.module';
import { PartidoFormPage } from './form/partido-form.page';
import { PartidosPage } from './partidos.page';

@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    ComponentesModule,
    RouterModule.forChild([
      { path: 'novo', component: PartidoFormPage },
      { path: ':id/editar', component: PartidoFormPage },
      { path: '', component: PartidosPage },
    ]),
  ],
  declarations: [PartidosPage, PartidoFormPage],
})
export class PartidosPageModule {}
