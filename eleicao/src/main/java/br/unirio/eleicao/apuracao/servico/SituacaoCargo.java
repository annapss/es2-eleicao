package br.unirio.eleicao.apuracao.servico;

/** Desfecho de um cargo no resultado final. */
public enum SituacaoCargo {
    /** Há um eleito: no 1º turno, com mais de 50% dos votos do cargo; no 2º turno, o mais votado. */
    ELEITO,
    /** 1º turno sem maioria absoluta: os dois mais votados disputam o 2º turno. */
    SEGUNDO_TURNO,
    /** O cargo não recebeu votos (ou não teve candidatos). */
    SEM_VOTOS
}
