import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';

export function metadata(nome: string) {
  const title = `${nome} | EVOMENTIS CONTROL`;
  const content = `${nome} — gestão corporativa integrada.`;
  return { meta: [{ title }, { name: 'description', content }, { property: 'og:title', content: title }, { property: 'og:description', content }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] };
}

export function usePessoas() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['corp', 'pessoas', user?.id],
    enabled: !!user,
    queryFn: async () => {
      /* Diretório corporativo (todos os colegas ativos) + e-mail apenas quando o perfil é legível (Master). */
      const [dir, prof] = await Promise.all([supabase.rpc('corp_diretorio'), supabase.from('profiles').select('id,email')]);
      if (dir.error) throw dir.error;
      const emails = new Map((prof.data ?? []).map(p => [p.id, p.email]));
      return (dir.data ?? []).filter(p => p.ativo).map(p => ({ id: p.id, full_name: p.nome, email: emails.get(p.id) ?? null, status: 'ativo' as const }));
    },
  });
}

export const interfaces = ['direcao', 'cursos', 'financeiro'] as const;
export function erro(e: unknown) {
  return e && typeof e === 'object' && 'message' in e ? String(e.message) : 'Não foi possível concluir a operação.';
}
export const inputClass = 'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground';

