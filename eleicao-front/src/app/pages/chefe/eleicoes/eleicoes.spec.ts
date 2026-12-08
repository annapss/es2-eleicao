import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment';
import { DataBrPipe } from '../../../components/data-br.pipe';
import { EleicaoService } from '../../../services/eleicao.service';
import {
  dataNaoPassadaValidator,
  dataOcupadaValidator,
  encerramentoPosteriorValidator,
  hoje,
} from './validadores';

describe('encerramentoPosteriorValidator', () => {
  function grupo(abertura: string, encerramento: string): FormGroup {
    return new FormGroup(
      { horaAbertura: new FormControl(abertura), horaEncerramento: new FormControl(encerramento) },
      { validators: encerramentoPosteriorValidator },
    );
  }

  it('aceita encerramento depois da abertura', () => {
    expect(grupo('08:00', '17:00').valid).toBe(true);
  });

  it('rejeita encerramento antes da abertura ou no mesmo horário', () => {
    expect(grupo('17:00', '08:00').hasError('encerramentoAntes')).toBe(true);
    expect(grupo('08:00', '08:00').hasError('encerramentoAntes')).toBe(true);
  });

  it('não acusa erro enquanto um horário está vazio (o required cuida disso)', () => {
    expect(grupo('', '08:00').hasError('encerramentoAntes')).toBe(false);
  });
});

describe('dataNaoPassadaValidator', () => {
  it('aceita hoje e datas futuras', () => {
    expect(new FormControl(hoje(), dataNaoPassadaValidator).valid).toBe(true);
    expect(new FormControl('2099-01-01', dataNaoPassadaValidator).valid).toBe(true);
  });

  it('rejeita data no passado', () => {
    expect(new FormControl('2000-01-01', dataNaoPassadaValidator).hasError('dataPassada')).toBe(true);
  });
});

describe('dataOcupadaValidator', () => {
  const ocupadas = new Set(['2099-10-04']);

  it('rejeita data em que já existe eleição', () => {
    expect(new FormControl('2099-10-04', dataOcupadaValidator(() => ocupadas)).hasError('dataOcupada')).toBe(true);
  });

  it('aceita data livre', () => {
    expect(new FormControl('2099-10-05', dataOcupadaValidator(() => ocupadas)).valid).toBe(true);
  });
});

describe('DataBrPipe', () => {
  const pipe = new DataBrPipe();

  it('converte data ISO para dd/MM/yyyy sem mudar o dia', () => {
    expect(pipe.transform('2026-12-03')).toBe('03/12/2026');
    expect(pipe.transform('2026-01-01')).toBe('01/01/2026');
  });

  it('devolve vazio para valor ausente', () => {
    expect(pipe.transform(null)).toBe('');
  });
});

describe('EleicaoService', () => {
  let service: EleicaoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EleicaoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('criar faz POST em /eleicoes com os dados do formulário', () => {
    const dados = { data: '2026-12-03', turno: 1, horaAbertura: '08:00', horaEncerramento: '17:00' };
    service.criar(dados).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/eleicoes`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dados);
    req.flush({ id: 1, ...dados, status: 'AGENDADA' });
  });

  it('abrir faz POST em /eleicoes/{id}/abertura', () => {
    service.abrir(7).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/eleicoes/7/abertura`);
    expect(req.request.method).toBe('POST');
    req.flush({});
  });

  it('buscar faz GET em /eleicoes/{id}', () => {
    service.buscar(5).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/eleicoes/5`);
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('encerrar faz POST em /eleicoes/{id}/encerramento', () => {
    service.encerrar(5).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/eleicoes/5/encerramento`);
    expect(req.request.method).toBe('POST');
    req.flush({});
  });

  it('listar faz GET em /eleicoes', () => {
    service.listar().subscribe();
    const req = http.expectOne(`${environment.apiUrl}/eleicoes`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });
});
