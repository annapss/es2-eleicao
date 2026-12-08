package br.unirio.eleicao.apuracao.servico;

import br.unirio.eleicao.apuracao.persistencia.ApuracaoCandidato;
import br.unirio.eleicao.apuracao.persistencia.ApuracaoRepository;
import br.unirio.eleicao.auth.service.AutenticacaoServico;
import br.unirio.eleicao.auth.service.UsuarioAutenticado;
import br.unirio.eleicao.candidato.servico.CandidatoDto;
import br.unirio.eleicao.candidato.servico.CandidatoServico;
import br.unirio.eleicao.eleicao.servico.EleicaoDto;
import br.unirio.eleicao.eleicao.servico.EleicaoServico;
import br.unirio.eleicao.shared.Cargo;
import br.unirio.eleicao.shared.Perfil;
import br.unirio.eleicao.shared.StatusEleicao;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Service
public class ApuracaoServico {
    private final ApuracaoRepository apuracao;
    private final EleicaoServico eleicao;
    private final CandidatoServico candidatos;
    private final AutenticacaoServico autenticacao;

    public ApuracaoServico(ApuracaoRepository apuracao, EleicaoServico eleicao, CandidatoServico candidatos,
                           AutenticacaoServico autenticacao) {
        this.apuracao = apuracao;
        this.eleicao = eleicao;
        this.candidatos = candidatos;
        this.autenticacao = autenticacao;
    }

    @Transactional
    public List<EleicaoDto> eleicoes() {
        UsuarioAutenticado usuario = autenticacao.usuarioAtual();
        List<EleicaoDto> todas = eleicao.listar();
        if (usuario.perfil() != Perfil.CANDIDATO) {
            return todas;
        }
        return todas.stream()
                .filter(e -> candidatos.buscarPorUsuario(usuario.id(), e.id()).isPresent())
                .toList();
    }

    @Transactional
    public List<LinhaApuracao> parcial(Long eleicaoId, Cargo cargo) {
        Cargo filtro = validarParcial(eleicaoId, cargo);
        return apuracao.listar(eleicaoId, filtro).stream().map(this::paraDto).toList();
    }

    @Transactional
    public List<ResumoParcialCargo> resumoParcial(Long eleicaoId, Cargo cargo) {
        Cargo filtro = validarParcial(eleicaoId, cargo);
        var invalidos = invalidosPorCargo(eleicaoId);
        return agruparCandidatos(eleicaoId, filtro).entrySet().stream()
                .filter(item -> (filtro == null || filtro == item.getKey())
                        && (!item.getValue().isEmpty() || invalidos.containsKey(item.getKey())))
                .map(item -> {
                    Contagem contagem = invalidos.getOrDefault(item.getKey(), Contagem.VAZIA);
                    List<LinhaApuracao> candidatos = item.getValue().stream().map(this::paraDto).toList();
                    long validos = candidatos.stream().mapToLong(LinhaApuracao::totalVotos).sum();
                    return new ResumoParcialCargo(item.getKey(), validos, contagem.brancos(), contagem.nulos(), candidatos);
                })
                .toList();
    }

    @Transactional
    public ResultadoFinal resultado(Long eleicaoId) {
        eleicao.exigirStatus(eleicaoId, StatusEleicao.ENCERRADA);
        int turno = eleicao.buscar(eleicaoId).turno();
        var invalidos = invalidosPorCargo(eleicaoId);
        List<ResultadoCargo> cargos = agruparCandidatos(eleicaoId, null).entrySet().stream()
                .map(item -> resultadoDoCargo(item.getKey(), item.getValue(), turno,
                        invalidos.getOrDefault(item.getKey(), Contagem.VAZIA)))
                .toList();
        return new ResultadoFinal(eleicaoId, turno, cargos);
    }

    private Cargo validarParcial(Long eleicaoId, Cargo cargo) {
        UsuarioAutenticado usuario = autenticacao.usuarioAtual();
        eleicao.exigirStatus(eleicaoId, StatusEleicao.ABERTA);
        return usuario.perfil() == Perfil.CANDIDATO ? cargoDoCandidato(usuario, eleicaoId, cargo) : cargo;
    }

    private Map<Cargo, List<ApuracaoCandidato>> agruparCandidatos(Long eleicaoId, Cargo filtro) {
        Map<Cargo, List<ApuracaoCandidato>> porCargo = new EnumMap<>(Cargo.class);
        for (Cargo cargo : Cargo.values()) {
            porCargo.put(cargo, new ArrayList<>());
        }
        for (ApuracaoCandidato linha : apuracao.listar(eleicaoId, filtro)) {
            porCargo.get(linha.cargo()).add(linha);
        }
        return porCargo;
    }

    private Map<Cargo, Contagem> invalidosPorCargo(Long eleicaoId) {
        Map<Cargo, Contagem> totais = new EnumMap<>(Cargo.class);
        for (var linha : apuracao.listarInvalidos(eleicaoId)) {
            totais.put(Cargo.deId(linha.getCargoId()), new Contagem(linha.getBrancos(), linha.getNulos()));
        }
        return totais;
    }

    private record Contagem(long brancos, long nulos) {
        private static final Contagem VAZIA = new Contagem(0, 0);
    }

    /**
     * Ordem de classificação: mais votos primeiro; em empate de votos, o mais velho;
     * se nasceram no mesmo dia, o de menor número.
     */
    private static final Comparator<ApuracaoCandidato> CLASSIFICACAO =
            Comparator.comparingLong(ApuracaoCandidato::totalVotos).reversed()
                    .thenComparing(ApuracaoCandidato::dataNascimento,
                            Comparator.nullsLast(Comparator.naturalOrder()))
                    .thenComparingInt(ApuracaoCandidato::numero);

    /**
     * No 1º turno, só é eleito quem tem mais de 50% dos votos do cargo; sem isso, os dois
     * primeiros colocados vão para o 2º turno (que o Chefe da Seção cadastra). No 2º turno,
     * é eleito o mais votado. Vale para todos os cargos.
     */
    private ResultadoCargo resultadoDoCargo(Cargo cargo, List<ApuracaoCandidato> linhas, int turno, Contagem invalidos) {
        List<LinhaApuracao> candidatos = linhas.stream().map(this::paraDto).toList();
        long totalVotos = linhas.stream().mapToLong(ApuracaoCandidato::totalVotos).sum();
        if (totalVotos == 0) {
            return new ResultadoCargo(cargo, SituacaoCargo.SEM_VOTOS, 0, null, false, null, List.of(), candidatos, invalidos.brancos(), invalidos.nulos());
        }
        List<ApuracaoCandidato> classificados = linhas.stream().sorted(CLASSIFICACAO).toList();
        ApuracaoCandidato primeiro = classificados.get(0);
        boolean empateNoPrimeiro = classificados.size() > 1
                && classificados.get(1).totalVotos() == primeiro.totalVotos();
        LinhaApuracao maisVotado = paraDto(primeiro);

        boolean maioriaAbsoluta = primeiro.totalVotos() * 2 > totalVotos;
        if (turno == 2 || maioriaAbsoluta) {
            return new ResultadoCargo(cargo, SituacaoCargo.ELEITO, totalVotos, maisVotado, empateNoPrimeiro,
                    maisVotado, List.of(), candidatos, invalidos.brancos(), invalidos.nulos());
        }
        List<LinhaApuracao> segundoTurno = classificados.stream().limit(2).map(this::paraDto).toList();
        return new ResultadoCargo(cargo, SituacaoCargo.SEGUNDO_TURNO, totalVotos, maisVotado, empateNoPrimeiro,
                null, segundoTurno, candidatos, invalidos.brancos(), invalidos.nulos());
    }

    private Cargo cargoDoCandidato(UsuarioAutenticado usuario, Long eleicaoId, Cargo pedido) {
        Cargo proprio = candidatos.buscarPorUsuario(usuario.id(), eleicaoId)
                .map(CandidatoDto::cargo)
                .orElseThrow(() -> new AccessDeniedException("Candidato não concorre nesta eleição"));
        if (pedido != null && pedido != proprio) {
            throw new AccessDeniedException("Candidato só acompanha o cargo que disputa");
        }
        return proprio;
    }

    private LinhaApuracao paraDto(ApuracaoCandidato linha) {
        return new LinhaApuracao(linha.cargo(), linha.candidatoId(), linha.numero(), linha.nome(),
                linha.partido(), linha.totalVotos());
    }
}
