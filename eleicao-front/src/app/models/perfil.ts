/** Perfis de usuário, iguais ao enum Perfil do back-end. */
export type Perfil = 'CHEFE_SECAO' | 'ELEITOR' | 'CANDIDATO';

export const ROTULO_PERFIL: Record<Perfil, string> = {
  CHEFE_SECAO: 'Chefe da Seção',
  ELEITOR: 'Eleitor',
  CANDIDATO: 'Candidato',
};

/** Tela inicial de cada perfil: para onde o usuário vai depois do login. */
export const HOME_DO_PERFIL: Record<Perfil, string> = {
  CHEFE_SECAO: '/chefe/home',
  ELEITOR: '/eleitor/home',
  CANDIDATO: '/candidato/home',
};

export function ehPerfil(valor: unknown): valor is Perfil {
  return valor === 'CHEFE_SECAO' || valor === 'ELEITOR' || valor === 'CANDIDATO';
}
