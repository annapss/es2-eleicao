import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { ComponentesModule } from '../../../components/componentes.module';
import { CandidatoFormPage } from './form/candidato-form.page';
import { CandidatosPage } from './lista/candidatos.page';

@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    ComponentesModule,
    RouterModule.forChild([
      { path: 'novo', component: CandidatoFormPage },
      { path: ':id/editar', component: CandidatoFormPage },
      { path: '', component: CandidatosPage },
    ]),
  ],
  declarations: [CandidatoFormPage, CandidatosPage],
})
export class CandidatosPageModule {}
