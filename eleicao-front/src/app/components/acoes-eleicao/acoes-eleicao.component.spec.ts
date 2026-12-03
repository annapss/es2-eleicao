import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { Eleicao, StatusEleicao } from '../../models/eleicao';
import { EleicaoService } from '../../services/eleicao.service';
import { MensagemService } from '../../services/mensagem.service';
import { ComponentesModule } from '../componentes.module';
import { AcoesEleicaoComponent } from './acoes-eleicao.component';

function eleicao(status: StatusEleicao): Eleicao {
  return { id: 3, data: '2026-12-03', turno: 1, horaAbertura: '08:00', horaEncerramento: '17:00', status };
}

describe('AcoesEleicaoComponent', () => {
  let fixture: ComponentFixture<AcoesEleicaoComponent>;
  let confirmar: boolean;
  const service = {
    abrir: vi.fn(() => of(eleicao('ABERTA'))),
    encerrar: vi.fn(() => of(eleicao('ENCERRADA'))),
  };
  const mensagem = {
    confirmar: vi.fn(() => Promise.resolve(confirmar)),
    sucesso: vi.fn(() => Promise.resolve()),
    erro: vi.fn(() => Promise.resolve()),
  };

  beforeEach(async () => {
    confirmar = true;
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [ComponentesModule],
      providers: [
        { provide: EleicaoService, useValue: service },
        { provide: MensagemService, useValue: mensagem },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AcoesEleicaoComponent);
  });

  function renderizar(status: StatusEleicao): string {
    fixture.componentRef.setInput('eleicao', eleicao(status));
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  it('AGENDADA mostra só "Abrir votação"', () => {
    const texto = renderizar('AGENDADA');
    expect(texto).toContain('Abrir votação');
    expect(texto).not.toContain('Encerrar votação');
  });

  it('ABERTA mostra só "Encerrar votação"', () => {
    const texto = renderizar('ABERTA');
    expect(texto).toContain('Encerrar votação');
    expect(texto).not.toContain('Abrir votação');
  });

  it('ENCERRADA não mostra botão', () => {
    renderizar('ENCERRADA');
    expect((fixture.nativeElement as HTMLElement).querySelector('ion-button')).toBeNull();
  });

  it('confirmar o encerramento chama a API e emite a eleição devolvida', async () => {
    renderizar('ABERTA');
    const emitidas: Eleicao[] = [];
    fixture.componentInstance.alterada.subscribe((e) => emitidas.push(e));

    await fixture.componentInstance.encerrar();

    expect(service.encerrar).toHaveBeenCalledWith(3);
    expect(emitidas).toEqual([eleicao('ENCERRADA')]);
    expect(mensagem.sucesso).toHaveBeenCalledWith('Votação encerrada.');
  });

  it('cancelar a confirmação não chama a API', async () => {
    confirmar = false;
    renderizar('ABERTA');
    await fixture.componentInstance.encerrar();
    expect(service.encerrar).not.toHaveBeenCalled();
  });
});
