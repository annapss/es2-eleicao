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
 * Validador do formulário inteiro: a data do 2º turno deve ser posterior à do 1º.
 * Só vale quando o grupo `segundoTurno` está habilitado (opção "Cadastrar também o 2º turno").
 * As datas vêm como "yyyy-MM-dd", que também pode ser comparado como texto.
 * Devolve { segundoTurnoAntes: true } quando a regra é violada.
 */
export const segundoTurnoPosteriorValidator: ValidatorFn = (
  form: AbstractControl,
): ValidationErrors | null => {
  const segundo = form.get('segundoTurno');
  if (!segundo || segundo.disabled) return null;
  const dataPrimeiro = form.get('primeiroTurno.data')?.value as string | null;
  const dataSegundo = segundo.get('data')?.value as string | null;
  if (!dataPrimeiro || !dataSegundo) return null;
  return dataSegundo > dataPrimeiro ? null : { segundoTurnoAntes: true };
};
