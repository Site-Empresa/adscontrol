import { CampoMoeda } from '@/components/financeiro/campo-moeda';
import { Button, EmptyState, Input, Select, Field } from '@/components/ui-kit';
import type { Row, Tables } from '@/components/financeiro-comercial/shared-utils';

export type { Row, Tables };

export function QueryState({ query }: { query: { isPending: boolean; error: Error | null; data?: unknown[] } }) {
  if (query.isPending) return <p role="status">Carregando registros…</p>;
  if (query.error) return <p role="alert" className="text-danger">{query.error.message}</p>;
  if (!query.data?.length) return <EmptyState title="Sem dados registrados" description="Os registros da empresa ativa aparecerão aqui." />;
  return null;
}
/** Campos de dinheiro (rótulo com "R$" ou "Valor") usam o campo monetário único do Financeiro; percentuais e quantidades seguem numéricos. */
const MONETARIO = /R\$|^valor/i;
export function NumberField({ label, value, onChange, min = 0, max, step = '0.01', moeda }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: string; moeda?: boolean }) {
  if (moeda ?? MONETARIO.test(label)) return <Field label={label}><CampoMoeda aria-label={label} required valor={value} onValor={v => onChange(v ?? 0)} /></Field>;
  return <Field label={label}><Input type="number" required min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} /></Field>;
}
export function Lookup({ label, value, onChange, rows }: { label: string; value: string; onChange: (id: string) => void; rows: { id: string; nome: string }[] }) {
  return <Field label={label}><Select value={value} onChange={e => onChange(e.target.value)}><option value="">Não informado</option>{rows.map(r => <option key={r.id} value={r.id}>{r.nome}</option>)}</Select></Field>;
}
export function Save({ pending, label = 'Salvar' }: { pending: boolean; label?: string }) { return <Button type="submit" disabled={pending}>{pending ? 'Salvando…' : label}</Button>; }
