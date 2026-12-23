import { useRef, useState } from 'react';
import { rotuloSituacao } from '@/lib/rotulos';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Plus, Settings2, ShoppingCart } from 'lucide-react';
import { useRascunho } from '@/hooks/use-rascunho';
import { EstadoSalvamento } from '@/components/estado-salvamento';
import { ABAS_COMPRA, STATUS_ABA_COMPRA, type AbaCompra } from '@/lib/fin-compras';
import { PageHeader, Card, Grid, Field, Input, Textarea, Button, Badge, Modal, EmptyState } from '@/components/ui-kit';
import { LocalTabs } from '@/components/section-tabs';
import { useCorp } from '@/components/corp/corp-context';
import { supabase } from '@/integrations/supabase/client';
import { fmtBRL, hojeISO } from '@/lib/corp-access';
import { useDiretorio } from '@/lib/corp-diretorio';
import { NumberField, Lookup, Save, type Row } from '@/components/financeiro-comercial/shared';
import { meta, useRows, useAction, gerarConta } from '@/components/financeiro-comercial/shared-utils';

export const Route = createFileRoute('/_authenticated/financeiro/compras')({
  head: () => meta('Compras', 'Solicitações, cotações comparadas, aprovações, pedidos e recebimentos de compras.'),
  validateSearch: (s: Record<string, unknown>): { aba?: AbaCompra; compra?: string } => ({
    aba: ABAS_COMPRA.includes(s.aba as AbaCompra) ? (s.aba as AbaCompra) : undefined,
    compra: typeof s.compra === 'string' && /^[0-9a-f-]{36}$/i.test(s.compra) ? s.compra : undefined,
  }),
  component: Compras,
});

// Espelho da matriz do banco (fin_compra_guard); o banco continua autoritativo.
const transicoes: Record<string, string[]> = { solicitada: ['em_cotacao', 'cancelada'], em_cotacao: ['aguardando_aprovacao', 'cancelada'], aguardando_aprovacao: ['aprovada', 'reprovada', 'cancelada'], aprovada: ['pedido_emitido', 'cancelada'], reprovada: ['cancelada'], pedido_emitido: ['recebida', 'cancelada'] };
const ROTULO_ACAO: Record<string, string> = { em_cotacao: 'Iniciar cotação', aguardando_aprovacao: 'Enviar para aprovação', aprovada: 'Aprovar', reprovada: 'Reprovar', pedido_emitido: 'Emitir pedido', recebida: 'Registrar recebimento', cancelada: 'Cancelar' };
type Aba = AbaCompra;
const STATUS_ABA = STATUS_ABA_COMPRA;
const TOM: Record<string, 'neutral' | 'info' | 'warn' | 'success' | 'danger' | 'gold'> = { solicitada: 'neutral', em_cotacao: 'info', aguardando_aprovacao: 'warn', aprovada: 'success', pedido_emitido: 'gold', recebida: 'success', reprovada: 'danger', cancelada: 'neutral' };

function Compras() {
  const { empresa, podeEscrever, podeGerir } = useCorp();
  const dir = useDiretorio();
  const compras = useRows('fin_compras'), cotacoes = useRows('fin_compra_cotacoes'), alcadas = useRows('fin_alcadas'), centros = useRows('fin_centros_custo'), categorias = useRows('fin_categorias'), fornecedores = useRows('fin_contrapartes');
  const action = useAction();
  const search = Route.useSearch();
  const [aba, setAba] = useState<Aba>(search.aba ?? 'solicitacoes');
  const [busca, setBusca] = useState('');
  const [nova, setNova] = useState(false);
  const [selecionada, setSelecionada] = useState(search.compra ?? '');
  const [reprovar, setReprovar] = useState<Row<'fin_compras'> | null>(null);
  const [motivo, setMotivo] = useState('');
  const idsChamado = [...new Set((compras.data ?? []).flatMap(c => c.demanda_id ? [c.demanda_id] : []))].sort();
  // Protocolo do chamado de origem (somente os que o usuário pode ver; RLS decide).
  const chamados = useQuery({
    queryKey: ['fin-comercial', empresa.id, 'compras-chamados', idsChamado.join(',')], enabled: idsChamado.length > 0,
    queryFn: async () => { const { data, error } = await supabase.from('corp_demandas').select('id,protocolo').in('id', idsChamado); if (error) throw error; return data; },
  });
  const protocolo = (id: string | null) => id ? chamados.data?.find(d => d.id === id)?.protocolo ?? 'Chamado vinculado' : null;

  const vencedoraDe = (c: Row<'fin_compras'>) => cotacoes.data?.find(q => q.id === c.cotacao_vencedora_id);
  const nomeFornecedor = (q?: Row<'fin_compra_cotacoes'>) => q ? q.fornecedor_nome ?? fornecedores.data?.find(f => f.id === q.contraparte_id)?.nome ?? 'Fornecedor' : null;
  const alcada = (v: number) => alcadas.data?.slice().sort((a, b) => (a.valor_ate ?? Infinity) - (b.valor_ate ?? Infinity)).find(a => a.valor_ate === null || a.valor_ate >= v);
  const decidir = (c: Row<'fin_compras'>, decisao: 'aprovada' | 'reprovada', texto: string | null) => action.mutate(async () => {
    const { error } = await supabase.rpc('fin_compra_decidir', { _compra: c.id, _decisao: decisao, _motivo: texto ?? '' });
    if (error) throw error;
    setReprovar(null); setMotivo('');
  });
  const alterar = (c: Row<'fin_compras'>, status: string) => {
    if (status === 'reprovada') { setMotivo(''); setReprovar(c); return; }
    if (status === 'aprovada') { decidir(c, 'aprovada', null); return; }
    action.mutate(async () => {
      if (!transicoes[c.status]?.includes(status)) throw new Error('Transição inválida.');
      if (status === 'aguardando_aprovacao' && !c.cotacao_vencedora_id) throw new Error('Escolha uma cotação vencedora primeiro.');
      if (status === 'cancelada' && !window.confirm('Cancelar a solicitação? O histórico será preservado.')) return;
      const { error } = await supabase.from('fin_compras').update({ status }).eq('empresa_id', empresa.id).eq('id', c.id).eq('status', c.status);
      if (error) throw error;
    });
  };

  const todas = compras.data ?? [];
  const contagem = (a: Aba) => a === 'historico' ? todas.length : a === 'alcadas' ? alcadas.data?.length ?? 0 : todas.filter(c => STATUS_ABA[a].includes(c.status)).length;
  const lista = todas.filter(c => (aba === 'historico' || aba === 'alcadas' ? true : STATUS_ABA[aba].includes(c.status)) && `${c.titulo} ${c.descricao ?? ''}`.toLocaleLowerCase('pt-BR').includes(busca.toLocaleLowerCase('pt-BR'))).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const abas: { value: Aba; label: string }[] = [
    { value: 'solicitacoes', label: `Solicitações (${contagem('solicitacoes')})` },
    { value: 'cotacoes', label: `Cotações (${contagem('cotacoes')})` },
    { value: 'aprovacoes', label: `Aprovações (${contagem('aprovacoes')})` },
    { value: 'pedidos', label: `Pedidos (${contagem('pedidos')})` },
    { value: 'recebimentos', label: `Recebimentos (${contagem('recebimentos')})` },
    { value: 'historico', label: 'Histórico' },
    ...(podeGerir ? [{ value: 'alcadas' as Aba, label: 'Alçadas' }] : []),
  ];
  const compra = todas.find(c => c.id === selecionada);

  return <div className="space-y-5">
    <PageHeader title="Compras" subtitle="Da solicitação ao recebimento, com cotações e aprovação segregada." actions={podeEscrever ? <Button onClick={() => setNova(true)}><Plus className="h-4 w-4" />Nova solicitação</Button> : undefined} />
    <LocalTabs value={aba} onChange={v => setAba(v as Aba)} items={abas} />
    {aba === 'alcadas' && podeGerir ? <Alcadas rows={alcadas.data ?? []} /> : <>
      <Input aria-label="Buscar compras" className="sm:max-w-sm" placeholder="Buscar por título ou descrição" value={busca} onChange={e => setBusca(e.target.value)} />
      {compras.isPending ? <p role="status">Carregando compras…</p> : compras.error ? <p role="alert" className="text-danger">{compras.error.message}</p>
        : !lista.length ? <EmptyState icon={<ShoppingCart className="h-6 w-6" />} title={aba === 'historico' ? 'Nenhuma compra registrada' : 'Nada nesta etapa'} description={aba === 'solicitacoes' || aba === 'historico' ? 'Registre a necessidade de compra para iniciar cotações e aprovação.' : 'As compras aparecem aqui quando chegam a esta etapa.'} action={podeEscrever && (aba === 'solicitacoes' || aba === 'historico') ? <Button onClick={() => setNova(true)}><Plus className="h-4 w-4" />Nova solicitação</Button> : undefined} />
        : <div className="overflow-x-auto rounded-xl border border-border bg-card"><table className="w-full text-left text-sm"><thead className="bg-secondary text-navy"><tr>{['Solicitação', 'Origem', 'Fornecedor', 'Valor', 'Solicitante', 'Centro de custo', 'Prazo', 'Situação', ''].map(h => <th key={h} className="whitespace-nowrap p-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-border">
          {lista.map(c => { const v = vencedoraDe(c); return <tr key={c.id}>
            <td className="p-3"><button type="button" className="text-left font-medium text-navy hover:underline" onClick={() => setSelecionada(c.id)}>{c.titulo}</button><span className="block text-xs text-muted-foreground">{new Date(c.created_at).toLocaleDateString('pt-BR')}</span></td>
            <td className="whitespace-nowrap p-3">{c.demanda_id ? <span className="font-medium text-navy">{protocolo(c.demanda_id)}</span> : <span className="text-muted-foreground">Direta</span>}</td>
            <td className="p-3">{nomeFornecedor(v) ?? <span className="text-muted-foreground">A definir</span>}</td>
            <td className="whitespace-nowrap p-3">{v ? fmtBRL(v.valor) : c.valor_estimado == null ? '—' : <span>{fmtBRL(c.valor_estimado)} <span className="text-xs text-muted-foreground">estimado</span></span>}</td>
            <td className="p-3">{c.solicitante_id ? dir.nome(c.solicitante_id) : '—'}</td>
            <td className="p-3">{centros.data?.find(x => x.id === c.centro_custo_id)?.nome ?? '—'}</td>
            <td className="whitespace-nowrap p-3">{v?.prazo_entrega_dias != null ? `${v.prazo_entrega_dias} dia(s)` : '—'}</td>
            <td className="p-3"><Badge tone={TOM[c.status] ?? 'neutral'}>{rotuloSituacao(c.status)}</Badge></td>
            <td className="p-3 text-right"><Button size="sm" variant="outline" onClick={() => setSelecionada(c.id)}>Abrir</Button></td>
          </tr>; })}
        </tbody></table></div>}
    </>}

    {nova && podeEscrever && <NovaSolicitacao onClose={() => setNova(false)} centros={centros.data ?? []} categorias={categorias.data ?? []} />}
    {compra && <Modal open onClose={() => setSelecionada('')} title={compra.titulo} size="xl">
      <DetalheCompra compra={compra} chamado={protocolo(compra.demanda_id)} cotacoes={cotacoes.data?.filter(c => c.compra_id === compra.id) ?? []} fornecedores={fornecedores.data ?? []} alcada={alcada(vencedoraDe(compra)?.valor ?? compra.valor_estimado ?? 0)} centro={centros.data?.find(x => x.id === compra.centro_custo_id)?.nome} solicitante={compra.solicitante_id ? dir.nome(compra.solicitante_id) : null} onStatus={s => alterar(compra, s)} pending={action.isPending} />
    </Modal>}
    {reprovar && <Modal open onClose={() => setReprovar(null)} title="Reprovar compra">
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); decidir(reprovar, 'reprovada', motivo); }}>
        <p className="text-sm text-muted-foreground">{reprovar.titulo}{reprovar.demanda_id ? ' · o motivo será registrado no chamado de origem.' : ''}</p>
        <Field label="Motivo da reprovação" required><Textarea required minLength={5} value={motivo} onChange={e => setMotivo(e.target.value)} /></Field>
        <div className="flex gap-2"><Save pending={action.isPending} label="Confirmar reprovação" /><Button type="button" variant="outline" onClick={() => setReprovar(null)}>Voltar</Button></div>
      </form>
    </Modal>}
  </div>;
}

function NovaSolicitacao({ onClose, centros, categorias }: { onClose: () => void; centros: Row<'fin_centros_custo'>[]; categorias: Row<'fin_categorias'>[] }) {
  const { empresa } = useCorp();
  const action = useAction();
  const [titulo, setTitulo] = useState(''), [descricao, setDescricao] = useState(''), [valor, setValor] = useState(0), [centro, setCentro] = useState(''), [categoria, setCategoria] = useState('');
  // Chave estável por envio: repetir após falha não duplica a solicitação.
  const chave = useRef(crypto.randomUUID());
  const rascunho = useRascunho({ escopo: `financeiro:compra:nova:${empresa.id}`, valor: { titulo, descricao, valor, centro, categoria }, aplicar: v => { setTitulo(v.titulo); setDescricao(v.descricao); setValor(v.valor); setCentro(v.centro); setCategoria(v.categoria); }, rotulo: 'Nova solicitação de compra' });
  const fechar = () => { if (rascunho.sujo && !window.confirm('Fechar o formulário? O rascunho continua guardado e será recuperado quando você voltar.')) return; onClose(); };
  return <Modal open onClose={fechar} title="Nova solicitação de compra" size="lg">
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); if (action.isPending) return; rascunho.marcarSalvando(); action.mutate(async () => {
      const { error } = await supabase.from('fin_compras').insert({ empresa_id: empresa.id, titulo: titulo.trim(), descricao: descricao || null, valor_estimado: valor, centro_custo_id: centro || null, categoria_id: categoria || null, status: 'solicitada', chave_idempotencia: chave.current });
      if (error && error.code !== '23505') { rascunho.marcarErro(); throw error; }
      rascunho.marcarSalvo(); chave.current = crypto.randomUUID(); onClose();
    }); }}>
      <EstadoSalvamento r={rascunho} onDescartar={() => { rascunho.descartar(); setTitulo(''); setDescricao(''); setValor(0); setCentro(''); setCategoria(''); }} />
      <Grid cols={2}><Field label="O que precisa ser comprado" required><Input required value={titulo} onChange={e => setTitulo(e.target.value)} /></Field><NumberField label="Valor estimado (R$)" value={valor} onChange={setValor} /><Lookup label="Centro de custo" value={centro} onChange={setCentro} rows={centros.filter(c => c.ativo)} /><Lookup label="Categoria" value={categoria} onChange={setCategoria} rows={categorias.filter(c => c.ativa && c.tipo === 'despesa')} /></Grid>
      <Field label="Justificativa / especificação"><Textarea value={descricao} onChange={e => setDescricao(e.target.value)} /></Field>
      <div className="flex gap-2"><Save pending={action.isPending} label="Registrar solicitação" /><Button type="button" variant="outline" onClick={fechar}>Cancelar</Button></div>
    </form>
  </Modal>;
}

function DetalheCompra({ compra, chamado, cotacoes, fornecedores, alcada, centro, solicitante, onStatus, pending }: { compra: Row<'fin_compras'>; chamado: string | null; cotacoes: Row<'fin_compra_cotacoes'>[]; fornecedores: Row<'fin_contrapartes'>[]; alcada?: Row<'fin_alcadas'>; centro?: string; solicitante: string | null; onStatus: (s: string) => void; pending: boolean }) {
  const { empresa, podeEscrever, podeGerir } = useCorp();
  const action = useAction();
  const [fornecedor, setFornecedor] = useState(''), [nome, setNome] = useState(''), [cv, setCv] = useState(0), [prazo, setPrazo] = useState(0), [condicoes, setCondicoes] = useState('');
  const [vencimento, setVencimento] = useState(hojeISO());
  const menorValor = Math.min(...cotacoes.map(c => c.valor));
  const menorPrazo = Math.min(...cotacoes.flatMap(c => c.prazo_entrega_dias === null ? [] : [c.prazo_entrega_dias]));
  const conta = useQuery({
    queryKey: ['fin-comercial', empresa.id, 'compra-conta', compra.id],
    queryFn: async () => { const { data, error } = await supabase.from('fin_lancamentos').select('id,status,data_vencimento,valor').eq('empresa_id', empresa.id).eq('origem', 'compra').eq('origem_id', compra.id).maybeSingle(); if (error) throw error; return data; },
  });
  const acoes = podeEscrever ? (transicoes[compra.status] ?? []).filter(s => !['aprovada', 'reprovada'].includes(s) || podeGerir) : [];
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center gap-2"><Badge tone={TOM[compra.status] ?? 'neutral'}>{rotuloSituacao(compra.status)}</Badge><span className="text-sm text-muted-foreground">Solicitante: {solicitante ?? '—'} · Centro de custo: {centro ?? '—'} · Estimado: {compra.valor_estimado == null ? '—' : fmtBRL(compra.valor_estimado)}</span></div>
    {compra.demanda_id && <p className="rounded-lg border border-gold/50 bg-gold/5 p-3 text-sm text-navy">Origem: <span className="font-medium">{chamado}</span> · cada mudança de etapa é registrada no histórico do chamado.</p>}
    {compra.decisao_motivo && <p className="text-sm"><span className="text-muted-foreground">Motivo da decisão:</span> {compra.decisao_motivo}</p>}
    {compra.descricao && <p className="whitespace-pre-wrap text-sm">{compra.descricao}</p>}
    <p className="text-sm text-muted-foreground">Alçada: {alcada ? `${alcada.descricao}${alcada.exige_direcao ? ' · exige direção' : ''}` : 'não configurada para este valor'}{compra.aprovado_em && ` · Aprovada em ${new Date(compra.aprovado_em).toLocaleDateString('pt-BR')}`}</p>
    {acoes.length > 0 && <div className="flex flex-wrap gap-2">{acoes.map(s => <Button key={s} size="sm" variant={s === 'cancelada' || s === 'reprovada' ? 'ghost' : s === 'aprovada' ? 'success' : 'secondary'} disabled={pending} onClick={() => onStatus(s)}>{ROTULO_ACAO[s] ?? rotuloSituacao(s)}</Button>)}</div>}

    <section><h3 className="mb-2 font-semibold text-navy">Cotações</h3>
      {cotacoes.length ? <div className="grid gap-3 md:grid-cols-3">{cotacoes.map(c => <div className={`rounded-xl border p-4 ${c.id === compra.cotacao_vencedora_id ? 'border-gold bg-gold/5' : 'border-border'}`} key={c.id}><h4 className="font-semibold">{c.fornecedor_nome ?? fornecedores.find(f => f.id === c.contraparte_id)?.nome ?? 'Fornecedor'}</h4><p>{fmtBRL(c.valor)} {c.valor === menorValor && <Badge tone="success">Menor valor</Badge>}</p><p className="text-sm">Prazo: {c.prazo_entrega_dias ?? 'não informado'} dias {c.prazo_entrega_dias === menorPrazo && <Badge tone="info">Menor prazo</Badge>}</p>{c.condicoes && <p className="text-sm text-muted-foreground">{c.condicoes}</p>}{c.id === compra.cotacao_vencedora_id ? <Badge tone="gold" className="mt-2">Vencedora</Badge> : podeEscrever && ['solicitada', 'em_cotacao'].includes(compra.status) && <Button size="sm" className="mt-2" disabled={action.isPending} onClick={() => action.mutate(async () => { const { error } = await supabase.from('fin_compras').update({ cotacao_vencedora_id: c.id }).eq('empresa_id', empresa.id).eq('id', compra.id).in('status', ['solicitada', 'em_cotacao']); if (error) throw error; })}>Escolher vencedora</Button>}</div>)}</div> : <p className="text-sm text-muted-foreground">Sem cotações registradas.</p>}
      {podeEscrever && ['solicitada', 'em_cotacao'].includes(compra.status) && <details className="mt-3 rounded-xl border border-border"><summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold text-navy">+ Adicionar cotação</summary><form className="space-y-4 border-t border-border p-4" onSubmit={e => { e.preventDefault(); action.mutate(async () => { if (!fornecedor && !nome.trim()) throw new Error('Informe o fornecedor.'); const { error } = await supabase.from('fin_compra_cotacoes').insert({ empresa_id: empresa.id, compra_id: compra.id, contraparte_id: fornecedor || null, fornecedor_nome: nome || null, valor: cv, prazo_entrega_dias: prazo, condicoes }); if (error) throw error; setNome(''); setFornecedor(''); setCv(0); setCondicoes(''); }); }}><Grid cols={3}><Lookup label="Fornecedor cadastrado" rows={fornecedores.filter(f => f.ativo && ['fornecedor', 'ambos'].includes(f.tipo))} value={fornecedor} onChange={setFornecedor} /><Field label="Ou fornecedor avulso"><Input value={nome} onChange={e => setNome(e.target.value)} /></Field><NumberField label="Valor cotado" value={cv} onChange={setCv} /><NumberField label="Prazo (dias)" step="1" value={prazo} onChange={setPrazo} /><Field label="Condições"><Input value={condicoes} onChange={e => setCondicoes(e.target.value)} /></Field></Grid><Save pending={action.isPending} label="Adicionar cotação" /></form></details>}
    </section>

    {compra.status === 'recebida' && <section className="rounded-xl bg-secondary/60 p-4"><h3 className="mb-2 font-semibold text-navy">Financeiro</h3>
      {conta.data ? <p className="text-sm">Conta a pagar já gerada · {fmtBRL(conta.data.valor)} · vencimento {new Date(`${conta.data.data_vencimento}T12:00:00`).toLocaleDateString('pt-BR')} · {rotuloSituacao(conta.data.status)}</p>
        : podeEscrever ? <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); action.mutate(async () => { const c = cotacoes.find(q => q.id === compra.cotacao_vencedora_id); if (!c) throw new Error('Cotação vencedora não encontrada.'); await gerarConta(empresa.id, 'compra', compra.id, { tipo: 'pagar', descricao: compra.titulo, valor: c.valor, data_vencimento: vencimento, contraparte_id: c.contraparte_id, categoria_id: compra.categoria_id, centro_custo_id: compra.centro_custo_id }); await conta.refetch(); }); }}><Field label="Vencimento da conta"><Input type="date" required value={vencimento} onChange={e => setVencimento(e.target.value)} /></Field><Save pending={action.isPending} label="Gerar conta a pagar" /></form>
        : <p className="text-sm text-muted-foreground">Conta a pagar ainda não gerada.</p>}
      <p className="mt-1 text-xs text-muted-foreground">Uma única conta por compra: repetir a ação reaproveita a existente.</p>
    </section>}
  </div>;
}

/** Alçadas: painel administrativo separado da operação; visível só a gestores. */
function Alcadas({ rows }: { rows: Row<'fin_alcadas'>[] }) {
  const { empresa } = useCorp();
  const action = useAction();
  const [aberto, setAberto] = useState(false);
  const [descricao, setDescricao] = useState(''), [ate, setAte] = useState(0), [ilimitada, setIlimitada] = useState(false), [direcao, setDirecao] = useState(false);
  return <Card>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><Settings2 className="h-4 w-4 text-navy" /><h2 className="font-semibold text-navy">Alçadas de aprovação</h2></div><Button size="sm" onClick={() => setAberto(true)}><Plus className="h-4 w-4" />Nova alçada</Button></div>
    <p className="mb-3 text-sm text-muted-foreground">A aprovação requer gestor financeiro diferente do solicitante. A validação definitiva ocorre no banco.</p>
    {rows.length ? <ul className="divide-y divide-border rounded-xl border border-border">{rows.slice().sort((a, b) => (a.valor_ate ?? Infinity) - (b.valor_ate ?? Infinity)).map(a => <li key={a.id} className="flex flex-wrap justify-between gap-2 px-4 py-2.5 text-sm"><span className="font-medium">{a.descricao}</span><span className="text-muted-foreground">{a.valor_ate === null ? 'sem limite' : `até ${fmtBRL(a.valor_ate)}`}{a.exige_direcao ? ' · exige direção' : ''}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">Nenhuma alçada configurada.</p>}
    <Modal open={aberto} onClose={() => setAberto(false)} title="Nova alçada">
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); action.mutate(async () => { const { error } = await supabase.from('fin_alcadas').insert({ empresa_id: empresa.id, descricao, valor_ate: ilimitada ? null : ate, exige_direcao: direcao, aprovador_nivel: 'gestor' }); if (error) throw error; setDescricao(''); setAberto(false); }); }}>
        <Field label="Descrição"><Input required value={descricao} onChange={e => setDescricao(e.target.value)} /></Field>
        {!ilimitada && <NumberField label="Valor até (R$)" value={ate} onChange={setAte} />}
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={ilimitada} onChange={e => setIlimitada(e.target.checked)} />Sem limite superior</label>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={direcao} onChange={e => setDirecao(e.target.checked)} />Exige direção</label>
        <Save pending={action.isPending} label="Adicionar alçada" />
      </form>
    </Modal>
  </Card>;
}
