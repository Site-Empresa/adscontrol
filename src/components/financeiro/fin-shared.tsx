import type { ReactNode } from 'react';
import { EmptyState, Button } from '@/components/ui-kit';
import type { Baixa, Lancamento, useFinanceiro } from '@/components/financeiro/fin-shared-utils';

export type { Baixa, Lancamento };

export function Estado({ q, children }: { q: ReturnType<typeof useFinanceiro>; children: ReactNode }) {
  if (q.isPending) return <p role="status">Carregando financeiro…</p>;
  if (q.error) return <EmptyState title="Não foi possível carregar" description={q.error.message} action={<Button onClick={() => void q.refetch()}>Tentar novamente</Button>} />;
  return <>{children}</>;
}

export function Tabela({ cabecalhos, children }: { cabecalhos: string[]; children: ReactNode }) {
  return <div className="overflow-x-auto rounded-xl border border-border bg-card"><table className="w-full text-left text-sm"><thead className="bg-secondary text-navy"><tr>{cabecalhos.map(c => <th key={c} className="whitespace-nowrap p-3">{c}</th>)}</tr></thead><tbody className="divide-y divide-border">{children}</tbody></table></div>;
}
