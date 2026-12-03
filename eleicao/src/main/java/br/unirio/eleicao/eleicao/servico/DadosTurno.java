package br.unirio.eleicao.eleicao.servico;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;

/** Data e horários de um turno, usados no cadastro dos dois turnos juntos. */
public record DadosTurno(
        @NotNull LocalDate data,
        @NotNull @JsonFormat(pattern = "HH:mm") @Schema(type = "string", example = "08:00") LocalTime horaAbertura,
        @NotNull @JsonFormat(pattern = "HH:mm") @Schema(type = "string", example = "17:00") LocalTime horaEncerramento) {
}
