package br.unirio.eleicao.eleicao.persistencia;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;

public interface EleicaoRepository extends JpaRepository<Eleicao, Long> {
    /** Eleições de qualquer turno marcadas na data: uma data só comporta uma eleição. */
    @Query("select count(e) from Eleicao e where e.dataEleicao = :data")
    long contarPorData(@Param("data") LocalDate data);

    @Query("select count(e) from Eleicao e where e.turno = 1 and e.dataEleicao < :data")
    long contarPrimeirosTurnosAntesDe(@Param("data") LocalDate data);
}
