import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { IonicModule, Platform, RefresherCustomEvent } from '@ionic/angular/lazy';

import { environment } from '../../../environments/environment';
import { Perfil } from '../../models/perfil';
import { AuthService } from '../../services/auth.service';
import { ApuracaoPage, MENSAGEM_CARGO_NEGADO } from './apuracao.page';

describe('ApuracaoPage', () => {
  const api = environment.apiUrl;
  const aberta = { id: 2, status: 'ABERTA', data: '2026-12-06', turno: 2 };
  const encerrada = { ...aberta, id: 1, status: 'ENCERRADA', turno: 1 };
  const segundoTurnoEncerrado = { ...encerrada, id: 3, turno: 2, data: '2026-11-29' };
  const linha = { candidatoId: 1, candidato: 'Lia', numero: 15, partido: 'ABC', cargo: 'GOVERNADOR', totalVotos: 2 };
  const outra = { ...linha, candidatoId: 2, candidato: 'Rui', numero: 25, totalVotos: 1 };

  const resumo = (candidatos = [linha]) => [{
    cargo: 'GOVERNADOR',
    candidatos,
    totalVotos: candidatos.reduce((total, candidato) => total + candidato.totalVotos, 0),
    totalBrancos: 1,
    totalNulos: 2,
  }];

  function criar(resultadoFinal: boolean, eleicaoId: string | null, perfil: Perfil = 'ELEITOR', computador = false) {
    TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), ApuracaoPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { perfil: signal(perfil) } },
        { provide: ActivatedRoute, useValue: { snapshot: {
          data: { resultadoFinal },
          queryParamMap: convertToParamMap(eleicaoId ? { eleicaoId } : {}),
        } } },
      ],
    });
    // Usa o Platform real (a navegação do cabeçalho depende dele) e só simula computador ou celular.
    vi.spyOn(TestBed.inject(Platform), 'is').mockImplementation((plataforma) => plataforma === 'desktop' && computador);
    const fixture = TestBed.createComponent(ApuracaoPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.componentInstance.ionViewWillEnter();
    http.expectOne(api + '/apuracao/eleicoes').flush([aberta, encerrada, segundoTurnoEncerrado]);
    return { fixture, http, texto: () => fixture.nativeElement.textContent as string };
  }

  it('FE-25: mostra os votos de cada cargo da eleição aberta', () => {
    const { fixture, http, texto } = criar(false, '2');
    http.expectOne(api + '/apuracao/eleicoes/2/parcial/resumo').flush(resumo([linha, outra]));
    fixture.detectChanges();
    expect(texto()).toContain('Válidos: 3');
    expect(texto()).toContain('Brancos: 1');
    expect(texto()).toContain('Nulos: 2');

    expect(texto()).toContain('Governador');
    expect(texto()).toContain('Lia');
    expect(texto()).toContain('2 votos');
    expect(texto()).toContain('1 voto');
    http.verify();
  });

  it('FE-25: sem atalho, escolhe a eleição aberta', () => {
    const { fixture, http, texto } = criar(false, null);
    http.expectOne(api + '/apuracao/eleicoes/2/parcial/resumo').flush(resumo([linha]));
    fixture.detectChanges();

    expect(texto()).toContain('Lia');
    http.verify();
  });

  it('FE-25: puxar a tela consulta de novo, mantém os dados e fecha o indicador', () => {
    const { fixture, http, texto } = criar(false, '2');
    http.expectOne(api + '/apuracao/eleicoes/2/parcial/resumo').flush(resumo([linha]));
    const complete = vi.fn();

    fixture.componentInstance.atualizar({ detail: { complete } } as unknown as RefresherCustomEvent);
    fixture.detectChanges();
    expect(texto()).toContain('2 votos');
    expect(fixture.componentInstance.carregando()).toBe(false);

    http.expectOne(api + '/apuracao/eleicoes').flush([aberta, encerrada]);
    http.expectOne(api + '/apuracao/eleicoes/2/parcial/resumo').flush(resumo([{ ...linha, totalVotos: 3 }]));
    fixture.detectChanges();

    expect(texto()).toContain('3 votos');
    expect(complete).toHaveBeenCalledTimes(1);
    http.verify();
  });

  it('FE-25: no computador mostra o botão "Atualizar", que consulta de novo', () => {
    const { fixture, http, texto } = criar(false, '2', 'ELEITOR', true);
    http.expectOne(api + '/apuracao/eleicoes/2/parcial/resumo').flush(resumo([linha]));
    fixture.detectChanges();

    const botao: HTMLElement = fixture.nativeElement.querySelector('.botao-atualizar');
    expect(botao).not.toBeNull();
    expect(texto()).toContain('Use o botão "Atualizar"');

    botao.click();
    http.expectOne(api + '/apuracao/eleicoes').flush([aberta, encerrada]);
    http.expectOne(api + '/apuracao/eleicoes/2/parcial/resumo').flush(resumo([{ ...linha, totalVotos: 5 }]));
    fixture.detectChanges();

    expect(texto()).toContain('5 votos');
    http.verify();
  });

  it('FE-25: no celular não mostra o botão, só o puxar para atualizar', () => {
    const { fixture, http, texto } = criar(false, '2');
    http.expectOne(api + '/apuracao/eleicoes/2/parcial/resumo').flush(resumo([linha]));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.botao-atualizar')).toBeNull();
    expect(texto()).toContain('Puxe a tela para baixo');
    http.verify();
  });

  it('FE-25: não consulta a parcial de uma eleição já encerrada', () => {
    const { fixture, http, texto } = criar(false, '1');
    fixture.detectChanges();

    expect(texto()).toContain('Consulta indisponível');
    http.expectNone(api + '/apuracao/eleicoes/1/parcial/resumo');
    http.verify();
  });

  it('FE-26: o candidato vê o cargo que disputa', () => {
    const { fixture, http, texto } = criar(false, '2', 'CANDIDATO');
    http.expectOne(api + '/apuracao/eleicoes/2/parcial/resumo').flush(resumo([linha]));
    fixture.detectChanges();

    expect(texto()).toContain('Você acompanha o cargo que disputa: Governador');
    http.verify();
  });

  it('FE-26: o 403 de cargo negado vira mensagem na tela', () => {
    const { fixture, http, texto } = criar(false, '2', 'CANDIDATO');
    http.expectOne(api + '/apuracao/eleicoes/2/parcial/resumo')
      .flush({ status: 403, mensagem: 'Candidato só acompanha o cargo que disputa' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();

    expect(texto()).toContain(MENSAGEM_CARGO_NEGADO);
    http.verify();
  });

  it('FE-27 e FE-28: 1º turno com mais de 50% destaca o eleito', () => {
    const { fixture, http, texto } = criar(true, '1');
    http.expectOne(api + '/apuracao/eleicoes/1/resultado').flush({
      eleicaoId: 1,
      turno: 1,
      cargos: [{
        cargo: 'GOVERNADOR', situacao: 'ELEITO', totalVotos: 3, totalBrancos: 1, totalNulos: 2, maisVotado: linha, eleito: linha,
        desempatePorIdade: false, segundoTurno: [], candidatos: [linha, outra],
      }],
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.vencedor').textContent).toContain('Lia');
    expect(texto()).toContain('Eleito no 1º turno, com mais de 50% dos votos válidos.');
    expect(texto()).toContain('66,7%');
    expect(fixture.nativeElement.querySelectorAll('.item-vencedor').length).toBe(1);
    expect(fixture.nativeElement.querySelector('.segundo-turno')).toBeNull();
    expect(texto()).not.toContain('Empate em votos');
    http.verify();
  });

  it('1º turno sem maioria absoluta mostra os dois que vão para o 2º turno', () => {
    const { fixture, http, texto } = criar(true, '1');
    const terceiro = { ...outra, candidatoId: 3, candidato: 'Ivo', numero: 35 };
    http.expectOne(api + '/apuracao/eleicoes/1/resultado').flush({
      eleicaoId: 1,
      turno: 1,
      cargos: [{
        cargo: 'GOVERNADOR', situacao: 'SEGUNDO_TURNO', totalVotos: 4, maisVotado: linha, eleito: null,
        desempatePorIdade: false, segundoTurno: [linha, outra], candidatos: [linha, outra, terceiro],
      }],
    });
    fixture.detectChanges();

    const bloco: HTMLElement = fixture.nativeElement.querySelector('.segundo-turno');
    expect(bloco.textContent).toContain('Vai para o 2º turno');
    expect(bloco.textContent).toContain('Lia');
    expect(bloco.textContent).toContain('Rui');
    expect(bloco.textContent).not.toContain('Ivo');
    expect(bloco.textContent).toContain('50,0%');
    expect(texto()).toContain('O 2º turno é cadastrado pelo Chefe da Seção.');
    expect(fixture.nativeElement.querySelector('.vencedor')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('ion-badge').length).toBe(2);
    http.verify();
  });

  it('FE-28: no 2º turno avisa quando o empate foi decidido pela idade', () => {
    const { fixture, http, texto } = criar(true, '3');
    http.expectOne(api + '/apuracao/eleicoes/3/resultado').flush({
      eleicaoId: 3,
      turno: 2,
      cargos: [{
        cargo: 'GOVERNADOR', situacao: 'ELEITO', totalVotos: 4, maisVotado: linha, eleito: linha,
        desempatePorIdade: true, segundoTurno: [], candidatos: [linha, { ...outra, totalVotos: 2 }],
      }],
    });
    fixture.detectChanges();

    expect(texto()).toContain('Empate em votos: venceu o candidato mais velho.');
    expect(texto()).not.toContain('Eleito no 1º turno');
    http.verify();
  });

  it('FE-28: cargo sem votos não tem eleito', () => {
    const { fixture, http, texto } = criar(true, '1');
    const semVoto = { ...linha, totalVotos: 0 };
    http.expectOne(api + '/apuracao/eleicoes/1/resultado').flush({
      eleicaoId: 1,
      turno: 1,
      cargos: [{
        cargo: 'GOVERNADOR', situacao: 'SEM_VOTOS', totalVotos: 0, maisVotado: null, eleito: null,
        desempatePorIdade: false, segundoTurno: [], candidatos: [semVoto],
      }],
    });
    fixture.detectChanges();

    expect(texto()).toContain('Nenhum voto válido neste cargo');
    expect(fixture.nativeElement.querySelector('.vencedor')).toBeNull();
    expect(fixture.nativeElement.querySelector('.segundo-turno')).toBeNull();
    http.verify();
  });

  it('FE-27: antes do encerramento explica que o resultado não está disponível', () => {
    const { fixture, http, texto } = criar(true, '2');
    fixture.detectChanges();

    expect(texto()).toContain('O resultado fica disponível após o encerramento da eleição.');
    http.expectNone(api + '/apuracao/eleicoes/2/resultado');
    http.verify();
  });
});
