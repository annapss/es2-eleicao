package br.unirio.eleicao.eleicao.web;

import br.unirio.eleicao.eleicao.servico.EleicaoDto;
import br.unirio.eleicao.eleicao.servico.EleicaoServico;
import br.unirio.eleicao.eleicao.servico.NovaEleicao;
import br.unirio.eleicao.eleicao.servico.NovaEleicaoDoisTurnos;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/eleicoes")
@Tag(name = "Eleição")
public class EleicaoController {

    private final EleicaoServico servico;

    public EleicaoController(EleicaoServico servico) {
        this.servico = servico;
    }

    @Operation(summary = "Cadastrar eleição",
            description = "A eleição nasce AGENDADA. Data no passado ou encerramento anterior à abertura retornam 422; "
                    + "data já ocupada por outra eleição retorna 409. "
                    + "Um 2º turno precisa de um 1º turno com data anterior já cadastrado (senão 422).")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EleicaoDto criar(@Valid @RequestBody NovaEleicao dados) {
        return servico.criar(dados);
    }

    @Operation(summary = "Cadastrar 1º e 2º turno juntos",
            description = "Cria as duas eleições AGENDADAS na mesma transação: se uma falhar, nenhuma é salva. "
                    + "Data no passado ou data do 2º turno igual ou anterior à do 1º retornam 422; "
                    + "data já ocupada por outra eleição retorna 409.")
    @PostMapping("/dois-turnos")
    @ResponseStatus(HttpStatus.CREATED)
    public List<EleicaoDto> criarDoisTurnos(@Valid @RequestBody NovaEleicaoDoisTurnos dados) {
        return servico.criarDoisTurnos(dados);
    }

    @Operation(summary = "Listar eleições")
    @GetMapping
    public List<EleicaoDto> listar() {
        return servico.listar();
    }

    @Operation(summary = "Consultar a situação de uma eleição",
            description = "Retorna status, data, turno e horários. Eleição inexistente retorna 404.")
    @GetMapping("/{id}")
    public EleicaoDto buscar(@PathVariable Long id) {
        return servico.buscar(id);
    }

    @Operation(summary = "Abrir a votação",
            description = "Só abre eleição AGENDADA; outro status retorna 422. O status passa para ABERTA.")
    @PostMapping("/{id}/abertura")
    public EleicaoDto abrir(@PathVariable Long id) {
        return servico.abrir(id);
    }

    @Operation(summary = "Encerrar a votação",
            description = "Só encerra eleição ABERTA; outro status retorna 422. O status passa para ENCERRADA.")
    @PostMapping("/{id}/encerramento")
    public EleicaoDto encerrar(@PathVariable Long id) {
        return servico.encerrar(id);
    }
}
