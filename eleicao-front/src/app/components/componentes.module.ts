import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular/lazy';

import { CabecalhoComponent } from './cabecalho/cabecalho.component';
import { CarregandoComponent } from './carregando/carregando.component';
import { MensagemErroComponent } from './mensagem-erro/mensagem-erro.component';
import { ListaVaziaComponent } from './lista-vazia/lista-vazia.component';
import { CardCandidatoComponent } from './card-candidato/card-candidato.component';

const COMPONENTES = [
  CabecalhoComponent,
  CarregandoComponent,
  MensagemErroComponent,
  ListaVaziaComponent,
  CardCandidatoComponent,
];

/**
 * Componentes reutilizáveis do app.
 * Importe este módulo no módulo da sua página para usar os componentes.
 */
@NgModule({
  imports: [CommonModule, IonicModule],
  declarations: COMPONENTES,
  exports: COMPONENTES,
})
export class ComponentesModule {}
