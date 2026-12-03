import { Cargo } from './cargo';

/** Candidato como a API devolve (record CandidatoDto). */
export interface Candidato {
  id: number;
  nome: string;
  numero: number;
  partido: string;
  cargo: Cargo;
  eleicaoId: number;
  /** Data no formato ISO (yyyy-MM-dd). */
  dataNascimento: string;
}
