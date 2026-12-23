import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCorp } from '@/components/corp/corp-context';
import { toast } from 'sonner';
import type { Database } from '@/integrations/supabase/types';

export type Tables = Database['public']['Tables'];
export type Row<T extends keyof Tables> = Tables[T]['Row'];
export const meta = (pagina: string, content: string) => ({ meta: [{ title: `${pagina} | EVOMENTIS CONTROL` }, { name: 'description', content }, { property: 'og:title', content: `${pagina} | EVOMENTIS CONTROL` }, { property: 'og:description', content }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] });

export function useRows<T extends keyof Tables>(table: T) {
  const { empresa } = useCorp();
  return useQuery({
    queryKey: ['fin-comercial', empresa.id, table],
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select('*').eq('empresa_id' as never, empresa.id as never);
      if (error) throw error;
      return (data ?? []) as unknown as Row<T>[];
    },
  });
}

export function useAction() {
  const qc = useQueryClient(); const { empresa } = useCorp();
  return useMutation({ mutationFn: async (fn: () => Promise<void>) => fn(), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['fin-comercial', empresa.id] }); toast.success('Operação concluída.'); }, onError: (e: Error) => toast.error(e.message) });
}

export async function usuarioId() { const { data, error } = await supabase.auth.getUser(); if (error || !data.user) throw new Error('Sessão expirada.'); return data.user.id; }

export async function upload(file: File, empresa: string, pasta: 'ia' | 'fiscal') {
  const permitido = pasta === 'ia' ? /^(application\/pdf|image\/(png|jpeg|webp))$/ : /^(application\/pdf|application\/xml|text\/xml)$/;
  if (!permitido.test(file.type) && !(pasta === 'fiscal' && /\.xml$/i.test(file.name))) throw new Error('Formato de arquivo não permitido.');
  if (file.size > 15 * 1024 * 1024) throw new Error('Arquivo deve ter até 15 MB.');
  const path = `${empresa}/${pasta}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, '_')}`;
  const { error } = await supabase.storage.from('financeiro-docs').upload(path, file); if (error) throw error; return path;
}

export async function gerarConta(empresa: string, origem: 'compra' | 'nota_fiscal', origemId: string, dados: { tipo: string; descricao: string; valor: number; data_vencimento: string; contraparte_id?: string | null; categoria_id?: string | null; centro_custo_id?: string | null }) {
  const { data, error } = await supabase.from('fin_lancamentos').insert({ ...dados, empresa_id: empresa, origem, origem_id: origemId }).select('id').single();
  if (error?.code === '23505') {
    // Reaproveita a obrigação ativa (canceladas ficam só no histórico).
    const existing = await supabase.from('fin_lancamentos').select('id').eq('empresa_id', empresa).eq('origem', origem).eq('origem_id', origemId).neq('status', 'cancelado').limit(1).single();
    if (existing.error) throw existing.error; toast.info('Conta já gerada / vinculada.'); return existing.data.id;
  }
  if (error) throw error; return data.id;
}

