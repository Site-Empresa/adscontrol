export type Custos = { custo_direto: number; custo_indireto_pct: number; tributos_pct: number; taxas_pct: number; margem_pct: number };
const valido = (n: number) => Number.isFinite(n) && n >= 0;
export function calcularPreco(c: Custos, venda?: number) {
  if (!Object.values(c).every(valido)) throw new Error("Custos e percentuais devem ser finitos e não negativos.");
  const soma = c.tributos_pct + c.taxas_pct + c.margem_pct;
  if (soma >= 100) throw new Error("Tributos, taxas e margem devem somar menos de 100%.");
  const custo = c.custo_direto * (1 + c.custo_indireto_pct / 100);
  const sugerido = custo / (1 - soma / 100);
  const preco = venda ?? sugerido;
  if (!valido(preco)) throw new Error("Preço inválido.");
  const contribuicao = preco * (1 - (c.tributos_pct + c.taxas_pct) / 100) - c.custo_direto;
  const lucro = contribuicao - c.custo_direto * c.custo_indireto_pct / 100;
  return { sugerido, contribuicao, lucro, margem: preco ? lucro / preco * 100 : 0 };
}
export function simular(itens: Array<{ custo: Custos; preco: number; quantidade: number }>, desconto = 0, parcelas = 1, juros = 0) {
  if (!valido(desconto) || desconto > 100 || !Number.isInteger(parcelas) || parcelas < 1 || parcelas > 360 || !valido(juros)) throw new Error("Desconto, parcelas ou juros inválidos.");
  let principal = 0, lucro = 0, desejada = 0;
  for (const i of itens) {
    if (!valido(i.quantidade) || i.quantidade === 0) throw new Error("Quantidade deve ser positiva.");
    const preco = i.preco * (1 - desconto / 100);
    const r = calcularPreco(i.custo, preco);
    principal += preco * i.quantidade; lucro += r.lucro * i.quantidade;
    desejada += preco * i.quantidade * i.custo.margem_pct / 100;
  }
  const taxa = juros / 100;
  const parcela = taxa ? principal * taxa / (1 - (1 + taxa) ** -parcelas) : principal / parcelas;
  return { principal, valorFinal: parcela * parcelas, parcela, lucro, margem: principal ? lucro / principal * 100 : 0, abaixoDesejada: lucro < desejada, negativa: lucro < 0 };
}
