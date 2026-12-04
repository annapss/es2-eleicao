import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { environment } from '../../../../environments/environment';
import { Eleicao } from '../../../models/eleicao';
import { EleitorHomePageModule } from './home.module';
import { EleitorHomePage } from './home.page';

describe('EleitorHomePage', () => {
  const agendada: Eleicao = {
    id: 3, status: 'AGENDADA', data: '2026-12-06', turno: 2, horaAbertura: '08:00', horaEncerramento: '17:00',
  };
  const aberta: Eleicao = { ...agendada, id: 2, status: 'ABERTA', turno: 1 };
  const encerrada: Eleicao = { ...aberta, id: 1, status: 'ENCERRADA', data: '2026-11-28' };
  const url = environment.apiUrl + '/votacao/eleicoes';
  let fixture: ComponentFixture<EleitorHomePage>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), EleitorHomePageModule],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(EleitorHomePage);
    http = TestBed.inject(HttpTestingController);
    fixture.componentInstance.ionViewWillEnter();
  });

  afterEach(() => http.verify());

  function atalhos(): string[] {
    const router = TestBed.inject(Router);
    return fixture.debugElement.queryAll(By.directive(RouterLink))
      .map((link) => router.serializeUrl(link.injector.get(RouterLink).urlTree!));
  }

  it('mostra a eleição aberta e encaminha cada atalho ao ID correto', () => {
    http.expectOne(url).flush([agendada, encerrada, aberta]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Aberta');
    expect(atalhos()).toEqual([
      '/eleitor/votacao?eleicaoId=2',
      '/eleitor/acompanhamento?eleicaoId=2',
      '/eleitor/resultado?eleicaoId=1',
    ]);
  });

  it('explica os estados agendado e encerrado sem liberar votação', () => {
    http.expectOne(url).flush([agendada]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('A votação ainda não começou.');
    expect(atalhos()).toEqual([]);

    fixture.componentInstance.ionViewWillEnter();
    http.expectOne(url).flush([encerrada]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Votação encerrada.');
    expect(atalhos()).toEqual(['/eleitor/resultado?eleicaoId=1']);
  });

  it('permite nova consulta após falha de comunicação', () => {
    http.expectOne(url).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível conectar');
    expect(atalhos()).toEqual([]);

    fixture.componentInstance.carregar();
    http.expectOne(url).flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nenhuma eleição cadastrada');
  });
});
