import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { ComponentesModule } from '../../../components/componentes.module';
import { PartidosPage } from './partidos.page';

@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    ComponentesModule,
    RouterModule.forChild([{ path: '', component: PartidosPage }]),
  ],
  declarations: [PartidosPage],
})
export class PartidosPageModule {}
