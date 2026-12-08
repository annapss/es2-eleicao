package br.unirio.eleicao.apuracao.servico;

import br.unirio.eleicao.shared.Cargo;

import java.util.List;

/**
 * Resultado de um cargo.
 *
 * @param totalVotos        votos nominais confirmados do cargo, base do percentual de cada candidato
 * @param maisVotado        o primeiro colocado (empate em votos decidido pela idade); nulo sem votos
 * @param desempatePorIdade houve empate em votos no primeiro lugar
 * @param eleito            o eleito, quando a situação é ELEITO; nulo nos outros casos
 * @param segundoTurno      os dois mais votados, quando a situação é SEGUNDO_TURNO; vazio nos outros casos
 * @param candidatos        todos os candidatos, do mais votado para o menos votado
 */
public record ResultadoCargo(Cargo cargo, SituacaoCargo situacao, long totalVotos, LinhaApuracao maisVotado,
                             boolean desempatePorIdade, LinhaApuracao eleito, List<LinhaApuracao> segundoTurno,
                             List<LinhaApuracao> candidatos, long totalBrancos, long totalNulos) {
}
