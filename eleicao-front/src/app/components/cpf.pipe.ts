import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'cpf', standalone: false })
export class CpfPipe implements PipeTransform {
  transform(valor: string | null | undefined): string {
    if (!valor) return '';
    const digitos = valor.replace(/\D/g, '');
    if (digitos.length !== 11) return valor;
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
  }
}
