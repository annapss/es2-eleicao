import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validador de um turno: o encerramento deve ser depois da abertura.
 * As horas vêm como texto "HH:mm", que pode ser comparado diretamente ("08:00" < "17:00").
 * Devolve { encerramentoAntes: true } quando a regra é violada.
 */
export const encerramentoPosteriorValidator: ValidatorFn = (
  grupo: AbstractControl,
): ValidationErrors | null => {
  const abertura = grupo.get('horaAbertura')?.value as string | null;
  const encerramento = grupo.get('horaEncerramento')?.value as string | null;
  if (!abertura || !encerramento) return null;
  return encerramento > abertura ? null : { encerramentoAntes: true };
};

/**
 * Data de hoje no formato "yyyy-MM-dd", no fuso do aparelho.
 * (Não usa toISOString(), que converte para UTC e à noite já daria o dia seguinte.)
 */
export function hoje(): string {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/**
 * Validador de campo de data: não aceita data no passado (hoje é permitido).
 * Devolve { dataPassada: true } quando a data é anterior a hoje.
 */
export const dataNaoPassadaValidator: ValidatorFn = (
  controle: AbstractControl,
): ValidationErrors | null => {
  const data = controle.value as string | null;
  return data && data < hoje() ? { dataPassada: true } : null;
};

/**
 * Validador de campo de data: não aceita data em que já existe eleição marcada.
 * `datasOcupadas` é lido a cada validação, então a lista pode chegar da API depois.
 * Devolve { dataOcupada: true } quando a data já está em uso.
 */
export function dataOcupadaValidator(datasOcupadas: () => ReadonlySet<string>): ValidatorFn {
  return (controle: AbstractControl): ValidationErrors | null => {
    const data = controle.value as string | null;
    return data && datasOcupadas().has(data) ? { dataOcupada: true } : null;
  };
}

/**
 * Validador do campo de data do 2º turno: deve ser posterior à data do 1º turno.
 * Fica no próprio campo (form.segundoTurno.data) para o erro aparecer nele; lê a data
 * do 1º turno subindo dois níveis (data → grupo segundoTurno → formulário).
 * As datas vêm como "yyyy-MM-dd", que pode ser comparado como texto.
 * Devolve { segundoTurnoAntes: true } quando a regra é violada.
 */
export const segundoTurnoPosteriorValidator: ValidatorFn = (
  controle: AbstractControl,
): ValidationErrors | null => {
  const dataSegundo = controle.value as string | null;
  const dataPrimeiro = controle.parent?.parent?.get('primeiroTurno.data')?.value as string | null;
  if (!dataPrimeiro || !dataSegundo) return null;
  return dataSegundo > dataPrimeiro ? null : { segundoTurnoAntes: true };
};
