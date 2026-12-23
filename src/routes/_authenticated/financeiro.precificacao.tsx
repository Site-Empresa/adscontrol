import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Calculator, FileText, Plus, Tag } from 'lucide-react';
import { LocalTabs } from '@/components/section-tabs';
import { PageHeader, Card, Grid, Field, Input, Select, Textarea, Button, Badge, Modal, EmptyState } from '@/components/ui-kit';
import { useCorp } from '@/components/corp/corp-context';
import { supabase } from '@/integrations/supabase/client';
import { fmtBRL } from '@/lib/corp-access';
import { rotuloSituacao } from '@/lib/rotulos';
import { useDiretorio } from '@/lib/corp-diretorio';
import { calcularPreco, simular } from '@/lib/fin-precificacao';
import { NumberField, Lookup, Save, type Row } from '@/components/financeiro-comercial/shared';
import { meta, useRows, useAction, usuarioId } from '@/components/financeiro-comercial/shared-utils';

export const Route = createFileRoute('/_authenticated/financeiro/precificacao')({ head: () => meta('Comercial — preços e propostas', 'Tabela de preços versionada, simulação de margens e propostas comerciais.'), component: Comercial });

const inicial = { nome: '', tipo: 'servico', unidade: 'un', codigo: '', custo_direto: 0, custo_indireto_pct: 0, tributos_pct: 0, taxas_pct: 0, margem_pct: 0 };
type ItemProposta = { preco_id: string; quantidade: number };
const TRANSICOES_PROPOSTA: Record<string, string[]> = { rascunho: ['enviada'], enviada: ['aprovada', 'recusada', 'expirada'] };
const ROTULO_PROPOSTA: Record<string, string> = { enviada: 'Marcar como enviada', aprovada: 'Aprovar', recusada: 'Recusada pelo cliente', expirada: 'Expirada' };
const TOM: Record<string, 'neutral' | 'info' | 'success' | 'danger' | 'warn'> = { rascunho: 'neutral', enviada: 'info', aprovada: 'success', recusada: 'danger', expirada: 'warn' };

function Comercial() {
  const [tab, setTab] = useState('precos');
  const [propostaInicial, setPropostaInicial] = useState<{ itens: ItemProposta[]; desconto: number; parcelas: number } | null>(null);
  return <div className="space-y-5">
    <PageHeader title="Comercial" subtitle="Preço sustentável, margem visível e propostas versionadas." />
    <LocalTabs value={tab} onChange={setTab} items={[{ value: 'precos', label: 'Tabela de preços' }, { value: 'simulador', label: 'Simulador' }, { value: 'propostas', label: 'Propostas' }]} />
    {tab === 'precos' && <TabelaPrecos />}
    {tab === 'simulador' && <Simulador onProposta={v => { setPropostaInicial(v); setTab('propostas'); }} />}
    {tab === 'propostas' && <Propostas inicial={propostaInicial} onConsumir={() => setPropostaInicial(null)} />}
  </div>;
}

/* ---------------- Tabela de preços ---------------- */
function TabelaPrecos() {
  const { empresa, podeEscrever } = useCorp();
  const precos = useRows('fin_precos');
  const action = useAction();
  const [busca, setBusca] = useState(''), [tipo, setTipo] = useState(''), [situacao, setSituacao] = useState('ativos');
  const [edit, setEdit] = useState<Row<'fin_precos'> | null>(null), [aberto, setAberto] = useState(false), [form, setForm] = useState(inicial);
  const [historico, setHistorico] = useState<Row<'fin_precos'> | null>(null);
  let calculo: ReturnType<typeof calcularPreco> | undefined, erro = '';
  try { calculo = calcularPreco(form); } catch (e) { erro = (e as Error).message; }
  const lista = (precos.data ?? []).filter(p => (situacao === 'todos' || (situacao === 'ativos') === p.ativo) && (!tipo || p.tipo === tipo) && `${p.nome} ${p.codigo ?? ''}`.toLocaleLowerCase('pt-BR').includes(busca.toLocaleLowerCase('pt-BR'))).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const abrir = (p: Row<'fin_precos'> | null) => { setEdit(p); setForm(p ? { nome: p.nome, tipo: p.tipo, unidade: p.unidade, codigo: p.codigo ?? '', custo_direto: p.custo_direto, custo_indireto_pct: p.custo_indireto_pct, tributos_pct: p.tributos_pct, taxas_pct: p.taxas_pct, margem_pct: p.margem_pct } : inicial); setAberto(true); };
  const fechar = () => { if (form.nome && !window.confirm('Fechar sem salvar?')) return; setAberto(false); };
  const novo = podeEscrever ? <Button onClick={() => abrir(null)}><Plus className="h-4 w-4" />Novo preço</Button> : null;
  return <>
    <div className="flex flex-wrap items-center gap-2">
      <Input aria-label="Buscar preço" className="min-w-[14rem] flex-1 sm:max-w-sm" placeholder="Buscar por nome ou código" value={busca} onChange={e => setBusca(e.target.value)} />
      <Select aria-label="Tipo" className="w-auto" value={tipo} onChange={e => setTipo(e.target.value)}><option value="">Todos os tipos</option><option value="servico">Serviço</option><option value="produto">Produto</option></Select>
      <Select aria-label="Situação" className="w-auto" value={situacao} onChange={e => setSituacao(e.target.value)}><option value="ativos">Ativos</option><option value="inativos">Inativos</option><option value="todos">Todos</option></Select>
      <div className="ml-auto">{novo}</div>
    </div>
    {precos.isPending ? <p role="status">Carregando preços…</p> : precos.error ? <p role="alert" className="text-danger">{precos.error.message}</p>
      : !precos.data?.length ? <EmptyState icon={<Tag className="h-6 w-6" />} title="Nenhum preço cadastrado" description="Cadastre serviços e produtos com custos, tributos e margem para gerar o preço sugerido." action={novo ?? undefined} />
      : !lista.length ? <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Nenhum preço corresponde aos filtros.</p>
      : <div className="overflow-x-auto rounded-xl border border-border bg-card"><table className="w-full text-left text-sm"><thead className="bg-secondary text-navy"><tr>{['Item', 'Preço', 'Custo direto', 'Indiretos · tributos · taxas', 'Margem', 'Versão', ''].map(h => <th key={h} className="whitespace-nowrap p-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-border">
        {lista.map(p => { let c; try { c = calcularPreco(p, p.preco_venda); } catch { /* revisar */ } return <tr key={p.id} className={p.ativo ? '' : 'opacity-60'}>
          <td className="p-3"><span className="font-medium text-navy">{p.nome}</span><span className="block text-xs text-muted-foreground">{p.codigo ? `${p.codigo} · ` : ''}{p.tipo === 'servico' ? 'Serviço' : 'Produto'}</span></td>
          <td className="whitespace-nowrap p-3 font-semibold text-navy">{fmtBRL(p.preco_venda)} <span className="font-normal text-muted-foreground">/ {p.unidade}</span></td>
          <td className="p-3">{fmtBRL(p.custo_direto)}</td>
          <td className="whitespace-nowrap p-3">{p.custo_indireto_pct}% · {p.tributos_pct}% · {p.taxas_pct}%</td>
          <td className="p-3">{c ? <span className={c.margem < 0 ? 'text-danger' : ''}>{c.margem.toFixed(1)}%</span> : <Badge tone="warn">Revisar</Badge>}</td>
          <td className="p-3"><button type="button" className="text-navy hover:underline" onClick={() => setHistorico(p)}>v{p.versao}</button></td>
          <td className="p-3">{podeEscrever && <div className="flex justify-end gap-1.5">{p.ativo && <Button size="sm" variant="outline" onClick={() => abrir(p)}>Editar</Button>}<Button size="sm" variant="ghost" disabled={action.isPending} onClick={() => { if (window.confirm(`${p.ativo ? 'Inativar' : 'Reativar'} "${p.nome}"?`)) action.mutate(async () => { const { error } = await supabase.from('fin_precos').update({ ativo: !p.ativo }).eq('empresa_id', empresa.id).eq('id', p.id); if (error) throw error; }); }}>{p.ativo ? 'Inativar' : 'Reativar'}</Button></div>}</td>
        </tr>; })}
      </tbody></table></div>}

    <Modal open={aberto && podeEscrever} onClose={fechar} title={edit ? `Editar preço · nova versão v${edit.versao + 1}` : 'Novo preço'} size="lg">
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); action.mutate(async () => { if (!calculo) throw new Error(erro); const payload = { ...form, codigo: form.codigo || null, empresa_id: empresa.id, preco_venda: calculo.sugerido, versao: (edit?.versao ?? 0) + 1 }; const result = edit ? await supabase.from('fin_precos').update(payload).eq('empresa_id', empresa.id).eq('id', edit.id).eq('versao', edit.versao).select('id').single() : await supabase.from('fin_precos').insert(payload).select('id').single(); if (result.error) throw result.error; setAberto(false); }); }}>
        <Grid cols={2}><Field label="Nome" required><Input required value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} /></Field><Field label="Código"><Input value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} /></Field><Field label="Tipo"><Select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })}><option value="servico">Serviço</option><option value="produto">Produto</option></Select></Field><Field label="Unidade"><Input required value={form.unidade} onChange={e => setForm({ ...form, unidade: e.target.value })} /></Field></Grid>
        <Grid cols={3}>{(['custo_direto', 'custo_indireto_pct', 'tributos_pct', 'taxas_pct', 'margem_pct'] as const).map((key, i) => <NumberField key={key} label={['Custo direto (R$)', 'Custo indireto (%)', 'Tributos (%)', 'Taxas (%)', 'Margem desejada (%)'][i]} value={form[key]} onChange={n => setForm({ ...form, [key]: n })} />)}</Grid>
        {erro ? <p role="alert" className="text-danger">{erro}</p> : <div className="grid gap-2 rounded-xl bg-secondary/60 p-3 text-sm sm:grid-cols-3"><p>Preço sugerido<br /><strong className="text-lg text-navy">{fmtBRL(calculo!.sugerido)}</strong></p><p>Contribuição<br /><strong>{fmtBRL(calculo!.contribuicao)}</strong></p><p>Lucro unitário<br /><strong>{fmtBRL(calculo!.lucro)}</strong></p></div>}
        <div className="flex gap-2"><Save pending={action.isPending || !!erro} /><Button variant="outline" type="button" onClick={fechar}>Cancelar</Button></div>
        <p className="text-xs text-muted-foreground">Cada edição gera nova versão; as anteriores ficam na trilha de auditoria.</p>
      </form>
    </Modal>
    {historico && <HistoricoVersoes preco={historico} onClose={() => setHistorico(null)} />}
  </>;
}

/** Versões anteriores lidas da trilha de auditoria corporativa (somente leitura; a RLS decide quem vê). */
function HistoricoVersoes({ preco, onClose }: { preco: Row<'fin_precos'>; onClose: () => void }) {
  const dir = useDiretorio();
  const q = useQuery({
    queryKey: ['fin-comercial', 'versoes', preco.id],
    queryFn: async () => { const { data, error } = await supabase.from('corp_auditoria').select('id,acao,depois,ator_id,created_at').eq('tabela', 'fin_precos').eq('registro_id', preco.id).order('created_at', { ascending: false }).limit(50); if (error) throw error; return data; },
  });
  const versoes = (q.data ?? []).map(a => ({ ...a, d: (a.depois ?? {}) as { versao?: number; preco_venda?: number; margem_pct?: number; ativo?: boolean } })).filter((a, i, arr) => a.d.versao != null && arr.findIndex(b => b.d.versao === a.d.versao) === i);
  return <Modal open onClose={onClose} title={`Histórico de versões · ${preco.nome}`}>
    {q.isPending ? <p role="status">Carregando…</p> : q.error ? <p role="alert" className="text-danger">{q.error.message}</p>
      : !versoes.length ? <p className="text-sm text-muted-foreground">Versão atual v{preco.versao}, atualizada em {new Date(preco.updated_at).toLocaleString('pt-BR')}. O histórico detalhado é visível para a Direção.</p>
      : <ul className="divide-y divide-border rounded-xl border border-border">{versoes.map(v => <li key={v.id} className="flex flex-wrap justify-between gap-2 px-4 py-2.5 text-sm"><span><strong className="text-navy">v{v.d.versao}</strong> · {fmtBRL(Number(v.d.preco_venda ?? 0))} · margem {Number(v.d.margem_pct ?? 0)}%</span><span className="text-muted-foreground">{new Date(v.created_at).toLocaleString('pt-BR')} · {dir.nome(v.ator_id)}</span></li>)}</ul>}
  </Modal>;
}

/* ---------------- Itens + simulação (compartilhado) ---------------- */
function EditorItens({ itens, setItens, precos }: { itens: ItemProposta[]; setItens: (v: ItemProposta[]) => void; precos: Row<'fin_precos'>[] }) {
  return <div className="space-y-3">
    {itens.map((i, idx) => <div key={idx} className="grid gap-3 sm:grid-cols-[2fr_1fr_auto] sm:items-end"><Lookup label="Item" value={i.preco_id} rows={precos.filter(p => p.ativo)} onChange={id => setItens(itens.map((r, j) => j === idx ? { ...r, preco_id: id } : r))} /><NumberField label="Quantidade" min={0.001} step="0.001" value={i.quantidade} onChange={n => setItens(itens.map((r, j) => j === idx ? { ...r, quantidade: n } : r))} /><Button type="button" variant="ghost" onClick={() => setItens(itens.filter((_, j) => j !== idx))}>Remover</Button></div>)}
    <Button type="button" variant="outline" size="sm" onClick={() => setItens([...itens, { preco_id: '', quantidade: 1 }])}><Plus className="h-4 w-4" />Adicionar item</Button>
  </div>;
}
function useSimulacao(itens: ItemProposta[], precos: Row<'fin_precos'>[], desconto: number, parcelas: number, juros: number) {
  const linhas = itens.map(i => ({ item: precos.find(p => p.id === i.preco_id), quantidade: i.quantidade })).filter(i => !!i.item);
  let simulacao: ReturnType<typeof simular> | undefined, erro = '';
  if (linhas.length) { try { simulacao = simular(linhas.map(i => ({ custo: i.item!, preco: i.item!.preco_venda, quantidade: i.quantidade })), desconto, parcelas, juros); } catch (e) { erro = (e as Error).message; } }
  return { linhas, simulacao, erro };
}
function ResultadoSimulacao({ simulacao, erro }: { simulacao?: ReturnType<typeof simular>; erro: string }) {
  if (erro) return <p role="alert" className="text-danger">{erro}</p>;
  if (!simulacao) return <p className="text-sm text-muted-foreground">Adicione itens da tabela de preços para ver o resultado.</p>;
  return <div className="grid gap-2 rounded-xl bg-secondary/60 p-3 text-sm sm:grid-cols-4">
    <p>Base com desconto<br /><strong className="text-navy">{fmtBRL(simulacao.principal)}</strong></p>
    <p>Total financiado<br /><strong>{fmtBRL(simulacao.valorFinal)}</strong></p>
    <p>Parcela<br /><strong>{fmtBRL(simulacao.parcela)}</strong></p>
    <p>Margem operacional<br /><strong className={simulacao.negativa ? 'text-danger' : ''}>{simulacao.margem.toFixed(2)}%</strong></p>
    {(simulacao.negativa || simulacao.abaixoDesejada) && <p role="alert" className="text-danger sm:col-span-4">{simulacao.negativa ? 'Margem negativa.' : 'Margem abaixo da desejada.'}</p>}
  </div>;
}

/* ---------------- Simulador (não salva nada) ---------------- */
function Simulador({ onProposta }: { onProposta: (v: { itens: ItemProposta[]; desconto: number; parcelas: number }) => void }) {
  const { podeEscrever } = useCorp();
  const precos = useRows('fin_precos');
  const [itens, setItens] = useState<ItemProposta[]>([{ preco_id: '', quantidade: 1 }]), [desconto, setDesconto] = useState(0), [parcelas, setParcelas] = useState(1), [juros, setJuros] = useState(0);
  const { simulacao, erro, linhas } = useSimulacao(itens, precos.data ?? [], desconto, parcelas, juros);
  return <Card><div className="mb-4 flex items-center gap-2"><Calculator className="h-4 w-4 text-navy" /><h2 className="font-semibold text-navy">Simulação comercial</h2><span className="text-xs text-muted-foreground">· nada é salvo</span></div>
    {!precos.data?.some(p => p.ativo) ? <p className="text-sm text-muted-foreground">Cadastre itens na Tabela de preços para simular.</p> : <div className="space-y-4">
      <EditorItens itens={itens} setItens={setItens} precos={precos.data ?? []} />
      <Grid cols={3}><NumberField label="Desconto (%)" max={100} value={desconto} onChange={setDesconto} /><NumberField label="Parcelas" min={1} max={360} step="1" value={parcelas} onChange={setParcelas} /><NumberField label="Juros mensais (%) — Price" value={juros} onChange={setJuros} /></Grid>
      <ResultadoSimulacao simulacao={simulacao} erro={erro} />
      {podeEscrever && simulacao && linhas.length === itens.length && <Button variant="outline" onClick={() => onProposta({ itens, desconto, parcelas })}><FileText className="h-4 w-4" />Criar proposta com estes itens</Button>}
    </div>}
  </Card>;
}

/* ---------------- Propostas ---------------- */
function Propostas({ inicial, onConsumir }: { inicial: { itens: ItemProposta[]; desconto: number; parcelas: number } | null; onConsumir: () => void }) {
  const { empresa, podeEscrever, podeGerir } = useCorp();
  const propostas = useRows('fin_propostas'), clientes = useRows('fin_contrapartes');
  const action = useAction();
  const [busca, setBusca] = useState(''), [status, setStatus] = useState('');
  const [nova, setNova] = useState(!!inicial);
  const [aberta, setAberta] = useState<Row<'fin_propostas'> | null>(null);
  const nomeCliente = (id: string | null) => clientes.data?.find(c => c.id === id)?.nome ?? '—';
  const lista = (propostas.data ?? []).filter(p => (!status || p.status === status) && `${p.titulo} ${p.numero ?? ''} ${nomeCliente(p.contraparte_id)}`.toLocaleLowerCase('pt-BR').includes(busca.toLocaleLowerCase('pt-BR'))).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const mudarStatus = (p: Row<'fin_propostas'>, s: string) => action.mutate(async () => {
    if (!TRANSICOES_PROPOSTA[p.status]?.includes(s)) throw new Error('Transição inválida.');
    if (s === 'aprovada' && !podeGerir) throw new Error('Aprovação exige gestor.');
    const { error } = await supabase.from('fin_propostas').update({ status: s, ...(s === 'aprovada' ? { aprovado_por: await usuarioId(), aprovado_em: new Date().toISOString() } : {}) }).eq('empresa_id', empresa.id).eq('id', p.id).eq('status', p.status);
    if (error) throw error; setAberta(null);
  });
  const botao = podeEscrever ? <Button onClick={() => setNova(true)}><Plus className="h-4 w-4" />Nova proposta</Button> : null;
  return <>
    <div className="flex flex-wrap items-center gap-2">
      <Input aria-label="Buscar proposta" className="min-w-[14rem] flex-1 sm:max-w-sm" placeholder="Buscar por título, número ou cliente" value={busca} onChange={e => setBusca(e.target.value)} />
      <Select aria-label="Situação" className="w-auto" value={status} onChange={e => setStatus(e.target.value)}><option value="">Todas as situações</option>{['rascunho', 'enviada', 'aprovada', 'recusada', 'expirada'].map(s => <option key={s} value={s}>{rotuloSituacao(s)}</option>)}</Select>
      <div className="ml-auto">{botao}</div>
    </div>
    {propostas.isPending ? <p role="status">Carregando propostas…</p> : propostas.error ? <p role="alert" className="text-danger">{propostas.error.message}</p>
      : !propostas.data?.length ? <EmptyState icon={<FileText className="h-6 w-6" />} title="Nenhuma proposta registrada" description="Monte propostas a partir da tabela de preços, com desconto, parcelas e validade." action={botao ?? undefined} />
      : !lista.length ? <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Nenhuma proposta corresponde aos filtros.</p>
      : <div className="overflow-x-auto rounded-xl border border-border bg-card"><table className="w-full text-left text-sm"><thead className="bg-secondary text-navy"><tr>{['Proposta', 'Cliente', 'Valor', 'Condições', 'Validade', 'Situação', ''].map(h => <th key={h} className="whitespace-nowrap p-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-border">
        {lista.map(p => <tr key={p.id}><td className="p-3"><button type="button" className="text-left font-medium text-navy hover:underline" onClick={() => setAberta(p)}>{p.titulo}</button><span className="block text-xs text-muted-foreground">{p.numero ? `${p.numero} · ` : ''}v{p.versao} · {new Date(p.created_at).toLocaleDateString('pt-BR')}</span></td><td className="p-3">{nomeCliente(p.contraparte_id)}</td><td className="whitespace-nowrap p-3">{fmtBRL(p.valor_total)}</td><td className="whitespace-nowrap p-3">{p.parcelas}x{p.desconto_pct ? ` · ${p.desconto_pct}% desc.` : ''}</td><td className="p-3">{p.validade ? new Date(`${p.validade}T12:00:00`).toLocaleDateString('pt-BR') : '—'}</td><td className="p-3"><Badge tone={TOM[p.status] ?? 'neutral'}>{rotuloSituacao(p.status)}</Badge></td><td className="p-3 text-right"><Button size="sm" variant="outline" onClick={() => setAberta(p)}>Abrir</Button></td></tr>)}
      </tbody></table></div>}
    {nova && podeEscrever && <NovaProposta inicial={inicial} onClose={() => { setNova(false); onConsumir(); }} clientes={clientes.data ?? []} />}
    {aberta && <Modal open onClose={() => setAberta(null)} title={aberta.titulo} size="lg">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2"><Badge tone={TOM[aberta.status] ?? 'neutral'}>{rotuloSituacao(aberta.status)}</Badge><span className="text-sm text-muted-foreground">Cliente: {nomeCliente(aberta.contraparte_id)} · {aberta.parcelas}x · desconto {aberta.desconto_pct}% · validade {aberta.validade ? new Date(`${aberta.validade}T12:00:00`).toLocaleDateString('pt-BR') : '—'}</span></div>
        <ul className="divide-y divide-border rounded-xl border border-border">{(Array.isArray(aberta.itens) ? aberta.itens as Array<{ nome?: string; quantidade?: number; valor_unitario?: number }> : []).map((i, k) => <li key={k} className="flex justify-between gap-2 px-4 py-2 text-sm"><span>{i.nome ?? 'Item'} × {i.quantidade ?? 0}</span><span>{fmtBRL(Number(i.valor_unitario ?? 0) * Number(i.quantidade ?? 0))}</span></li>)}</ul>
        <p className="text-right font-semibold text-navy">Total com desconto: {fmtBRL(aberta.valor_total)}</p>
        {aberta.observacao && <p className="whitespace-pre-wrap text-sm"><strong>Condições:</strong> {aberta.observacao}</p>}
        {aberta.aprovado_em && <p className="text-xs text-muted-foreground">Aprovada em {new Date(aberta.aprovado_em).toLocaleString('pt-BR')}</p>}
        {podeEscrever && (TRANSICOES_PROPOSTA[aberta.status] ?? []).length > 0 && <div className="flex flex-wrap gap-2">{TRANSICOES_PROPOSTA[aberta.status].filter(s => s !== 'aprovada' || podeGerir).map(s => <Button key={s} size="sm" variant={s === 'aprovada' ? 'success' : s === 'enviada' ? 'primary' : 'ghost'} disabled={action.isPending} onClick={() => mudarStatus(aberta, s)}>{ROTULO_PROPOSTA[s]}</Button>)}</div>}
      </div>
    </Modal>}
  </>;
}

function NovaProposta({ inicial, onClose, clientes }: { inicial: { itens: ItemProposta[]; desconto: number; parcelas: number } | null; onClose: () => void; clientes: Row<'fin_contrapartes'>[] }) {
  const { empresa } = useCorp();
  const precos = useRows('fin_precos');
  const action = useAction();
  const [itens, setItens] = useState<ItemProposta[]>(inicial?.itens ?? [{ preco_id: '', quantidade: 1 }]), [desconto, setDesconto] = useState(inicial?.desconto ?? 0), [parcelas, setParcelas] = useState(inicial?.parcelas ?? 1);
  const [cliente, setCliente] = useState(''), [titulo, setTitulo] = useState(''), [validade, setValidade] = useState(''), [condicoes, setCondicoes] = useState('');
  const { simulacao, erro, linhas } = useSimulacao(itens, precos.data ?? [], desconto, parcelas, 0);
  const fechar = () => { if ((titulo || cliente) && !window.confirm('Fechar sem salvar a proposta?')) return; onClose(); };
  return <Modal open onClose={fechar} title="Nova proposta" size="xl">
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); action.mutate(async () => { if (!simulacao || !itens.length || linhas.length !== itens.length || !cliente) throw new Error('Selecione cliente e todos os itens.'); const { error } = await supabase.from('fin_propostas').insert({ empresa_id: empresa.id, titulo: titulo.trim(), contraparte_id: cliente, itens: linhas.map(i => ({ preco_id: i.item!.id, nome: i.item!.nome, quantidade: i.quantidade, valor_unitario: i.item!.preco_venda })), desconto_pct: desconto, parcelas, validade: validade || null, observacao: condicoes || null, valor_total: simulacao.principal, status: 'rascunho' }); if (error) throw error; onClose(); }); }}>
      <Grid cols={3}><Field label="Título" required><Input required value={titulo} onChange={e => setTitulo(e.target.value)} /></Field><Lookup label="Cliente" value={cliente} onChange={setCliente} rows={clientes.filter(c => c.ativo && ['cliente', 'ambos'].includes(c.tipo))} /><Field label="Validade"><Input type="date" value={validade} onChange={e => setValidade(e.target.value)} /></Field></Grid>
      {!clientes.some(c => c.ativo && ['cliente', 'ambos'].includes(c.tipo)) && <p className="text-xs text-warning-strong">Nenhum cliente ativo. Cadastre em Cadastros Financeiros › Clientes e fornecedores.</p>}
      <EditorItens itens={itens} setItens={setItens} precos={precos.data ?? []} />
      <Grid cols={2}><NumberField label="Desconto (%)" max={100} value={desconto} onChange={setDesconto} /><NumberField label="Parcelas" min={1} max={360} step="1" value={parcelas} onChange={setParcelas} /></Grid>
      <Field label="Condições comerciais"><Textarea value={condicoes} onChange={e => setCondicoes(e.target.value)} placeholder="Forma de pagamento, prazos, escopo…" /></Field>
      <ResultadoSimulacao simulacao={simulacao} erro={erro} />
      <div className="flex gap-2"><Save pending={action.isPending} label="Salvar rascunho" /><Button type="button" variant="outline" onClick={fechar}>Cancelar</Button></div>
    </form>
  </Modal>;
}
