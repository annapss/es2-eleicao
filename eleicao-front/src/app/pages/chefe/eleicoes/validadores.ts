import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validador do formulário de eleição: o encerramento deve ser depois da abertura.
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
