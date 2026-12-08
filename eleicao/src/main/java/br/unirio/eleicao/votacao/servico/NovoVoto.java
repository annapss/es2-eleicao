package br.unirio.eleicao.votacao.servico;

import br.unirio.eleicao.shared.Cargo;
import br.unirio.eleicao.votacao.persistencia.TipoVoto;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record NovoVoto(@NotNull Cargo cargo, @Positive Long candidatoId, TipoVoto tipo) {
    public NovoVoto {
        if (tipo == null) tipo = TipoVoto.NOMINAL;
    }

    public NovoVoto(Cargo cargo, Long candidatoId) {
        this(cargo, candidatoId, TipoVoto.NOMINAL);
    }

    @AssertTrue(message = "Informe candidatoId somente para voto nominal")
    public boolean isEscolhaValida() {
        return (tipo == TipoVoto.NOMINAL) == (candidatoId != null);
    }

    @Override
    public String toString() {
        return "NovoVoto[conteudo protegido]";
    }
}
