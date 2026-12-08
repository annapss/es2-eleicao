package br.unirio.eleicao.apuracao.web;

import br.unirio.eleicao.apuracao.servico.ApuracaoServico;
import br.unirio.eleicao.apuracao.servico.LinhaApuracao;
import br.unirio.eleicao.apuracao.servico.ResultadoFinal;
import br.unirio.eleicao.apuracao.servico.ResumoParcialCargo;
import br.unirio.eleicao.eleicao.servico.EleicaoDto;
import br.unirio.eleicao.shared.Cargo;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/apuracao")
@Tag(name = "Apuração")
public class ApuracaoController {
    private final ApuracaoServico servico;

    public ApuracaoController(ApuracaoServico servico) {
        this.servico = servico;
    }

    @Operation(summary = "Listar as eleições da apuração",
            description = "Eleições que o usuário pode acompanhar ou cujo resultado pode consultar, com status, "
                    + "data, turno e horários. Eleitor e Chefe da Seção recebem todas; o candidato recebe só as "
                    + "eleições em que concorre.")
    @GetMapping("/eleicoes")
    public List<EleicaoDto> eleicoes() {
        return servico.eleicoes();
    }

    @Operation(summary = "Acompanhar a votação",
            description = "Votos confirmados por candidato na eleição ABERTA, atualizados a cada consulta. "
                    + "Sem o filtro cargo, retorna todos os cargos, ordenados por cargo e por votos. "
                    + "Candidatos sem voto aparecem com zero. Votos pendentes não contam. "
                    + "Eleitor e Chefe da Seção veem todos os cargos. O candidato vê apenas o cargo que disputa: "
                    + "sem o filtro, recebe o próprio cargo; outro cargo, ou eleição em que não concorre, retorna 403. "
                    + "Eleição inexistente retorna 404; AGENDADA ou ENCERRADA retorna 422; cargo inválido 400.")
    @GetMapping("/eleicoes/{eleicaoId}/parcial")
    public List<LinhaApuracao> parcial(@PathVariable Long eleicaoId,
                                       @RequestParam(required = false) Cargo cargo) {
        return servico.parcial(eleicaoId, cargo);
    }

    @Operation(summary = "Consultar totalização parcial por cargo",
            description = "Lista os candidatos e os totais de votos válidos, brancos e nulos. "
                    + "Aplica as mesmas permissões e filtros da parcial por candidato.")
    @GetMapping("/eleicoes/{eleicaoId}/parcial/resumo")
    public List<ResumoParcialCargo> resumoParcial(@PathVariable Long eleicaoId,
                                                  @RequestParam(required = false) Cargo cargo) {
        return servico.resumoParcial(eleicaoId, cargo);
    }

    @Operation(summary = "Consultar o resultado final",
            description = "Disponível somente com a eleição ENCERRADA. Retorna todos os cargos, na ordem oficial, "
                    + "cada um com seus candidatos (cargo, número, partido e votos), do mais votado para o menos "
                    + "votado. Cargos sem candidatos vêm com lista vazia. Cada cargo traz o maisVotado (nulo se "
                    + "o cargo não teve votos válidos): em empate de votos vence o candidato mais velho, e o campo "
                    + "desempatePorIdade fica true; se nasceram no mesmo dia, vence o de menor número. "
                    + "Cada cargo traz situacao, totalVotos (válidos), totalBrancos e totalNulos. No 1º turno, "
                    + "só é ELEITO quem tem mais de 50% dos votos válidos do cargo. Caso contrário, "
                    + "a situação é SEGUNDO_TURNO e segundoTurno lista os dois "
                    + "mais votados (o 2º turno é cadastrado pelo Chefe da Seção). No 2º turno, o mais votado é "
                    + "ELEITO. Cargo sem votos válidos fica SEM_VOTOS. "
                    + "Eleitor, Candidato e Chefe da Seção veem "
                    + "todos os cargos. Eleição inexistente retorna 404; AGENDADA ou ABERTA retorna 422.")
    @GetMapping("/eleicoes/{eleicaoId}/resultado")
    public ResultadoFinal resultado(@PathVariable Long eleicaoId) {
        return servico.resultado(eleicaoId);
    }
}
