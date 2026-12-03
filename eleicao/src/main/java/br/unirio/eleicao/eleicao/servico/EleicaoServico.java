package br.unirio.eleicao.eleicao.servico;

import br.unirio.eleicao.auth.service.AutenticacaoServico;
import br.unirio.eleicao.eleicao.persistencia.Eleicao;
import br.unirio.eleicao.eleicao.persistencia.EleicaoRepository;
import br.unirio.eleicao.shared.ConflitoException;
import br.unirio.eleicao.shared.NaoEncontradoException;
import br.unirio.eleicao.shared.RegraDeNegocioException;
import br.unirio.eleicao.shared.StatusEleicao;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class EleicaoServico {
    private static final DateTimeFormatter DATA_BR = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final EleicaoRepository repositorio;
    private final AutenticacaoServico autenticacao;

    public EleicaoServico(EleicaoRepository repositorio, AutenticacaoServico autenticacao) {
        this.repositorio = repositorio;
        this.autenticacao = autenticacao;
    }

    @Transactional
    public EleicaoDto criar(NovaEleicao dados) {
        exigirDataFutura(dados.data(), dados.turno());
        if (!dados.horaEncerramento().isAfter(dados.horaAbertura())) {
            throw new RegraDeNegocioException("No " + dados.turno()
                    + "º turno, o horário de encerramento deve ser posterior ao de abertura");
        }
        if (repositorio.contarPorData(dados.data()) > 0) {
            throw new ConflitoException("Já existe eleição marcada para " + dados.data().format(DATA_BR)
                    + " (data do " + dados.turno() + "º turno)");
        }
        if (dados.turno() == 2 && repositorio.contarPrimeirosTurnosAntesDe(dados.data()) == 0) {
            throw new RegraDeNegocioException("O 2º turno deve ter data posterior à de um 1º turno cadastrado");
        }
        Eleicao eleicao = new Eleicao(dados.data(), dados.turno(), dados.horaAbertura(),
                dados.horaEncerramento(), autenticacao.usuarioAtual().id());
        return paraDto(repositorio.save(eleicao));
    }

    /**
     * Cadastra o 1º e o 2º turno juntos. Se qualquer um falhar, nenhum é salvo (mesma transação).
     */
    @Transactional
    public List<EleicaoDto> criarDoisTurnos(NovaEleicaoDoisTurnos dados) {
        DadosTurno primeiro = dados.primeiroTurno();
        DadosTurno segundo = dados.segundoTurno();
        exigirDataFutura(primeiro.data(), 1);
        exigirDataFutura(segundo.data(), 2);
        if (!segundo.data().isAfter(primeiro.data())) {
            throw new RegraDeNegocioException("A data do 2º turno deve ser posterior à do 1º turno");
        }
        EleicaoDto eleicaoPrimeiro = criar(new NovaEleicao(primeiro.data(), 1,
                primeiro.horaAbertura(), primeiro.horaEncerramento()));
        EleicaoDto eleicaoSegundo = criar(new NovaEleicao(segundo.data(), 2,
                segundo.horaAbertura(), segundo.horaEncerramento()));
        return List.of(eleicaoPrimeiro, eleicaoSegundo);
    }

    @Transactional
    public EleicaoDto buscar(Long id) {
        return paraDto(carregar(id));
    }

    @Transactional
    public List<EleicaoDto> listar() {
        return repositorio.findAll().stream().map(this::paraDto).toList();
    }

    @Transactional
    public EleicaoDto abrir(Long id) {
        Eleicao eleicao = carregar(id);
        exigir(eleicao, StatusEleicao.AGENDADA);
        eleicao.registrarAbertura(agora());
        return paraDto(eleicao);
    }

    @Transactional
    public EleicaoDto encerrar(Long id) {
        Eleicao eleicao = carregar(id);
        exigir(eleicao, StatusEleicao.ABERTA);
        eleicao.registrarEncerramento(agora());
        return paraDto(eleicao);
    }

    @Transactional
    public void exigirStatus(Long eleicaoId, StatusEleicao esperado) {
        exigir(carregar(eleicaoId), esperado);
    }

    /** A eleição pode ser marcada para hoje ou depois, nunca para uma data que já passou. */
    private void exigirDataFutura(LocalDate data, int turno) {
        if (data.isBefore(LocalDate.now())) {
            throw new RegraDeNegocioException("A data do " + turno + "º turno não pode estar no passado");
        }
    }

    private void exigir(Eleicao eleicao, StatusEleicao esperado) {
        if (eleicao.status() != esperado) {
            throw new RegraDeNegocioException(
                    "A eleição precisa estar " + esperado + ", mas está " + eleicao.status());
        }
    }

    private LocalDateTime agora() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }

    private Eleicao carregar(Long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new NaoEncontradoException("Eleição não encontrada"));
    }

    private EleicaoDto paraDto(Eleicao eleicao) {
        return new EleicaoDto(eleicao.id(), eleicao.dataEleicao(), eleicao.turno(),
                eleicao.horaAbertura(), eleicao.horaEncerramento(), eleicao.status());
    }
}
