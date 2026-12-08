package br.unirio.eleicao.apuracao.servico;

import java.util.List;

public record ResultadoFinal(Long eleicaoId, int turno, List<ResultadoCargo> cargos) {
}
