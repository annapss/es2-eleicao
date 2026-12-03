import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../environments/environment';
import { CandidatoService } from './candidato.service';

describe('CandidatoService', () => {
  let service: CandidatoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CandidatoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('cadastra candidato com os dados de conta, cargo, partido e eleição', () => {
    const dados = {
      nome: 'Ana Silva',
      dataNascimento: '1990-04-15',
      numero: 123,
      partidoId: 2,
      cargo: 'GOVERNADOR' as const,
      eleicaoId: 7,
      login: 'ana',
      senha: 'senha-segura',
    };

    service.cadastrar(dados).subscribe();

    const req = http.expectOne(`${environment.apiUrl}/candidatos`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dados);
    req.flush({});
  });

  it('envia filtros opcionais de eleição e cargo na listagem', () => {
    service.listar({ eleicaoId: 7, cargo: 'GOVERNADOR' }).subscribe();

    const req = http.expectOne(
      (request) =>
        request.url === `${environment.apiUrl}/candidatos` &&
        request.params.get('eleicaoId') === '7' &&
        request.params.get('cargo') === 'GOVERNADOR',
    );
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('atualiza e exclui pelo identificador do candidato', () => {
    const dados = {
      nome: 'Ana Silva',
      dataNascimento: '1990-04-15',
      numero: 123,
      partidoId: 2,
      cargo: 'GOVERNADOR' as const,
    };
    service.atualizar(5, dados).subscribe();
    const update = http.expectOne(`${environment.apiUrl}/candidatos/5`);
    expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual(dados);
    update.flush({});

    service.excluir(5).subscribe();
    const remove = http.expectOne(`${environment.apiUrl}/candidatos/5`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });
});
