import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { environment } from '../../../../environments/environment';
import { EleitorApuracaoPage } from './apuracao.page';

describe('EleitorApuracaoPage', () => {
  const api = environment.apiUrl;
  const aberta = { id: 2, status: 'ABERTA', data: '2026-12-06', turno: 2 };
  const encerrada = { ...aberta, id: 1, status: 'ENCERRADA', turno: 1 };
  const linha = { candidatoId: 1, candidato: 'Lia', numero: 15, partido: 'ABC', cargo: 'GOVERNADOR', totalVotos: 2 };

  function criar(resultadoFinal: boolean, eleicaoId: string) {
    TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), EleitorApuracaoPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: {
          data: { resultadoFinal },
          queryParamMap: convertToParamMap({ eleicaoId }),
        } } },
      ],
    });
    const fixture = TestBed.createComponent(EleitorApuracaoPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.componentInstance.ionViewWillEnter();
    http.expectOne(api + '/votacao/eleicoes').flush([aberta, encerrada]);
    return { fixture, http };
  }

  it('abre a parcial para a eleição do atalho', () => {
    const { fixture, http } = criar(false, '2');
    http.expectOne(api + '/apuracao/eleicoes/2/parcial').flush([linha]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Governador');
    expect(fixture.nativeElement.textContent).toContain('Lia');
    expect(fixture.nativeElement.textContent).toContain('2 votos');
    http.verify();
  });

  it('mostra o resultado da eleição encerrada selecionada', () => {
    const { fixture, http } = criar(true, '1');
    http.expectOne(api + '/apuracao/eleicoes/1/resultado').flush({
      eleicaoId: 1,
      cargos: [{ cargo: 'GOVERNADOR', maisVotado: linha, candidatos: [linha] }],
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Mais votado: Lia');
    http.verify();
  });

  it('não consulta a parcial de uma eleição já encerrada', () => {
    const { fixture, http } = criar(false, '1');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Consulta indisponível');
    http.expectNone(api + '/apuracao/eleicoes/1/parcial');
    http.verify();
  });
});
