import { Pipe, PipeTransform } from '@angular/core';

/**
 * Converte uma data ISO da API ("2026-12-03") para o formato brasileiro ("03/12/2026").
 *
 * Trabalha só com o texto, sem `new Date(...)`: "2026-12-03" vira meia-noite em UTC,
 * que no Brasil ainda é o dia anterior, e a data apareceria errada.
 *
 * Uso: {{ eleicao.data | dataBr }}
 */
@Pipe({ name: 'dataBr', standalone: false })
export class DataBrPipe implements PipeTransform {
  transform(valor: string | null | undefined): string {
    if (!valor) return '';
    const [ano, mes, dia] = valor.slice(0, 10).split('-');
    return ano && mes && dia ? `${dia}/${mes}/${ano}` : valor;
  }
}
