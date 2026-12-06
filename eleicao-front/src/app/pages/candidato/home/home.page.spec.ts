import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { environment } from '../../../../environments/environment';
import { Eleicao } from '../../../models/eleicao';
import { CandidatoHomePageModule } from './home.module';
import { CandidatoHomePage } from './home.page';

describe('CandidatoHomePage', () => {
  const aberta: Eleicao = {
    id: 2, status: 'ABERTA', data: '2026-12-06', turno: 1, horaAbertura: '08:00', horaEncerramento: '17:00',
  };
  const encerrada: Eleicao = { ...aberta, id: 1, status: 'ENCERRADA', data: '2026-11-28' };
  const url = environment.apiUrl + '/apuracao/eleicoes';
  let fixture: ComponentFixture<CandidatoHomePage>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), CandidatoHomePageModule],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(CandidatoHomePage);
    http = TestBed.inject(HttpTestingController);
    fixture.componentInstance.ionViewWillEnter();
  });

  afterEach(() => http.verify());

  function atalhos(): string[] {
    const router = TestBed.inject(Router);
    return fixture.debugElement.queryAll(By.directive(RouterLink))
      .map((link) => router.serializeUrl(link.injector.get(RouterLink).urlTree!));
  }

  it('mostra a eleição aberta e leva ao acompanhamento e ao resultado', () => {
    http.expectOne(url).flush([encerrada, aberta]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Aberta');
    expect(atalhos()).toEqual(['/candidato/acompanhamento?eleicaoId=2', '/resultado?eleicaoId=1']);
  });

  it('desabilita os atalhos sem eleição aberta nem encerrada', () => {
    http.expectOne(url).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Você ainda não concorre em nenhuma eleição');
    expect(atalhos()).toEqual([]);
  });

  it('mostra o erro da API com a opção de tentar novamente', () => {
    http.expectOne(url).flush(null, { status: 0, statusText: 'Unknown Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-mensagem-erro')).not.toBeNull();
  });
});
