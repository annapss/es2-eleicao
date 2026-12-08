package br.unirio.eleicao.apuracao.persistencia;

import br.unirio.eleicao.shared.Cargo;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ApuracaoRepository extends Repository<ApuracaoCandidato, Long> {
    @Query("select a from ApuracaoCandidato a where a.eleicaoId = :eleicaoId"
            + " and (:cargo is null or a.cargo = :cargo)"
            + " order by a.cargoOrdem, a.totalVotos desc, a.numero")
    List<ApuracaoCandidato> listar(@Param("eleicaoId") Long eleicaoId, @Param("cargo") Cargo cargo);

    interface ContagemInvalidos {
        Long getCargoId();
        long getBrancos();
        long getNulos();
    }

    @Query(value = "select cargo_id as cargoId, "
            + "sum(case when tipo = 'BRANCO' then 1 else 0 end) as brancos, "
            + "sum(case when tipo = 'NULO' then 1 else 0 end) as nulos "
            + "from voto where eleicao_id = :eleicaoId and tipo in ('BRANCO', 'NULO') group by cargo_id",
            nativeQuery = true)
    List<ContagemInvalidos> listarInvalidos(@Param("eleicaoId") Long eleicaoId);
}
