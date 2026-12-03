import { Eleicao } from '../../../models/eleicao';
import { selecionarEleicaoAtual } from './home.page';

describe('selecionarEleicaoAtual', () => {
  const eleicoes: Eleicao[] = [
    { id: 1, data: '2026-10-04', turno: 1, horaAbertura: '08:00', horaEncerramento: '17:00', status: 'ENCERRADA' },
    { id: 2, data: '2026-10-25', turno: 2, horaAbertura: '08:00', horaEncerramento: '17:00', status: 'AGENDADA' },
    { id: 3, data: '2026-10-04', turno: 1, horaAbertura: '08:00', horaEncerramento: '17:00', status: 'ABERTA' },
  ];

  it('prioriza uma eleição aberta', () => {
    expect(selecionarEleicaoAtual(eleicoes)?.id).toBe(3);
  });

  it('escolhe a eleição agendada mais próxima quando não há eleição aberta', () => {
    expect(selecionarEleicaoAtual([eleicoes[0], eleicoes[1]])?.id).toBe(2);
  });

  it('retorna a eleição encerrada mais recente ou null quando não há eleições', () => {
    expect(selecionarEleicaoAtual([eleicoes[0]])?.id).toBe(1);
    expect(selecionarEleicaoAtual([])).toBeNull();
  });
});
