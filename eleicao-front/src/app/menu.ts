import { Perfil } from './models/perfil';

export interface ItemMenu {
  titulo: string;
  rota: string;
  /** Nome de um ícone do Ionicons (https://ionic.io/ionicons). */
  icone: string;
  /** Perfis que veem este item. */
  perfis: Perfil[];
}

/**
 * Itens do menu lateral. O menu mostra só os itens do perfil logado.
 *
 * Ao criar uma tela, acrescente o item aqui com os perfis que podem acessá-la
 * (a rota também precisa estar protegida pelo perfilGuard em app-routing.module.ts).
 * Ex.: { titulo: 'Eleitores', rota: '/chefe/eleitores', icone: 'people-outline', perfis: ['CHEFE_SECAO'] }
 */
export const ITENS_MENU: ItemMenu[] = [
  { titulo: 'Início', rota: '/chefe/home', icone: 'home-outline', perfis: ['CHEFE_SECAO'] },
  { titulo: 'Eleições', rota: '/chefe/eleicoes', icone: 'calendar-outline', perfis: ['CHEFE_SECAO'] },
  { titulo: 'Eleitores', rota: '/chefe/eleitores', icone: 'people-outline', perfis: ['CHEFE_SECAO'] },
  { titulo: 'Partidos', rota: '/chefe/partidos', icone: 'flag-outline', perfis: ['CHEFE_SECAO'] },
  { titulo: 'Candidatos', rota: '/chefe/candidatos', icone: 'people-outline', perfis: ['CHEFE_SECAO'] },
  { titulo: 'Acompanhamento', rota: '/chefe/acompanhamento', icone: 'stats-chart-outline', perfis: ['CHEFE_SECAO'] },
  {
    titulo: 'Resultado',
    rota: '/resultado',
    icone: 'trophy-outline',
    perfis: ['CHEFE_SECAO', 'CANDIDATO'],
  },
  {
    titulo: 'Integrantes',
    rota: '/equipe',
    icone: 'people-circle-outline',
    perfis: ['CHEFE_SECAO', 'ELEITOR', 'CANDIDATO'],
  },
  { titulo: 'Início', rota: '/eleitor/home', icone: 'home-outline', perfis: ['ELEITOR'] },
  { titulo: 'Votação', rota: '/eleitor/votacao', icone: 'list-outline', perfis: ['ELEITOR'] },
  { titulo: 'Acompanhamento', rota: '/eleitor/acompanhamento', icone: 'stats-chart-outline', perfis: ['ELEITOR'] },
  { titulo: 'Resultado', rota: '/eleitor/resultado', icone: 'trophy-outline', perfis: ['ELEITOR'] },
  { titulo: 'Início', rota: '/candidato/home', icone: 'home-outline', perfis: ['CANDIDATO'] },
  {
    titulo: 'Acompanhamento',
    rota: '/candidato/acompanhamento',
    icone: 'stats-chart-outline',
    perfis: ['CANDIDATO'],
  },
];
