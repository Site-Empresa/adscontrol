/**
 * Entrada e exibição de valores em Real (BRL), comportamento único do sistema:
 * entrada numérica convencional — o que se digita é o valor em reais.
 *   62000        → 62.000,00
 *   62.000,00    → 62.000,00
 *   R$ 1.234,56  → 1.234,56
 *   1234.5       → 1.234,50 (ponto com 1–2 casas é decimal, como em planilhas)
 *   1.234        → 1.234,00 (ponto com 3 dígitos é milhar)
 * Letras e mais de 2 casas decimais são recusados (null). Negativos só são aceitos
 * com `permitirNegativo` (ex.: saldo inicial de conta no cheque especial: -1.500,00);
 * nos demais campos continuam recusados.
 * O resultado é calculado em centavos inteiros para não perder precisão.
 */
export function lerValorBRL(texto: unknown, opcoes?: { permitirNegativo?: boolean }): number | null {
  let s = String(texto ?? '').replace(/R\$|\s|\u00a0/gi, '');
  let sinal = 1;
  if (s.startsWith('-')) {
    if (!opcoes?.permitirNegativo) return null;
    sinal = -1; s = s.slice(1);
  }
  if (!s || !/^[\d.,]+$/.test(s)) return null;
  const virgula = s.lastIndexOf(','), ponto = s.lastIndexOf('.');
  let inteiro = s, decimal = '';
  if (virgula >= 0 && virgula > ponto) {
    // Padrão brasileiro: vírgula decimal, pontos de milhar.
    inteiro = s.slice(0, virgula).replace(/\./g, '');
    decimal = s.slice(virgula + 1);
  } else if (ponto >= 0) {
    const depois = s.slice(ponto + 1);
    if (virgula >= 0) { inteiro = s.slice(0, ponto).replace(/,/g, ''); decimal = depois; }
    else if ((s.match(/\./g) || []).length === 1 && depois.length <= 2) { inteiro = s.slice(0, ponto); decimal = depois; }
    else inteiro = s.replace(/\./g, '');
  }
  if (!/^\d*$/.test(inteiro) || !/^\d*$/.test(decimal) || decimal.length > 2 || (!inteiro && !decimal)) return null;
  const centavos = Number(inteiro || '0') * 100 + Number((decimal + '00').slice(0, 2));
  return Number.isFinite(centavos) ? (sinal * centavos || 0) / 100 : null;
}

/** 62000 → "62.000,00" (sem o símbolo, para o campo que já mostra "R$"). */
export const formatarBRL = (v: number) =>
  v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
