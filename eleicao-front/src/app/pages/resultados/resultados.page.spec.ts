import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { environment } from '../../../environments/environment';
import { ResultadosPage } from './resultados.page';

describe('ResultadosPage', () => {
  const url = environment.apiUrl + '/apuracao/eleicoes';
  const base = { horaAbertura: '08:00', horaEncerramento: '17:00' };
  const antiga = { ...base, id: 1, data: '2026-12-06', turno: 1, status: 'ENCERRADA' };
  const recente = { ...base, id: 2, data: '2026-12-09', turno: 2, status: 'ENCERRADA' };
  const agendada = { ...base, id: 3, data: '2026-12-20', turno: 1, status: 'AGENDADA' };

  function criar(eleicoes: object[]) {
    TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), ResultadosPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(ResultadosPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.componentInstance.ionViewWillEnter();
    http.expectOne(url).flush(eleicoes);
    fixture.detectChanges();
    const links = () =>
      Array.from(fixture.nativeElement.querySelectorAll('a.resumo') as NodeListOf<HTMLAnchorElement>).map((a) =>
        a.getAttribute('href'),
      );
    return { fixture, http, links, texto: () => fixture.nativeElement.textContent as string };
  }

  it('lista só as eleições encerradas, da mais recente para a mais antiga', () => {
    const { http, links } = criar([antiga, agendada, recente]);

    expect(links()).toEqual(['/resultado?eleicaoId=2', '/resultado?eleicaoId=1']);
    http.verify();
  });

  it('filtra pela data escolhida e volta a mostrar todas ao limpar', () => {
    const { fixture, links, texto } = criar([antiga, recente]);

    fixture.componentInstance.data.set('2026-12-06');
    fixture.detectChanges();
    expect(links()).toEqual(['/resultado?eleicaoId=1']);
    expect(texto()).toContain('1 de 2');

    fixture.componentInstance.limparData();
    fixture.detectChanges();
    expect(links().length).toBe(2);
  });

  it('avisa quando nenhuma eleição encerrada tem a data escolhida', () => {
    const { fixture, links, texto } = criar([antiga]);

    fixture.componentInstance.data.set('2026-12-31');
    fixture.detectChanges();
    expect(links()).toEqual([]);
    expect(texto()).toContain('Nenhuma eleição encerrada nesta data');
  });

  it('sem eleição encerrada explica que o resultado sai após o encerramento', () => {
    const { texto } = criar([agendada]);

    expect(texto()).toContain('O resultado fica disponível após o encerramento da eleição.');
  });
});
