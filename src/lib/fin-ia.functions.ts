import { entradaDocumento, analiseSchema, normalizarExtracao } from "./fin-ia-core";
import type { z } from "zod";

type EntradaDocumento = z.infer<typeof entradaDocumento>;
type EntradaAnalise = z.infer<typeof analiseSchema>;

function formatBRL(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export async function lerDocumentoFinanceiro({ data }: { data: EntradaDocumento }) {
  const parsed = entradaDocumento.parse(data);
  await new Promise((r) => setTimeout(r, 450));

  const hoje = new Date();
  const venc = new Date(hoje);
  venc.setDate(venc.getDate() + 10);
  const hojeIso = hoje.toISOString().slice(0, 10);
  const vencIso = venc.toISOString().slice(0, 10);

  const nomeLimpo = parsed.nome.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
  const isReceita = /receb|fatura|cliente|venda|nfse/i.test(nomeLimpo);
  const catSugerida =
    parsed.categorias.find((c) => (isReceita ? c.tipo === "receita" : c.tipo === "despesa")) ??
    parsed.categorias[0];
  const centroSugerido = parsed.centros[0];
  const contraparteSugerida = parsed.contrapartes[0];

  const raw = {
    tipo_documento: /nf|nota/i.test(nomeLimpo) ? "nota_fiscal" : /boleto/i.test(nomeLimpo) ? "boleto" : "outro",
    tipo_lancamento: isReceita ? "receber" : "pagar",
    contraparte: contraparteSugerida?.nome ?? "Fornecedor identificado (modo local)",
    documento_contraparte: contraparteSugerida?.documento ?? null,
    descricao: `Leitura local · ${nomeLimpo}`,
    numero_documento: `DOC-${String(Math.floor(1000 + Math.random() * 9000))}`,
    valor: 1250,
    data_emissao: hojeIso,
    data_vencimento: vencIso,
    competencia: hojeIso.slice(0, 7) + "-01",
    forma_pagamento: "boleto",
    categoria_id: catSugerida?.id ?? null,
    categoria_sugerida: catSugerida?.nome ?? null,
    centro_custo_id: centroSugerido?.id ?? null,
    centro_sugerido: centroSugerido?.nome ?? null,
    contraparte_id: contraparteSugerida?.id ?? null,
    confianca: "media",
    observacoes: "Extração simulada em modo local/mock. Revise todos os campos antes de criar o lançamento.",
  };

  return normalizarExtracao(raw, parsed);
}

export async function analisarFinanceiroIA({ data }: { data: EntradaAnalise }) {
  const parsed = analiseSchema.parse(data);
  await new Promise((r) => setTimeout(r, 400));

  const totalReceitas = parsed.mensal.reduce((s, m) => s + m.receitas, 0);
  const totalDespesas = parsed.mensal.reduce((s, m) => s + m.despesas, 0);
  const resultado = totalReceitas - totalDespesas;
  const margem = totalReceitas > 0 ? (resultado / totalReceitas) * 100 : null;
  const despesasCat = [...parsed.categorias]
    .filter((c) => c.tipo === "pagar")
    .sort((a, b) => b.valor - a.valor);
  const topCat = despesasCat[0];
  const mesMaiorDespesa = [...parsed.mensal].sort((a, b) => b.despesas - a.despesas)[0];

  const linhas = [
    "Análise gerencial (modo local)",
    "Baseada exclusivamente nos dados registrados no período. Não representa auditoria nem recomendação de pagamento.",
    "",
    `• Receitas previstas (competência): ${formatBRL(totalReceitas)}`,
    `• Despesas previstas (competência): ${formatBRL(totalDespesas)}`,
    `• Resultado gerencial (regime de competência, distinto do caixa realizado): ${formatBRL(resultado)}${margem !== null ? ` (margem de ${margem.toFixed(1)}%)` : ""}`,
    `• Contas vencidas em aberto: ${parsed.vencidas.quantidade} título(s) — a pagar ${formatBRL(parsed.vencidas.pagar)} · a receber ${formatBRL(parsed.vencidas.receber)}`,
  ];

  if (topCat) {
    linhas.push(`• Principal categoria de despesa no período: ${topCat.categoria} (${formatBRL(topCat.valor)})`);
  }
  if (mesMaiorDespesa && mesMaiorDespesa.despesas > 0) {
    linhas.push(`• Mês de maior volume de despesas previstas: ${mesMaiorDespesa.mes} (${formatBRL(mesMaiorDespesa.despesas)})`);
  }
  if (parsed.vencidas.quantidade > 0) {
    linhas.push("", "Sugestão prudente: revisar os títulos vencidos em aberto na aba Contas a Pagar e Receber para regularização ou renegociação.");
  }

  return { resumo: linhas.join("\n") };
}
