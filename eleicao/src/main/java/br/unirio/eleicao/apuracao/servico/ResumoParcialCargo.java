package br.unirio.eleicao.apuracao.servico;

import br.unirio.eleicao.shared.Cargo;

import java.util.List;

public record ResumoParcialCargo(Cargo cargo, long totalVotos, long totalBrancos, long totalNulos,
                               List<LinhaApuracao> candidatos) {
}
