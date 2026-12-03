package br.unirio.eleicao.eleicao.servico;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/** Cadastro do 1º e do 2º turno na mesma requisição. O 2º turno deve ter data posterior ao 1º. */
public record NovaEleicaoDoisTurnos(
        @NotNull @Valid DadosTurno primeiroTurno,
        @NotNull @Valid DadosTurno segundoTurno) {
}
