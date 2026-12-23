import type { IndicadoresFinanceiros } from './fin-utils';

/** Nomes e critérios oficiais dos indicadores financeiros; usados nas telas e enviados à IA executiva. */
export const INDICADORES_FINANCEIROS: Record<keyof IndicadoresFinanceiros, { rotulo: string; criterio: string }> = {
  receitas_previstas: { rotulo: 'Receitas previstas', criterio: 'títulos a receber não cancelados com competência no período (na ausência de competência, o vencimento), pelo valor do título' },
  recebimentos_realizados: { rotulo: 'Recebimentos realizados', criterio: 'valores efetivamente recebidos, pela data do recebimento no período' },
  despesas_previstas: { rotulo: 'Despesas previstas', criterio: 'títulos a pagar não cancelados com competência no período (na ausência de competência, o vencimento), pelo valor do título' },
  pagamentos_realizados: { rotulo: 'Pagamentos realizados', criterio: 'valores efetivamente pagos, pela data do pagamento no período' },
  resultado_caixa: { rotulo: 'Resultado de caixa', criterio: 'recebimentos realizados menos pagamentos realizados no período' },
  resultado_gerencial: { rotulo: 'Resultado gerencial', criterio: 'receitas previstas menos despesas previstas no período (regime de competência)' },
  contas_vencidas_pagar: { rotulo: 'Contas vencidas a pagar', criterio: 'saldo em aberto de obrigações a pagar com vencimento anterior a hoje' },
  contas_vencidas_receber: { rotulo: 'Contas vencidas a receber', criterio: 'saldo em aberto de títulos a receber com vencimento anterior a hoje' },
};

export const GLOSSARIO_FINANCEIRO_IA =
  'Critérios dos indicadores financeiros (use exatamente estes nomes e não os confunda): ' +
  Object.values(INDICADORES_FINANCEIROS).map((i) => `${i.rotulo.toUpperCase()} = ${i.criterio}`).join('; ') +
  '. Cancelados nunca entram. Vencimento, competência e data de pagamento são datas distintas. Previsto não é realizado, e resultado de caixa não é resultado gerencial.';
