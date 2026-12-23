import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useCorp } from '@/components/corp/corp-context';
import { Button, Field, Input, Select } from '@/components/ui-kit';
import { documentoValido, mascaraDocumento } from '@/lib/fin-utils';
import { rotuloSituacao } from '@/lib/rotulos';
import { conferirDuplicidade, gruposDaNatureza, type AbaCadastro, type FormCadastro } from './cadastro-regras';
import { hoje, erro } from './fin-shared-utils';

export type PedidoCadastroRapido = {
  aba: AbaCadastro;
  /** Edição de um registro existente (mesmas permissões da tela de cadastros). */
  registro?: Record<string, unknown> & { id: string };
  /** Papel da contraparte ou natureza da categoria, vindos do tipo do lançamento. */
  papel?: 'cliente' | 'fornecedor';
  natureza?: 'receita' | 'despesa';
  nomeSugerido?: string;
  documentoSugerido?: string;
};

const TITULO: Record<AbaCadastro, string> = { contrapartes: 'cliente/fornecedor', categorias: 'categoria', centros: 'centro de custo', contas: 'conta bancária' };
const CAMPOS: Record<AbaCadastro, string[]> = {
  contrapartes: ['nome', 'tipo', 'documento', 'telefone', 'email'],
  categorias: ['nome', 'codigo', 'tipo', 'grupo_dre'],
  centros: ['nome', 'codigo', 'setor', 'responsavel'],
  contas: ['nome', 'tipo', 'banco', 'agencia', 'conta'],
};

function inicial(p: PedidoCadastroRapido): FormCadastro {
  if (p.registro) return Object.fromEntries(['id', ...CAMPOS[p.aba]].map(k => [k, String(p.registro![k] ?? '')]));
  const nome = p.nomeSugerido ?? '';
  if (p.aba === 'contrapartes') return { nome, tipo: p.papel ?? 'fornecedor', documento: p.documentoSugerido ? mascaraDocumento(p.documentoSugerido) : '', telefone: '', email: '' };
  if (p.aba === 'categorias') { const tipo = p.natureza ?? 'despesa'; return { nome, codigo: '', tipo, grupo_dre: tipo === 'receita' ? 'receita_bruta' : 'despesa_operacional' }; }
  if (p.aba === 'contas') return { nome, tipo: 'corrente', banco: '', agencia: '', conta: '' };
  return { nome, codigo: '', setor: '', responsavel: '' };
}

/**
 * Cadastro rápido em janela por cima do lançamento: grava nas mesmas tabelas e com a
 * mesma conferência de duplicidade da tela Cadastros Financeiros, e devolve o id para
 * o lançamento selecionar — o que já foi digitado no lançamento continua intacto.
 */
export function CadastroRapidoModal({ pedido, onClose, onSalvo }: { pedido: PedidoCadastroRapido; onClose: () => void; onSalvo: (id: string) => void }) {
  const { empresa, podeEscrever } = useCorp();
  const [f, setF] = useState<FormCadastro>(() => inicial(pedido));
  const [tentou, setTentou] = useState(false);
  const set = (k: string, v: string) => setF(s => ({ ...s, [k]: v }));
  const editando = !!pedido.registro;
  const titulo = pedido.aba === 'contrapartes' && pedido.papel ? pedido.papel : TITULO[pedido.aba];
  // Concordância: "Nova categoria", "Nova conta bancária", "Novo centro de custo", "Novo fornecedor".
  const novoRotulo = pedido.aba === 'categorias' || pedido.aba === 'contas' ? 'Nova' : 'Novo';
  const nomeVazio = !f.nome?.trim();
  const docInvalido = pedido.aba === 'contrapartes' && !!f.documento && !documentoValido(f.documento);

  const salvar = useMutation({
    mutationFn: async (): Promise<string> => {
      if (!podeEscrever) throw new Error('Sem permissão para cadastrar');
      if (nomeVazio) throw new Error('Informe o nome');
      if (docInvalido) throw new Error('CPF/CNPJ inválido');
      await conferirDuplicidade(pedido.aba, empresa.id, f);
      const valores = Object.fromEntries(CAMPOS[pedido.aba].map(k => [k, k === 'nome' ? f.nome.trim() : (f[k]?.trim() || null)]));
      const id = pedido.registro?.id;
      if (pedido.aba === 'contrapartes') {
        const p = { ...valores, nome: f.nome.trim(), empresa_id: empresa.id };
        const r = id ? await supabase.from('fin_contrapartes').update(p).eq('empresa_id', empresa.id).eq('id', id).select('id').single() : await supabase.from('fin_contrapartes').insert(p).select('id').single();
        if (r.error) throw r.error; return r.data.id;
      }
      if (pedido.aba === 'categorias') {
        const p = { ...valores, nome: f.nome.trim(), tipo: f.tipo, empresa_id: empresa.id };
        const r = id ? await supabase.from('fin_categorias').update(p).eq('empresa_id', empresa.id).eq('id', id).select('id').single() : await supabase.from('fin_categorias').insert(p).select('id').single();
        if (r.error) throw r.error; return r.data.id;
      }
      if (pedido.aba === 'centros') {
        const p = { ...valores, nome: f.nome.trim(), empresa_id: empresa.id };
        const r = id ? await supabase.from('fin_centros_custo').update(p).eq('empresa_id', empresa.id).eq('id', id).select('id').single() : await supabase.from('fin_centros_custo').insert(p).select('id').single();
        if (r.error) throw r.error; return r.data.id;
      }
      const p = { ...valores, nome: f.nome.trim(), empresa_id: empresa.id, ...(id ? {} : { saldo_inicial: 0, data_saldo_inicial: hoje() }) };
      const r = id ? await supabase.from('fin_contas_bancarias').update(p).eq('empresa_id', empresa.id).eq('id', id).select('id').single() : await supabase.from('fin_contas_bancarias').insert(p).select('id').single();
      if (r.error) throw r.error; return r.data.id;
    },
    onSuccess: id => { toast.success(editando ? 'Cadastro atualizado' : `${titulo[0].toUpperCase()}${titulo.slice(1)} cadastrado e selecionado`); onSalvo(id); },
    onError: e => toast.error(erro(e)),
  });

  const campo = (k: string, label: string, extra?: { required?: boolean; placeholder?: string; erro?: string; autoFocus?: boolean }) => (
    <Field label={label} required={extra?.required} error={extra?.erro}>
      <Input autoFocus={extra?.autoFocus} placeholder={extra?.placeholder} value={f[k] ?? ''} aria-invalid={!!extra?.erro || undefined}
        onChange={e => set(k, k === 'documento' ? mascaraDocumento(e.target.value) : e.target.value)} />
    </Field>
  );

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/50 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label={`${editando ? 'Editar' : novoRotulo} ${titulo}`} onClick={onClose}
      onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
      <form className="w-full max-w-lg surface-elevated overflow-hidden" style={{ boxShadow: 'var(--shadow-xl)' }} onClick={e => e.stopPropagation()}
        onSubmit={e => { e.preventDefault(); e.stopPropagation(); setTentou(true); if (!salvar.isPending && !nomeVazio && !docInvalido) salvar.mutate(); }}>
        <div className="flex items-start justify-between gap-4 border-b px-5 py-3.5">
          <div><h3 className="text-base font-semibold text-navy">{editando ? 'Editar' : novoRotulo} {titulo}</h3><p className="text-xs text-muted-foreground">O lançamento continua preenchido por trás desta janela.</p></div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"><X className="h-4 w-4" /></button>
        </div>
        <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
          <div className="sm:col-span-2">{campo('nome', pedido.aba === 'contrapartes' ? 'Nome ou razão social' : pedido.aba === 'categorias' ? 'Descrição da categoria' : 'Nome', { required: true, autoFocus: true, erro: tentou && nomeVazio ? 'Informe o nome' : undefined, placeholder: pedido.aba === 'contas' ? 'Ex.: Banco do Brasil — movimento' : undefined })}</div>
          {pedido.aba === 'contrapartes' && <>
            <Field label="Papel"><Select value={f.tipo} onChange={e => set('tipo', e.target.value)}><option value="fornecedor">Fornecedor</option><option value="cliente">Cliente</option><option value="ambos">Cliente e fornecedor</option></Select></Field>
            {campo('documento', 'CPF/CNPJ', { erro: docInvalido ? 'CPF/CNPJ inválido' : undefined })}
            {campo('telefone', 'Telefone')}{campo('email', 'E-mail')}
          </>}
          {pedido.aba === 'categorias' && <>
            <Field label="Natureza"><Select value={f.tipo} onChange={e => setF(s => ({ ...s, tipo: e.target.value, grupo_dre: gruposDaNatureza(e.target.value)[0] }))}><option value="despesa">Despesa</option><option value="receita">Receita</option></Select></Field>
            <Field label="Grupo do DRE"><Select value={f.grupo_dre} onChange={e => set('grupo_dre', e.target.value)}>{[...new Set([...gruposDaNatureza(f.tipo), f.grupo_dre].filter(Boolean))].map(g => <option key={g} value={g}>{rotuloSituacao(g)}</option>)}</Select></Field>
            {campo('codigo', 'Código (opcional)', { placeholder: 'Ex.: 3.1.02' })}
          </>}
          {pedido.aba === 'centros' && <>{campo('codigo', 'Código (opcional)')}{campo('setor', 'Setor')}<div className="sm:col-span-2">{campo('responsavel', 'Responsável')}</div></>}
          {pedido.aba === 'contas' && <>
            <Field label="Tipo"><Select value={f.tipo} onChange={e => set('tipo', e.target.value)}>{['corrente', 'poupanca', 'caixa', 'investimento'].map(t => <option key={t} value={t}>{rotuloSituacao(t)}</option>)}</Select></Field>
            {campo('banco', 'Instituição')}{campo('agencia', 'Agência')}{campo('conta', 'Conta')}
            {!editando && <p className="text-xs text-muted-foreground sm:col-span-2">Saldo inicial, titular e conta padrão podem ser completados depois em Cadastros Financeiros.</p>}
          </>}
        </div>
        <div className="flex justify-end gap-2 border-t bg-secondary/40 px-5 py-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={salvar.isPending}>Cancelar</Button>
          <Button type="submit" loading={salvar.isPending} disabled={!podeEscrever}>{editando ? 'Salvar alterações' : 'Cadastrar e selecionar'}</Button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
