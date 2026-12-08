import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';

import { perfilGuard } from './guards/perfil.guard';
import { visitanteGuard } from './guards/visitante.guard';

/**
 * Rotas do app, agrupadas por perfil.
 *
 * Cada grupo (chefe, eleitor, candidato) é protegido pelo perfilGuard com
 * canActivateChild: toda tela filha só abre para aquele perfil, e a sessão é
 * conferida a cada navegação. Para criar uma tela do seu perfil, acrescente-a
 * em `children` do grupo correspondente (e o item em menu.ts).
 *
 * Tela aberta a mais de um perfil (ex.: resultado, FE-27) fica fora dos grupos:
 *   { path: 'resultado', canActivate: [perfilGuard('CHEFE_SECAO', 'ELEITOR', 'CANDIDATO')], loadChildren: ... }
 */
const routes: Routes = [
  {
    path: 'login',
    canActivate: [visitanteGuard],
    loadChildren: () => import('./pages/login/login.module').then((m) => m.LoginPageModule),
  },
  {
    path: 'chefe',
    canActivateChild: [perfilGuard('CHEFE_SECAO')],
    children: [
      {
        path: 'home',
        loadChildren: () =>
          import('./pages/chefe/home/home.module').then((m) => m.ChefeHomePageModule),
      },
      {
        // FE-06: cadastro de eleição
        path: 'eleicoes/nova',
        loadChildren: () =>
          import('./pages/chefe/eleicoes/nova/nova-eleicao.module').then((m) => m.NovaEleicaoPageModule),
      },
      {
        // FE-09: situação da eleição. Fica depois de 'eleicoes/nova', senão "nova" seria lido como id.
        path: 'eleicoes/:id',
        loadChildren: () =>
          import('./pages/chefe/eleicoes/detalhe/eleicao-detalhe.module').then(
            (m) => m.EleicaoDetalhePageModule,
          ),
      },
      {
        // FE-07: lista de eleições, com o botão de abrir a votação
        path: 'eleicoes',
        loadChildren: () =>
          import('./pages/chefe/eleicoes/eleicoes.module').then((m) => m.EleicoesPageModule),
      },
      {
        // FE-10 a FE-13: cadastro e gerenciamento de eleitores.
        path: 'eleitores',
        loadChildren: () =>
          import('./pages/chefe/eleitores/eleitores.module').then((m) => m.EleitoresPageModule),
      },
      {
        path: 'partidos',
        loadChildren: () =>
          import('./pages/chefe/partidos/partidos.module').then((m) => m.PartidosPageModule),
      },
      {
        // FE-14 a FE-17: cadastro e gerenciamento de candidatos.
        path: 'candidatos',
        loadChildren: () =>
          import('./pages/chefe/candidatos/candidatos.module').then((m) => m.CandidatosPageModule),
      },
      {
        // FE-25: o Chefe da Seção também acompanha todos os cargos.
        path: 'acompanhamento',
        loadComponent: () => import('./pages/apuracao/apuracao.page').then((m) => m.ApuracaoPage),
      },
      { path: '', redirectTo: 'home', pathMatch: 'full' },
    ],
  },
  {
    path: 'equipe',
    loadChildren: () => import('./pages/equipe/equipe.module').then((m) => m.EquipePageModule),
  },
  {
    path: 'eleitor',
    canActivateChild: [perfilGuard('ELEITOR')],
    children: [
      {
        path: 'home',
        loadChildren: () =>
          import('./pages/eleitor/home/home.module').then((m) => m.EleitorHomePageModule),
      },
      {
        path: 'votacao',
        loadChildren: () => import('./pages/eleitor/votacao/votacao.module').then((m) => m.VotacaoPageModule),
      },
      {
        path: 'acompanhamento',
        loadComponent: () =>
          import('./pages/apuracao/apuracao.page').then((m) => m.ApuracaoPage),
      },
      {
        path: 'resultado',
        data: { resultadoFinal: true },
        loadComponent: () =>
          import('./pages/apuracao/apuracao.page').then((m) => m.ApuracaoPage),
      },
      { path: '', redirectTo: 'home', pathMatch: 'full' },
    ],
  },
  {
    path: 'candidato',
    canActivateChild: [perfilGuard('CANDIDATO')],
    children: [
      {
        path: 'home',
        loadChildren: () =>
          import('./pages/candidato/home/home.module').then((m) => m.CandidatoHomePageModule),
      },
      {
        // FE-26: acompanhamento só do cargo do candidato (o back-end filtra o cargo).
        path: 'acompanhamento',
        loadComponent: () => import('./pages/apuracao/apuracao.page').then((m) => m.ApuracaoPage),
      },
      { path: '', redirectTo: 'home', pathMatch: 'full' },
    ],
  },
  {
    // Lista das eleições encerradas, com filtro por data; cada uma abre o resultado abaixo.
    path: 'resultados',
    canActivate: [perfilGuard('CHEFE_SECAO', 'ELEITOR', 'CANDIDATO')],
    loadComponent: () => import('./pages/resultados/resultados.page').then((m) => m.ResultadosPage),
  },
  {
    // FE-27 e FE-28: resultado final, aberto aos três perfis (o eleitor também usa /eleitor/resultado).
    path: 'resultado',
    canActivate: [perfilGuard('CHEFE_SECAO', 'ELEITOR', 'CANDIDATO')],
    data: { resultadoFinal: true },
    loadComponent: () => import('./pages/apuracao/apuracao.page').then((m) => m.ApuracaoPage),
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })],
  exports: [RouterModule],
})
export class AppRoutingModule {}
