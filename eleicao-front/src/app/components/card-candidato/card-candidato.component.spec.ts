import { TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular/lazy';

import { Candidato } from '../../models/candidato';
import { CardCandidatoComponent } from './card-candidato.component';

describe('CardCandidatoComponent', () => {
  const candidato: Candidato = {
    id: 8,
    nome: 'Ana Silva',
    numero: 123,
    partido: 'ABC',
    cargo: 'GOVERNADOR',
    eleicaoId: 7,
    dataNascimento: '1990-04-15',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [IonicModule.forRoot()],
      declarations: [CardCandidatoComponent],
    });
  });

  it('mantém o card selecionável como padrão', () => {
    const fixture = TestBed.createComponent(CardCandidatoComponent);
    const selecionar = vi.fn();
    fixture.componentRef.setInput('candidato', candidato);
    fixture.componentInstance.selecionar.subscribe(selecionar);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button.card-candidato').click();

    expect(selecionar).toHaveBeenCalledWith(candidato);
  });

  it('usa o resumo administrativo sem o botão de seleção', () => {
    const fixture = TestBed.createComponent(CardCandidatoComponent);
    fixture.componentRef.setInput('candidato', candidato);
    fixture.componentRef.setInput('modoAdministracao', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.detalhes-administrativos')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('button.card-candidato')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Eleição #7');
  });
});
