import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCorp } from '@/components/corp/corp-context';
import type { Database } from '@/integrations/supabase/types';
import type { Liquidacao } from '@/lib/fin-utils';
import { paginarConsulta } from '@/lib/paginar-consulta';

export type Baixa = Database['public']['Tables']['fin_baixas']['Row'];
/** Título com as baixas ativas anexadas (cada uma na sua data, para caixa/DRE/indicadores). */
export type Lancamento = Database['public']['Tables']['fin_lancamentos']['Row'] & { baixas?: Liquidacao[] };
export const hoje = () => new Date().toLocaleDateString('en-CA');
export const moeda = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const meta = (pagina: string) => ({ meta: [{ title: `ADS CONTROL · ${pagina}` }, { name: 'description', content: `${pagina} da empresa ativa.` }, { property: 'og:title', content: `ADS CONTROL · ${pagina}` }, { property: 'og:description', content: `${pagina} da empresa ativa.` }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] });
const tabelas = ['fin_lancamentos', 'fin_contas_bancarias', 'fin_categorias', 'fin_centros_custo', 'fin_contrapartes', 'fin_orcamentos', 'fin_metas', 'fin_baixas'] as const;

function todos(tabela: typeof tabelas[number], empresaId: string) {
  return paginarConsulta((inicio, fim) => supabase.from(tabela).select('*').eq('empresa_id', empresaId).order('id').range(inicio, fim));
}

export function useFinanceiro() {
  const { empresa } = useCorp();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['financeiro', empresa.id],
    queryFn: async () => {
      const [lancamentosBrutos, contas, categorias, centros, contrapartes, orcamentos, metas, baixasBrutas] = await Promise.all(tabelas.map(t => todos(t, empresa.id)));
      const baixas = (baixasBrutas as Baixa[]).sort((x, y) => x.data_pagamento.localeCompare(y.data_pagamento) || x.created_at.localeCompare(y.created_at));
      const baixasPorLancamento = new Map<string, Liquidacao[]>();
      for (const baixa of baixas) {
        if (baixa.status !== 'ativa') continue;
        const liquidacoes = baixasPorLancamento.get(baixa.lancamento_id) ?? [];
        liquidacoes.push({ data_pagamento: baixa.data_pagamento, valor: Number(baixa.valor), conta_bancaria_id: baixa.conta_bancaria_id });
        baixasPorLancamento.set(baixa.lancamento_id, liquidacoes);
      }
      const lancamentos = (lancamentosBrutos as Lancamento[]).map(l => ({ ...l, baixas: baixasPorLancamento.get(l.id) ?? [] }));
      return { lancamentos, baixas, contas: contas as Database['public']['Tables']['fin_contas_bancarias']['Row'][], categorias: categorias as Database['public']['Tables']['fin_categorias']['Row'][], centros: centros as Database['public']['Tables']['fin_centros_custo']['Row'][], contrapartes: contrapartes as Database['public']['Tables']['fin_contrapartes']['Row'][], orcamentos: orcamentos as Database['public']['Tables']['fin_orcamentos']['Row'][], metas: metas as Database['public']['Tables']['fin_metas']['Row'][] };
    },
  });
  return { ...q, refresh: () => qc.invalidateQueries({ queryKey: ['financeiro', empresa.id] }) };
}

export const erro = (e: unknown) => {
  const x = e as { code?: string; message?: string };
  return x.code === '23505' ? 'Documento já lançado' : x.message || 'Não foi possível salvar';
};

