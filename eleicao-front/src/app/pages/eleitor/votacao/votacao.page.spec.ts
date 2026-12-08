import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { environment } from '../../../../environments/environment';
import { Eleicao } from '../../../models/eleicao';
import { VotacaoPageModule } from './votacao.module';
import { VotacaoPage } from './votacao.page';

describe('VotacaoPage', () => {
  const agendada: Eleicao = {
    id: 1, data: '2026-12-05', turno: 1, horaAbertura: '08:00', horaEncerramento: '17:00',
    status: 'AGENDADA',
  };
  const aberta: Eleicao = { ...agendada, id: 2, status: 'ABERTA' };
  const url = environment.apiUrl + '/votacao';
  const candidatos = {
    SENADOR: [{ id: 10, nome: 'Lia', numero: 101, partido: 'PA', cargo: 'SENADOR' }],
    GOVERNADOR: [
      { id: 11, nome: 'Rui', numero: 20, partido: 'PB', cargo: 'GOVERNADOR' },
      { id: 12, nome: 'Eva', numero: 30, partido: 'PC', cargo: 'GOVERNADOR' },
    ],
    PRESIDENTE: [],
  };
  let fixture: ComponentFixture<VotacaoPage>;
  let http: HttpTestingController;
  const rota = { snapshot: { queryParamMap: convertToParamMap({}) } };

  beforeEach(() => {
    rota.snapshot.queryParamMap = convertToParamMap({});
    TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), VotacaoPageModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: rota },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(VotacaoPage);
    fixture.componentInstance.ionViewWillEnter();
  });

  afterEach(() => http.verify());

  it('prioriza a eleição aberta e apresenta candidatos nas seções dos seus cargos', () => {
    http.expectOne({ method: 'GET', url: url + '/eleicoes' }).flush([agendada, aberta]);
    http.expectOne({ method: 'GET', url: url + '/2/candidatos' }).flush(candidatos);
    http.expectOne(url + '/2/situacao').flush({});
    fixture.detectChanges();

    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.querySelector('[aria-labelledby="cargo-SENADOR"]')?.textContent).toContain('Lia');
    expect(tela.querySelector('[aria-labelledby="cargo-GOVERNADOR"]')?.textContent).toContain('Rui');
    expect(tela.querySelector('[aria-labelledby="cargo-PRESIDENTE"]')).toBeNull();

    tela.querySelector('ion-select')?.dispatchEvent(new CustomEvent('ionChange', { detail: { value: 1 } }));
    fixture.detectChanges();
    expect(tela.textContent).toContain('A votação ainda não começou.');
    expect(tela.textContent).not.toContain('Lia');
    http.expectNone(url + '/1/candidatos');
  });

  it('abre a eleição indicada pelo atalho da home entre duas abertas', () => {
    const outra = { ...aberta, id: 3, data: '2026-12-06' };
    rota.snapshot.queryParamMap = convertToParamMap({ eleicaoId: '2' });
    fixture.componentInstance.ionViewWillLeave();
    http.expectOne(url + '/eleicoes');
    fixture.componentInstance.ionViewWillEnter();
    http.expectOne(url + '/eleicoes').flush([outra, aberta]);
    http.expectOne(url + '/2/candidatos').flush(candidatos);
    http.expectOne(url + '/2/situacao').flush({});
    fixture.detectChanges();
    expect(fixture.componentInstance.eleicao()?.id).toBe(2);
    http.expectNone(url + '/3/candidatos');
  });

  it('mostra mensagem de votação encerrada sem consultar candidatos', () => {
    http.expectOne(url + '/eleicoes').flush([{ ...agendada, status: 'ENCERRADA' }]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Votação encerrada.');
    http.expectNone(url + '/1/candidatos');
  });

  it('bloqueia a listagem quando a eleição fecha durante a consulta', () => {
    http.expectOne(url + '/eleicoes').flush([aberta]);
    http.expectOne(url + '/2/situacao').flush({});
    http.expectOne(url + '/2/candidatos').flush(null, { status: 422, statusText: 'Unprocessable Content' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('A eleição não está mais aberta para votar.');
    expect(fixture.nativeElement.querySelector('ion-item')).toBeNull();
  });

  it('informa quando não há eleição cadastrada', () => {
    http.expectOne(url + '/eleicoes').flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhuma eleição cadastrada');
  });

  function abrirVotacao(situacao = {}): void {
    http.expectOne(url + '/eleicoes').flush([aberta]);
    http.expectOne(url + '/2/candidatos').flush(candidatos);
    http.expectOne(url + '/2/situacao').flush(situacao);
    fixture.detectChanges();
  }

  function secao(cargo: string): HTMLElement {
    return fixture.nativeElement.querySelector(`[aria-labelledby="cargo-${cargo}"]`);
  }

  function clicarAcao(cargo: string, texto: string): void {
    const botoes = secao(cargo).querySelectorAll<HTMLElement>('ion-button');
    const botao = [...botoes].find((item) => item.textContent?.trim() === texto);
    expect(botao, texto).toBeDefined();
    botao!.click();
    fixture.detectChanges();
  }

  it('mantém uma escolha por cargo e envia somente a escolha revisada', () => {
    abrirVotacao();
    const governador = secao('GOVERNADOR');
    const botoes = governador.querySelectorAll<HTMLButtonElement>('button.card-candidato');
    secao('SENADOR').querySelector<HTMLButtonElement>('button.card-candidato')!.click();
    botoes[0].click();
    botoes[1].click();
    fixture.detectChanges();

    expect(botoes[0].getAttribute('aria-pressed')).toBe('false');
    expect(botoes[1].getAttribute('aria-pressed')).toBe('true');
    expect(secao('SENADOR').querySelector('button')?.getAttribute('aria-pressed')).toBe('true');
    http.expectNone(url + '/2/votos');

    clicarAcao('GOVERNADOR', 'Revisar escolha');
    expect(governador.textContent).toContain('Revise sua escolha');
    expect(governador.textContent).toContain('Eva');
    expect(governador.textContent).not.toContain('Rui');
    http.expectNone(url + '/2/votos');

    clicarAcao('GOVERNADOR', 'Alterar escolha');
    expect(governador.querySelectorAll('button.card-candidato')).toHaveLength(2);
    http.expectNone(url + '/2/votos');

    clicarAcao('GOVERNADOR', 'Revisar escolha');
    clicarAcao('GOVERNADOR', 'Registrar voto');
    const envio = http.expectOne({ method: 'POST', url: url + '/2/votos' });
    expect(envio.request.body).toEqual({ cargo: 'GOVERNADOR', candidatoId: 12 });
    fixture.componentInstance.registrar('GOVERNADOR');
    http.expectNone(url + '/2/votos');
    envio.flush(null, { status: 201, statusText: 'Created' });
    fixture.detectChanges();

    expect(governador.textContent).toContain('O voto está pendente de confirmação.');
    expect(governador.textContent).not.toContain('Eva');

    clicarAcao('SENADOR', 'Revisar escolha');
    clicarAcao('SENADOR', 'Registrar voto');
    const outro = http.expectOne({ method: 'POST', url: url + '/2/votos' });
    expect(outro.request.body).toEqual({ cargo: 'SENADOR', candidatoId: 10 });
    outro.flush(null, { status: 201, statusText: 'Created' });
    http.expectNone((req) => req.url.endsWith('/confirmacao'));
  });

  it('protege o sigilo e consulta a situação antes de repetir um registro com falha de comunicação', () => {
    abrirVotacao();
    secao('SENADOR').querySelector<HTMLButtonElement>('button.card-candidato')!.click();
    fixture.detectChanges();
    clicarAcao('SENADOR', 'Revisar escolha');
    clicarAcao('SENADOR', 'Registrar voto');

    http.expectOne(url + '/2/votos').error(new ProgressEvent('error'));
    fixture.detectChanges();
    const senador = secao('SENADOR');
    expect(senador.querySelector('[role="alert"]')?.textContent).toContain('conectar');
    expect(senador.textContent).not.toContain('Lia');
    expect(senador.querySelector('button.card-candidato')).toBeNull();
    fixture.componentInstance.registrar('SENADOR');
    http.expectNone(url + '/2/votos');

    clicarAcao('SENADOR', 'Atualizar situação');
    abrirVotacao({ SENADOR: 'PENDENTE' });
    expect(secao('SENADOR').textContent).toContain('pendente de confirmação');
    expect(secao('SENADOR').textContent).not.toContain('Lia');
  });

  it('informa duplicidade e bloqueia só o cargo rejeitado sem mostrar o candidato', () => {
    abrirVotacao();
    secao('SENADOR').querySelector<HTMLButtonElement>('button.card-candidato')!.click();
    fixture.detectChanges();
    clicarAcao('SENADOR', 'Revisar escolha');
    clicarAcao('SENADOR', 'Registrar voto');

    http.expectOne(url + '/2/votos').flush(
      { mensagem: 'Lia' }, { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    const senador = secao('SENADOR');
    expect(senador.querySelector('[role="alert"]')?.textContent).toContain('já registrou um voto');
    expect(senador.textContent).not.toContain('Lia');
    expect(senador.querySelector('button.card-candidato')).toBeNull();
    expect(secao('GOVERNADOR').querySelector('button.card-candidato')).not.toBeNull();
    fixture.componentInstance.registrar('SENADOR');
    http.expectNone(url + '/2/votos');
  });

  it('informa perfil inelegível e bloqueia todos os cargos após 403 no registro', () => {
    abrirVotacao();
    secao('SENADOR').querySelector<HTMLButtonElement>('button.card-candidato')!.click();
    fixture.detectChanges();
    clicarAcao('SENADOR', 'Revisar escolha');
    clicarAcao('SENADOR', 'Registrar voto');

    http.expectOne(url + '/2/votos').flush(null, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Somente eleitores cadastrados podem votar.');
    expect(fixture.nativeElement.querySelector('button.card-candidato')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Lia');
    fixture.componentInstance.registrar('SENADOR');
    http.expectNone(url + '/2/votos');
  });

  it('explica a falta de permissão ao consultar a situação e oculta as ações de voto', () => {
    http.expectOne(url + '/eleicoes').flush([aberta]);
    http.expectOne(url + '/2/candidatos').flush(candidatos);
    http.expectOne(url + '/2/situacao').flush(null, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Somente eleitores cadastrados podem votar.');
    expect(fixture.nativeElement.querySelector('button.card-candidato')).toBeNull();
  });

  it('desabilita o voto quando a eleição fecha durante o registro', () => {
    abrirVotacao();
    secao('SENADOR').querySelector<HTMLButtonElement>('button.card-candidato')!.click();
    fixture.detectChanges();
    clicarAcao('SENADOR', 'Revisar escolha');
    clicarAcao('SENADOR', 'Registrar voto');

    http.expectOne(url + '/2/votos').flush(null, { status: 422, statusText: 'Unprocessable Content' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('A eleição não está mais aberta para votar.');
    expect(fixture.nativeElement.querySelector('button.card-candidato')).toBeNull();
  });

  it('retoma pendente, revisa sem expor a escolha e confirma uma unica vez', () => {
    abrirVotacao({ GOVERNADOR: 'PENDENTE' });
    const rota = url + '/2/votos/GOVERNADOR/confirmacao';
    const governador = secao('GOVERNADOR');
    expect(governador.querySelector('button.card-candidato')).toBeNull();
    expect(governador.textContent).not.toContain('Rui');
    expect(governador.textContent).not.toContain('Eva');
    fixture.componentInstance.confirmar('GOVERNADOR');
    http.expectNone(rota);

    clicarAcao('GOVERNADOR', 'Revisar confirmação');
    expect(governador.textContent).toContain('Confirmar voto para Governador');
    expect(governador.textContent).toContain('não poderá ser alterado');
    clicarAcao('GOVERNADOR', 'Voltar');
    http.expectNone(rota);

    clicarAcao('GOVERNADOR', 'Revisar confirmação');
    clicarAcao('GOVERNADOR', 'Confirmar definitivamente');
    const envio = http.expectOne({ method: 'POST', url: rota });
    expect(envio.request.body).toBeNull();
    fixture.componentInstance.confirmar('GOVERNADOR');
    http.expectNone(rota);
    envio.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(governador.textContent).toContain('Seu voto foi contabilizado.');
    expect(governador.querySelector('ion-button')).toBeNull();
    fixture.componentInstance.revisar('GOVERNADOR');
    fixture.componentInstance.confirmar('GOVERNADOR');
    http.expectNone(rota);
    expect(secao('SENADOR').querySelector('button.card-candidato')).not.toBeNull();
  });

  it('bloqueia mudanças em um cargo confirmado antes de abrir a tela', () => {
    abrirVotacao({ GOVERNADOR: 'CONFIRMADO' });
    expect(secao('GOVERNADOR').textContent).toContain('Seu voto foi contabilizado.');
    expect(secao('GOVERNADOR').querySelector('ion-button')).toBeNull();
    expect(secao('GOVERNADOR').querySelector('button.card-candidato')).toBeNull();
  });

  it('recupera o estado confirmado se a resposta de confirmação anterior se perder', () => {
    abrirVotacao({ GOVERNADOR: 'PENDENTE' });
    const rota = url + '/2/votos/GOVERNADOR/confirmacao';
    clicarAcao('GOVERNADOR', 'Revisar confirmação');
    clicarAcao('GOVERNADOR', 'Confirmar definitivamente');
    http.expectOne(rota).error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(secao('GOVERNADOR').textContent).not.toContain('Seu voto foi contabilizado.');
    expect(secao('GOVERNADOR').querySelector('[role="alert"]')?.textContent).toContain('conectar');
    clicarAcao('GOVERNADOR', 'Confirmar definitivamente');
    http.expectOne(rota).flush(null, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(secao('GOVERNADOR').textContent).toContain('Seu voto foi contabilizado.');
  });

  function digitar(cargo: string, value: string): void {
    secao(cargo).querySelector('ion-input')!.dispatchEvent(new CustomEvent('ionInput', { detail: { value } }));
    fixture.detectChanges();
  }

  it('registra branco, recupera a pendência após atualizar e confirma o voto', () => {
    abrirVotacao();
    clicarAcao('GOVERNADOR', 'Votar em branco');
    expect(secao('GOVERNADOR').textContent).toContain('Voto em branco selecionado');
    expect(secao('GOVERNADOR').textContent).not.toContain('Votar em branco');
    expect(secao('SENADOR').textContent).toContain('Votar em branco');

    digitar('GOVERNADOR', '30');
    expect(secao('GOVERNADOR').textContent).toContain('Votar em branco');
    clicarAcao('GOVERNADOR', 'Votar em branco');
    clicarAcao('GOVERNADOR', 'Revisar escolha');
    expect(secao('GOVERNADOR').textContent).toContain('Voto em branco');
    expect(secao('GOVERNADOR').textContent).toContain('fora dos votos válidos');
    clicarAcao('GOVERNADOR', 'Registrar voto');
    const envio = http.expectOne({ method: 'POST', url: url + '/2/votos' });
    expect(envio.request.body).toEqual({ cargo: 'GOVERNADOR', tipo: 'BRANCO' });
    envio.flush(null, { status: 201, statusText: 'Created' });
    fixture.detectChanges();
    expect(secao('GOVERNADOR').textContent).not.toContain('branco');
    expect(secao('SENADOR').querySelector('button.card-candidato')).not.toBeNull();

    fixture.componentInstance.carregar();
    abrirVotacao({ GOVERNADOR: 'PENDENTE' });
    clicarAcao('GOVERNADOR', 'Revisar confirmação');
    clicarAcao('GOVERNADOR', 'Confirmar definitivamente');
    http.expectOne({ method: 'POST', url: url + '/2/votos/GOVERNADOR/confirmacao' })
      .flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(secao('GOVERNADOR').textContent).toContain('Voto confirmado');
    expect(secao('GOVERNADOR').querySelector('ion-button')).toBeNull();
  });

  it('mostra nulo só para um número completo e permite corrigir para um candidato', () => {
    abrirVotacao();
    for (const parcial of ['', '0', '0a']) {
      digitar('GOVERNADOR', parcial);
      expect(secao('GOVERNADOR').textContent).not.toContain('Número não encontrado');
      expect(fixture.componentInstance.escolhas().GOVERNADOR).toBeUndefined();
    }

    digitar('GOVERNADOR', '00');
    expect(secao('GOVERNADOR').textContent).toContain('Número não encontrado');
    clicarAcao('GOVERNADOR', 'Revisar escolha');
    expect(secao('GOVERNADOR').textContent).toContain('Voto nulo');
    clicarAcao('GOVERNADOR', 'Corrigir');

    digitar('GOVERNADOR', '30');
    clicarAcao('GOVERNADOR', 'Revisar escolha');
    expect(secao('GOVERNADOR').textContent).toContain('Eva');
    clicarAcao('GOVERNADOR', 'Registrar voto');
    const registro = http.expectOne({ method: 'POST', url: url + '/2/votos' });
    expect(registro.request.body).toEqual({ cargo: 'GOVERNADOR', candidatoId: 12 });
    registro.flush(null, { status: 201, statusText: 'Created' });
  });

  it('registra nulo sem candidato ou número digitado no envio', () => {
    abrirVotacao();
    digitar('SENADOR', '000');
    clicarAcao('SENADOR', 'Revisar escolha');
    clicarAcao('SENADOR', 'Registrar voto');
    const envio = http.expectOne({ method: 'POST', url: url + '/2/votos' });
    expect(envio.request.body).toEqual({ cargo: 'SENADOR', tipo: 'NULO' });
    envio.flush(null, { status: 201, statusText: 'Created' });
    fixture.detectChanges();
    expect(secao('SENADOR').textContent).toContain('pendente de confirmação');
    expect(secao('SENADOR').textContent).not.toContain('nulo');
    expect(fixture.componentInstance.numeros().SENADOR).toBe('');
  });
});
