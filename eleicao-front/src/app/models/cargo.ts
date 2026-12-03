/** Cargos em disputa, iguais ao enum Cargo do back-end. */
export type Cargo = 'DEPUTADO_ESTADUAL' | 'DEPUTADO_FEDERAL' | 'SENADOR' | 'GOVERNADOR' | 'PRESIDENTE';

export const ROTULO_CARGO: Record<Cargo, string> = {
  DEPUTADO_ESTADUAL: 'Deputado Estadual',
  DEPUTADO_FEDERAL: 'Deputado Federal',
  SENADOR: 'Senador',
  GOVERNADOR: 'Governador',
  PRESIDENTE: 'Presidente da República',
};

/** Ordem de exibição dos cargos (a mesma do back-end). */
export const CARGOS: Cargo[] = ['DEPUTADO_ESTADUAL', 'DEPUTADO_FEDERAL', 'SENADOR', 'GOVERNADOR', 'PRESIDENTE'];
