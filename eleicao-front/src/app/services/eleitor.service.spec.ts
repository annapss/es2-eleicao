import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../environments/environment';
import { EleitorService } from './eleitor.service';

describe('EleitorService', () => {
  let service: EleitorService;
  let http: HttpTestingController;

  const dados = {
    nome: 'Maria Souza',
    cpf: '12345678901',
    tituloEleitor: '123456789012',
    dataNascimento: '1990-04-15',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EleitorService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('cadastra eleitor com dados e credenciais', () => {
    const novo = { ...dados, login: 'maria', senha: 'senha-segura' };
    service.cadastrar(novo).subscribe();

    const req = http.expectOne(`${environment.apiUrl}/eleitores`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(novo);
    req.flush({ id: 1, ...dados });
  });

  it('lista e busca eleitores', () => {
    service.listar().subscribe();
    const lista = http.expectOne(`${environment.apiUrl}/eleitores`);
    expect(lista.request.method).toBe('GET');
    lista.flush([]);

    service.buscar(3).subscribe();
    const busca = http.expectOne(`${environment.apiUrl}/eleitores/3`);
    expect(busca.request.method).toBe('GET');
    busca.flush({ id: 3, ...dados });
  });

  it('atualiza e exclui pelo identificador do eleitor', () => {
    service.atualizar(3, dados).subscribe();
    const update = http.expectOne(`${environment.apiUrl}/eleitores/3`);
    expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual(dados);
    update.flush({ id: 3, ...dados });

    service.excluir(3).subscribe();
    const remove = http.expectOne(`${environment.apiUrl}/eleitores/3`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });
});
