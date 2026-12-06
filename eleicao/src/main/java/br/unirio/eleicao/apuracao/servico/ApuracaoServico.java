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
        UsuarioAutenticado usuario = autenticacao.usuarioAtual();
        eleicao.exigirStatus(eleicaoId, StatusEleicao.ABERTA);
        Cargo filtro = usuario.perfil() == Perfil.CANDIDATO ? cargoDoCandidato(usuario, eleicaoId, cargo) : cargo;
        return apuracao.listar(eleicaoId, filtro).stream().map(this::paraDto).toList();
    }

    @Transactional
    public ResultadoFinal resultado(Long eleicaoId) {
        eleicao.exigirStatus(eleicaoId, StatusEleicao.ENCERRADA);
        Map<Cargo, List<ApuracaoCandidato>> porCargo = new EnumMap<>(Cargo.class);
        for (Cargo cargo : Cargo.values()) {
            porCargo.put(cargo, new ArrayList<>());
        }
        for (ApuracaoCandidato linha : apuracao.listar(eleicaoId, null)) {
            porCargo.get(linha.cargo()).add(linha);
        }
        List<ResultadoCargo> cargos = porCargo.entrySet().stream()
                .map(item -> resultadoDoCargo(item.getKey(), item.getValue()))
                .toList();
        return new ResultadoFinal(eleicaoId, cargos);
    }

    private ResultadoCargo resultadoDoCargo(Cargo cargo, List<ApuracaoCandidato> linhas) {
        List<LinhaApuracao> candidatos = linhas.stream().map(this::paraDto).toList();
        long maiorVotacao = linhas.stream().mapToLong(ApuracaoCandidato::totalVotos).max().orElse(0);
        if (maiorVotacao == 0) {
            return new ResultadoCargo(cargo, null, false, candidatos);
        }
        List<ApuracaoCandidato> empatados = linhas.stream()
                .filter(linha -> linha.totalVotos() == maiorVotacao)
                .toList();
        ApuracaoCandidato vencedor = empatados.stream()
                .min(Comparator.comparing(ApuracaoCandidato::dataNascimento)
                        .thenComparingInt(ApuracaoCandidato::numero))
                .orElseThrow();
        return new ResultadoCargo(cargo, paraDto(vencedor), empatados.size() > 1, candidatos);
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
