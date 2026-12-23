import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useRascunho } from '@/hooks/use-rascunho';
import { EstadoSalvamento, AvisoAnexosRascunho } from '@/components/estado-salvamento';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle2, ChevronDown, Copy, FileText, Landmark, Lightbulb, Loader2, Paperclip, Trash2 } from 'lucide-react';
import { extrairDadosBoletoPDF, encontrarContraparteDoBoleto, type DadosBoletoExtraidos } from '@/lib/boleto-parser';
import { PagarBoletoModal, PagamentoBoletoInline, type DadosPagamentoBoleto } from './pagar-boleto-modal';
import { supabase } from '@/integrations/supabase/client';
import { useCorp } from '@/components/corp/corp-context';
import { Modal, Field, Input, Select, Button } from '@/components/ui-kit';
import { adicionarData, parcelar, centavos, somar } from '@/lib/fin-utils';
import { normalizarTexto } from '@/lib/fin-cadastros';
import { useFinanceiro, hoje, erro, moeda } from './fin-shared-utils';
import { CampoMoeda } from './campo-moeda';
import { SeletorBusca } from './seletor-busca';
import { CadastroRapidoModal, type PedidoCadastroRapido } from './cadastro-rapido';
import type { AbaCadastro } from './cadastro-regras';
import type { Database, Json } from '@/integrations/supabase/types';
export type CamposLancamento=Database['public']['Tables']['fin_lancamentos']['Insert'];
export type LancamentoFormModalProps={open:boolean;onClose:()=>void;inicial?:Partial<CamposLancamento>;onSaved?:(id:string)=>void};
/** O formulário só existe enquanto aberto: o estado inicial é fixado na abertura (antes, qualquer nova renderização da tela de origem podia apagar o que estava sendo digitado). */
export function LancamentoFormModal(props:LancamentoFormModalProps){
 return props.open?<LancamentoForm {...props}/>:null;
}
const FORMAS=['PIX','Boleto','Transferência (TED/DOC)','Cartão de crédito','Cartão de débito','Dinheiro','Cheque','Débito automático'];
const MODOS=[['unico','Único'],['parcelas','Parcelamento mensal'],['mensal','Recorrência mensal'],['semanal','Recorrência semanal'],['anual','Recorrência anual']] as const;
const fmtData=(d:string)=>d.split('-').reverse().join('/');
const passo=(modo:string)=>modo==='semanal'?'semanal':modo==='anual'?'anual':'mensal';
/** Seções que abrem sozinhas quando já trazem dados (edição ou rascunho). */
const CLASSIFICACAO:(keyof CamposLancamento)[]=['centro_custo_id','setor','projeto','contrato','atividade'];
const DETALHES:(keyof CamposLancamento)[]=['data_competencia','documento_numero','forma_pagamento','observacao'];

function Secao({titulo,resumo,aberta,onAlternar,children}:{titulo:string;resumo?:string;aberta:boolean;onAlternar?:()=>void;children:ReactNode}){
 return <section className="rounded-xl border border-border bg-card">
  {onAlternar?<button type="button" aria-expanded={aberta} onClick={onAlternar} className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"><span className="text-xs font-bold uppercase tracking-wide text-navy">{titulo}{resumo&&<span className="ml-2 font-normal normal-case tracking-normal text-muted-foreground">· {resumo}</span>}</span><ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${aberta?'rotate-180':''}`}/></button>
  :<h4 className="px-4 pt-3 text-xs font-bold uppercase tracking-wide text-navy">{titulo}</h4>}
  {aberta&&<div className={`grid gap-4 p-4 sm:grid-cols-2 ${onAlternar?'border-t border-border':''}`}>{children}</div>}
 </section>;
}

function LancamentoForm({open,onClose,inicial,onSaved}:LancamentoFormModalProps){
 const {empresa,podeEscrever}=useCorp(); const q=useFinanceiro();
 // Conta padrão (quando cadastrada) entra como sugestão inicial; nada é inventado.
 const contaPadrao=(q.data?.contas||[]).find(c=>c.ativa&&(c as {padrao?:boolean}).padrao)?.id;
 const [original]=useState<Partial<CamposLancamento>>(()=>({tipo:'pagar',descricao:'',valor:0,data_emissao:hoje(),data_vencimento:hoje(),...(contaPadrao&&!inicial?.id?{conta_bancaria_id:contaPadrao}:{}),...inicial}));
 const [f,setF]=useState<Partial<CamposLancamento>>(original);const [quantidade,setQuantidade]=useState(1);const [modo,setModo]=useState('unico');const [arquivos,setArquivos]=useState<File[]>([]);
 const [jaPago,setJaPago]=useState(false);const [dataPagamento,setDataPagamento]=useState(hoje());
 const [lendoBoleto,setLendoBoleto]=useState(false);const [boletoLido,setBoletoLido]=useState<DadosBoletoExtraidos|null>(null);
 const [pagarBoleto,setPagarBoleto]=useState<DadosPagamentoBoleto|null>(null);
 const inputArquivoRef=useRef<HTMLInputElement|null>(null);
 const [abertas,setAbertas]=useState(()=>({classificacao:CLASSIFICACAO.some(k=>original[k]),detalhes:DETALHES.some(k=>original[k]),parcelamento:false,anexos:false}));
 const alternar=(k:keyof typeof abertas)=>setAbertas(s=>({...s,[k]:!s[k]}));
 const [pedido,setPedido]=useState<(PedidoCadastroRapido&{campo:keyof CamposLancamento})|null>(null);
 const [tentou,setTentou]=useState(false);
 const rascunho=useRascunho({escopo:`financeiro:lancamento:${original.id??`novo:${original.tipo}:${original.contraparte_id??''}`}`,valor:{f,quantidade,modo},aplicar:v=>{setF(v.f);setQuantidade(v.quantidade);setModo(v.modo);},base:original.id?original:undefined,rotulo:original.id?'Edição de lançamento':'Novo lançamento'});
 const fechar=()=>{if(pedido)return;if(rascunho.sujo&&!window.confirm('Fechar o formulário? O rascunho continua guardado e será recuperado quando você voltar.'))return;onClose();};
 const set=(k:keyof CamposLancamento,v:unknown)=>setF(s=>({...s,[k]:v}));
 const lancamentos=useMemo(()=>q.data?.lancamentos||[],[q.data?.lancamentos]);
 const natureza=f.tipo==='receber'?'receita':'despesa';const papel=f.tipo==='receber'?'cliente':'fornecedor';
 const contrapartes=(q.data?.contrapartes||[]).filter(x=>x.ativo&&(x.tipo===papel||x.tipo==='ambos')||x.id===f.contraparte_id);
 const categorias=(q.data?.categorias||[]).filter(x=>x.ativa&&x.tipo===natureza||x.id===f.categoria_id);
 const centros=(q.data?.centros||[]).filter(x=>x.ativo||x.id===f.centro_custo_id);
 const contas=(q.data?.contas||[]).filter(x=>x.ativa||x.id===f.conta_bancaria_id);
 const nomeDe=(lista:{id:string;nome:string}[],id?:string|null)=>lista.find(x=>x.id===id)?.nome;

 // ── Validação junto aos campos ──
 const n=modo==='unico'?1:quantidade;
 const erros={descricao:!f.descricao?.trim()?'Informe a descrição':undefined,valor:!f.valor||f.valor<=0?'Informe um valor maior que zero':undefined,data_vencimento:!f.data_vencimento?'Informe o vencimento':undefined,quantidade:!Number.isInteger(n)||n<1||n>120?'Informe de 1 a 120':undefined};
 const mostrar=(k:keyof typeof erros)=>tentou?erros[k]:undefined;

 // ── Prévia das parcelas/ocorrências (mesma regra usada ao salvar) ──
 const previa=useMemo(()=>{if(!f.valor||f.valor<=0||!f.data_vencimento||erros.quantidade)return [];const valores=modo==='parcelas'?parcelar(f.valor,n):Array(n).fill(f.valor);return valores.map((valor:number,i:number)=>({valor,vencimento:adicionarData(f.data_vencimento!,i,passo(modo))}));},[f.valor,f.data_vencimento,modo,n,erros.quantidade]);
 const total=previa.length?somar(previa.map(p=>p.valor)):Number(f.valor||0);

 // ── Sugestões: nunca aplicadas sem um clique ──
 const ultimoDaContraparte=useMemo(()=>f.contraparte_id?lancamentos.filter(l=>l.contraparte_id===f.contraparte_id&&l.tipo===f.tipo&&l.status!=='cancelado'&&l.id!==f.id).sort((a,b)=>b.created_at.localeCompare(a.created_at))[0]:undefined,[lancamentos,f.contraparte_id,f.tipo,f.id]);
 const sugestaoContraparte=useMemo(()=>{if(!ultimoDaContraparte)return null;const s:Partial<CamposLancamento>={};
  if(ultimoDaContraparte.categoria_id&&ultimoDaContraparte.categoria_id!==f.categoria_id&&categorias.some(c=>c.id===ultimoDaContraparte.categoria_id))s.categoria_id=ultimoDaContraparte.categoria_id;
  if(ultimoDaContraparte.centro_custo_id&&ultimoDaContraparte.centro_custo_id!==f.centro_custo_id&&centros.some(c=>c.id===ultimoDaContraparte.centro_custo_id&&c.ativo))s.centro_custo_id=ultimoDaContraparte.centro_custo_id;
  if(ultimoDaContraparte.conta_bancaria_id&&ultimoDaContraparte.conta_bancaria_id!==f.conta_bancaria_id&&contas.some(c=>c.id===ultimoDaContraparte.conta_bancaria_id&&c.ativa))s.conta_bancaria_id=ultimoDaContraparte.conta_bancaria_id;
  if(ultimoDaContraparte.forma_pagamento&&!f.forma_pagamento)s.forma_pagamento=ultimoDaContraparte.forma_pagamento;
  return Object.keys(s).length?s:null;},[ultimoDaContraparte,f.categoria_id,f.centro_custo_id,f.conta_bancaria_id,f.forma_pagamento,categorias,centros,contas]);
 const sugestaoCategoria=useMemo(()=>{
  const desc=normalizarTexto(f.descricao);if(f.categoria_id||desc.length<3)return null;
  const palavras=desc.split(' ').filter(p=>p.length>=4);
  // 1) categoria cujo nome aparece na descrição; 2) a mais usada em descrições parecidas do histórico.
  const porNome=categorias.find(c=>c.ativa&&normalizarTexto(c.nome).split(' ').filter(p=>p.length>=4).some(p=>palavras.includes(p)));
  if(porNome)return {id:porNome.id,motivo:'pelo nome da categoria'};
  const contagem=new Map<string,number>();
  for(const l of lancamentos)if(l.tipo===f.tipo&&l.categoria_id&&l.status!=='cancelado'&&normalizarTexto(l.descricao).split(' ').some(p=>p.length>=4&&palavras.includes(p)))contagem.set(l.categoria_id,(contagem.get(l.categoria_id)??0)+1);
  const melhor=[...contagem.entries()].sort((a,b)=>b[1]-a[1])[0];
  return melhor&&categorias.some(c=>c.id===melhor[0]&&c.ativa)?{id:melhor[0],motivo:'por lançamentos parecidos'}:null;
 },[f.descricao,f.categoria_id,f.tipo,categorias,lancamentos]);

 // ── Possível duplicidade (aviso imediato; a conferência definitiva é refeita no banco ao salvar) ──
 const possiveisDuplicados=useMemo(()=>{if(!f.valor||!f.data_vencimento)return [];const valorAtual=f.valor,vencAtual=f.data_vencimento;const desc=normalizarTexto(f.descricao);return lancamentos.filter(x=>x.id!==f.id&&x.status!=='cancelado'&&x.tipo===f.tipo&&(f.contraparte_id?x.contraparte_id===f.contraparte_id:desc.length>=3&&normalizarTexto(x.descricao)===desc)&&(previa.length?previa:[{valor:valorAtual,vencimento:vencAtual}]).some(p=>centavos(x.valor)===centavos(p.valor)&&Math.abs(Date.parse(x.data_vencimento)-Date.parse(p.vencimento))<=3*86400000));},[lancamentos,f.id,f.tipo,f.contraparte_id,f.descricao,f.valor,f.data_vencimento,previa]);

 const salvar=useMutation({mutationFn:async()=>{
 if(!podeEscrever||f.status==='cancelado'||f.status==='pago')throw new Error('Somente lançamentos abertos podem ser editados');
 if(!f.descricao?.trim()||!f.data_vencimento||!f.valor||f.valor<=0)throw new Error('Informe descrição, vencimento e valor positivo');
 if(!Number.isInteger(n)||n<1||n>120)throw new Error('Informe de 1 a 120 ocorrências');
 const valores=modo==='parcelas'?parcelar(f.valor,n):Array(n).fill(f.valor);const grupo=n>1?crypto.randomUUID():undefined;
 // Criar o lançamento nunca registra pagamento/recebimento: sempre nasce "aberto".
 const rows=valores.map((valor,i)=>{const vencimento=adicionarData(f.data_vencimento!,i,passo(modo));const {baixas:_baixas,...colunas}=f as typeof f&{baixas?:unknown};return {...colunas,descricao:f.descricao!.trim(),id:f.id||undefined,empresa_id:empresa.id,tipo:f.tipo!,valor,status:'aberto',data_vencimento:vencimento,data_competencia:f.data_competencia?adicionarData(f.data_competencia,i,passo(modo)):vencimento,grupo_id:grupo||f.grupo_id,parcela_numero:n>1?i+1:f.parcela_numero||1,parcela_total:n,recorrencia:['mensal','semanal','anual'].includes(modo)?modo:'nenhuma'};});
 // A consulta de duplicidade é renovada no momento de salvar, não depende do cache.
 if(f.contraparte_id){const {data,error}=await supabase.from('fin_lancamentos').select('id,valor,data_vencimento').eq('empresa_id',empresa.id).eq('contraparte_id',f.contraparte_id).neq('status','cancelado');if(error)throw error;const dup=rows.some(row=>data.some(x=>x.id!==f.id&&Math.round(x.valor*100)===Math.round(row.valor*100)&&Math.abs(Date.parse(x.data_vencimento)-Date.parse(row.data_vencimento))<=3*86400000));if(dup&&!window.confirm('Possível duplicidade: mesma contraparte, valor e vencimento próximo (±3 dias). Deseja continuar?'))throw new Error('Gravação interrompida');}
 else if(possiveisDuplicados.length&&!window.confirm('Possível duplicidade: já existe lançamento com a mesma descrição, valor e vencimento próximo (±3 dias). Deseja continuar?'))throw new Error('Gravação interrompida');
 const anexos:Json[]=Array.isArray(f.anexos)?[...f.anexos]:[];const enviados:string[]=[];
 try{for(const file of arquivos){const path=`${empresa.id}/lancamentos/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g,'_')}`;const {error}=await supabase.storage.from('financeiro-docs').upload(path,file);if(error)throw error;enviados.push(path);anexos.push({nome:file.name,path,mime:file.type,tamanho:file.size,enviado_em:new Date().toISOString()});}
 if(f.id){const {data,error}=await supabase.from('fin_lancamentos').update({...rows[0],anexos}).eq('empresa_id',empresa.id).eq('id',f.id).eq('status','aberto').select('id').single();if(error)throw error;return data.id;}
 // Em lote, chaves ausentes/indefinidas usam o padrão do banco (sem isto o id novo seguia como nulo).
 const {data,error}=await supabase.from('fin_lancamentos').insert(rows.map(r=>({...r,anexos})),{defaultToNull:false}).select('id');if(error)throw error;
 const novoId=data[0].id;
 if(jaPago&&modo==='unico'){
  const baixa=await supabase.rpc('fin_registrar_baixa',{_lancamento:novoId,_data:dataPagamento||hoje(),_valor:Number(f.valor),_juros:0,_desconto:0,_conta:f.conta_bancaria_id||'',_forma:f.forma_pagamento||'Boleto',_observacao:'Quitado no lançamento',_chave:crypto.randomUUID()});
  if(baixa.error)throw baixa.error;
 }
 return novoId;
 }catch(e){if(enviados.length)await supabase.storage.from('financeiro-docs').remove(enviados);throw e;}
 },onSuccess:id=>{toast.success(jaPago&&modo==='unico'?(f.tipo==='receber'?'Lançamento salvo como recebido':'Lançamento salvo como pago'):n>1?`${n} lançamentos salvos`:'Lançamento salvo');rascunho.marcarSalvo();void q.refresh();onSaved?.(id);onClose();},onError:e=>{rascunho.marcarErro();toast.error(`${erro(e)} Os dados continuam no formulário.`);}});

 const enviar=()=>{setTentou(true);if(Object.values(erros).some(Boolean)){if(erros.quantidade)setAbertas(s=>({...s,parcelamento:true}));toast.error('Confira os campos destacados.');return;}if(salvar.isPending)return;rascunho.marcarSalvando();salvar.mutate();};
 const campo=(key:keyof CamposLancamento,label:string,type='text',extra?:{required?:boolean;placeholder?:string;erro?:string;list?:string;className?:string})=><Field key={key} label={label} required={extra?.required} error={extra?.erro} className={extra?.className}><Input type={type} list={extra?.list} placeholder={extra?.placeholder} aria-invalid={!!extra?.erro||undefined} value={String(f[key]??'')} onChange={e=>set(key,e.target.value||null)}/></Field>;
 const novo=(aba:AbaCadastro,campoAlvo:keyof CamposLancamento)=>podeEscrever?()=>setPedido({aba,campo:campoAlvo,papel,natureza}):undefined;
 const editar=(aba:AbaCadastro,campoAlvo:keyof CamposLancamento,lista:unknown[])=>podeEscrever?(id:string)=>{const registro=(lista as (Record<string,unknown>&{id:string})[]).find(x=>x.id===id);if(registro)setPedido({aba,campo:campoAlvo,registro});}:undefined;
 const seletor=(key:keyof CamposLancamento,label:string,aba:AbaCadastro,lista:{id:string;nome:string;[k:string]:unknown}[],detalhe:(x:Record<string,unknown>)=>unknown,rotuloNovo:string)=><Field label={label}><SeletorBusca valor={f[key] as string|null} opcoes={lista.map(x=>({id:x.id,nome:x.nome,detalhe:(detalhe(x) as string)||null}))} onChange={v=>set(key,v)} placeholder="Selecionar ou pesquisar…" rotuloNovo={rotuloNovo} onNovo={novo(aba,key)} onEditar={editar(aba,key,lista)}/></Field>;
 const formaPagamentoId='formas-pagamento';

 const aoSelecionarArquivos=async(lista:File[])=>{
  setArquivos(lista);
  const pdf=lista.find(x=>x.type==='application/pdf'||x.name.toLowerCase().endsWith('.pdf'));
  if(!pdf){setBoletoLido(null);return;}
  setLendoBoleto(true);
  try{
   const dados=await extrairDadosBoletoPDF(pdf);
   setBoletoLido(dados);
   if(!dados.textoExtraido){
    toast.warning('PDF anexado, mas não há texto selecionável (imagem escaneada). Preencha os campos manualmente.');
    return;
   }
   const todasContrapartes=(q.data?.contrapartes||[]).filter(x=>x.ativo);
   const contraparteId=encontrarContraparteDoBoleto(dados,todasContrapartes);
   setF(s=>({
    ...s,
    tipo:'pagar',
    descricao:dados.descricaoSugerida||s.descricao,
    ...(dados.valor?{valor:dados.valor}:{}),
    ...(dados.dataVencimento?{data_vencimento:dados.dataVencimento}:{}),
    ...(dados.dataEmissao?{data_emissao:dados.dataEmissao}:{}),
    ...(dados.dataEmissao||dados.dataVencimento?{data_competencia:dados.dataEmissao||dados.dataVencimento}:{}),
    ...(dados.numeroDocumento?{documento_numero:dados.numeroDocumento}:{}),
    forma_pagamento:'Boleto',
    ...(contraparteId?{contraparte_id:contraparteId}:{}),
    ...(dados.observacaoSugerida?{observacao:dados.observacaoSugerida}:{}),
   }));
   setAbertas(a=>({...a,detalhes:true,anexos:true}));
   const encontrados=[
    dados.valor&&`valor ${moeda(dados.valor)}`,
    dados.dataVencimento&&`venc. ${fmtData(dados.dataVencimento)}`,
    dados.beneficiario&&dados.beneficiario,
   ].filter(Boolean);
   toast.success(encontrados.length?`Boleto lido automaticamente: ${encontrados.join(' · ')}`:'PDF lido e dados preenchidos no formulário.');
  }catch(e){
   console.error(e);
   toast.error('Não foi possível ler os dados deste PDF automaticamente, mas o arquivo segue anexado.');
  }finally{
   setLendoBoleto(false);
  }
 };

 const copiarLinhaDigitavel=async()=>{
  if(!boletoLido?.linhaDigitavel)return;
  try{
   await navigator.clipboard.writeText(boletoLido.linhaDigitavel);
   toast.success('Linha digitável copiada!');
  }catch{
   toast.error('Não foi possível copiar a linha digitável.');
  }
 };

 const limparCamposDoBoleto=()=>{
  setBoletoLido(null);
  if(!f.id){
   setF(s=>({
    ...s,
    descricao:original.descricao??'',
    valor:original.valor??0,
    data_vencimento:original.data_vencimento??hoje(),
    data_emissao:original.data_emissao??hoje(),
    data_competencia:original.data_competencia??null,
    documento_numero:original.documento_numero??null,
    forma_pagamento:original.forma_pagamento??null,
    contraparte_id:original.contraparte_id??null,
    observacao:original.observacao??null,
   }));
  }
 };

 const removerArquivoNovo=(idx:number)=>{
  const alvo=arquivos[idx];
  const proximos=arquivos.filter((_,i)=>i!==idx);
  setArquivos(proximos);
  if(inputArquivoRef.current)inputArquivoRef.current.value='';
  if(alvo&&boletoLido?.arquivo===alvo.name){
   limparCamposDoBoleto();
   toast.info('Boleto removido. Você já pode anexar outro arquivo.');
  }else if(alvo){
   toast.info(`Anexo "${alvo.name}" removido.`);
  }
 };

 const removerBoleto=()=>{
  if(!boletoLido)return;
  const idx=arquivos.findIndex(a=>a.name===boletoLido.arquivo);
  if(idx>=0){removerArquivoNovo(idx);return;}
  limparCamposDoBoleto();
  if(inputArquivoRef.current)inputArquivoRef.current.value='';
  toast.info('Boleto removido.');
 };

 const removerAnexoSalvo=(idx:number)=>{
  if(!Array.isArray(f.anexos))return;
  set('anexos',f.anexos.filter((_,i)=>i!==idx));
  toast.info('Anexo removido do lançamento.');
 };

 const resumo=<aside className="space-y-3 rounded-xl border border-navy/15 bg-secondary/50 p-4 lg:sticky lg:top-0">
  <p className="text-xs font-bold uppercase tracking-wide text-navy">Resumo do lançamento</p>
  <div><p className="text-xs text-muted-foreground">{previa.length>1?(modo==='parcelas'?'Valor total parcelado':'Total das ocorrências'):'Valor do título'}</p><p className="text-2xl font-bold tabular-nums text-navy">{moeda(total)}</p>{previa.length>1&&<p className="text-xs text-muted-foreground">{previa.length} × {modo==='parcelas'?`a partir de ${moeda(Math.min(...previa.map(p=>p.valor)))}`:moeda(previa[0].valor)}</p>}</div>
  <dl className="space-y-1.5 text-sm">
   <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Tipo</dt><dd className="font-medium">{f.tipo==='receber'?'A receber':'A pagar'}</dd></div>
   <div className="flex justify-between gap-2"><dt className="text-muted-foreground">{f.tipo==='receber'?'Cliente':'Fornecedor'}</dt><dd className="truncate text-right font-medium">{nomeDe(contrapartes,f.contraparte_id)??'—'}</dd></div>
   <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Categoria</dt><dd className="truncate text-right font-medium">{nomeDe(categorias,f.categoria_id)??'—'}</dd></div>
   <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Vencimento</dt><dd className="font-medium">{previa.length>1?`${fmtData(previa[0].vencimento)} a ${fmtData(previa[previa.length-1].vencimento)}`:f.data_vencimento?fmtData(f.data_vencimento):'—'}</dd></div>
   <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Situação inicial</dt><dd className={jaPago&&modo==='unico'&&!f.id?'font-semibold text-emerald-700':'font-semibold text-navy'}>{jaPago&&modo==='unico'&&!f.id?(f.tipo==='receber'?'✓ Já recebido':'✓ Já pago'):'Em aberto'}</dd></div>
  </dl>
  {boletoLido&&boletoLido.textoExtraido&&<div className="space-y-1.5 rounded-lg border border-gold/50 bg-card p-3 text-xs">
   <p className="flex items-center gap-1.5 font-semibold text-navy"><FileText className="h-3.5 w-3.5 text-gold"/>Dados do boleto</p>
   {boletoLido.banco&&<div><span className="text-muted-foreground">Banco: </span><span className="font-medium text-navy">{boletoLido.codigoBanco?`${boletoLido.codigoBanco} · `:''}{boletoLido.banco}</span></div>}
   {boletoLido.beneficiario&&<div><span className="text-muted-foreground">Beneficiário: </span><span className="font-medium text-navy">{boletoLido.beneficiario}</span></div>}
   {boletoLido.cnpjBeneficiario&&<div><span className="text-muted-foreground">CNPJ: </span><span className="font-mono text-navy">{boletoLido.cnpjBeneficiario}</span></div>}
   {boletoLido.nossoNumero&&<div><span className="text-muted-foreground">Nosso nº: </span><span className="font-mono text-navy">{boletoLido.nossoNumero}</span></div>}
   {boletoLido.linhaDigitavelFormatada&&<div className="pt-1">
    <span className="text-muted-foreground">Linha digitável:</span>
    <p className="mt-0.5 break-all rounded bg-secondary/70 p-1.5 font-mono text-[11px] text-navy">{boletoLido.linhaDigitavelFormatada}</p>
    <div className="mt-1.5 flex flex-wrap items-center gap-2">
     <button type="button" onClick={copiarLinhaDigitavel} className="inline-flex items-center gap-1 text-[11px] font-medium text-navy hover:underline"><Copy className="h-3 w-3"/>Copiar</button>
     {boletoLido.linhaDigitavel&&<button type="button" onClick={()=>setPagarBoleto({linhaDigitavel:boletoLido.linhaDigitavel!,beneficiario:boletoLido.beneficiario,valor:f.valor||boletoLido.valor,vencimento:f.data_vencimento||boletoLido.dataVencimento,descricao:f.descricao})} className="inline-flex items-center gap-1 rounded bg-navy px-2 py-0.5 text-[11px] font-medium text-white hover:bg-navy/90"><Landmark className="h-3 w-3 text-gold"/>Pagar no banco</button>}
    </div>
   </div>}
  </div>}
  <p className="text-xs text-muted-foreground">{jaPago&&modo==='unico'&&!f.id?'O título já será salvo como quitado e entrará no caixa imediatamente.':'Você pode marcar "Já pago" ao lado se acabou de pagar no banco.'}</p>
 </aside>;

 return <>
 <Modal open={open} onClose={fechar} title={f.id?'Editar lançamento financeiro':'Novo lançamento financeiro'} description="Preencha os dados para registrar um título" size="xl"
  footer={<><span className="mr-auto self-center text-sm text-muted-foreground">Total <strong className="tabular-nums text-navy">{moeda(total)}</strong>{previa.length>1?` · ${previa.length} ${modo==='parcelas'?'parcelas':'ocorrências'}`:''}</span><Button type="button" variant="outline" disabled={salvar.isPending} onClick={fechar}>Cancelar</Button><Button type="submit" form="form-lancamento" loading={salvar.isPending} disabled={!podeEscrever||!q.data||salvar.isPending}>Salvar lançamento</Button></>}>
 <form id="form-lancamento" noValidate onSubmit={e=>{e.preventDefault();enviar();}} className="space-y-4">
 <EstadoSalvamento r={rascunho} onDescartar={()=>{rascunho.descartar();setF(original);setQuantidade(1);setModo('unico');}}/>
 <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
 <div className="min-w-0 space-y-3">
 <Secao titulo="Dados principais" aberta>
  <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
   <div role="radiogroup" aria-label="Tipo" className="inline-flex w-fit rounded-xl border border-border bg-secondary/60 p-1">{([['pagar','A pagar'],['receber','A receber']] as const).map(([v,l])=><button key={v} type="button" role="radio" aria-checked={f.tipo===v} onClick={()=>setF(s=>s.tipo===v?s:{...s,tipo:v,categoria_id:null})} className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${f.tipo===v?'bg-navy text-primary-foreground shadow-sm':'text-muted-foreground hover:text-navy'}`}>{l}</button>)}</div>
   {!f.id&&modo==='unico'&&<div role="radiogroup" aria-label="Situação" className="inline-flex w-fit rounded-xl border border-border bg-secondary/60 p-1">
    <button type="button" role="radio" aria-checked={!jaPago} onClick={()=>setJaPago(false)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${!jaPago?'bg-card text-navy shadow-sm':'text-muted-foreground hover:text-navy'}`}>Em aberto</button>
    <button type="button" role="radio" aria-checked={jaPago} onClick={()=>setJaPago(true)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${jaPago?'bg-emerald-600 text-white shadow-sm':'text-muted-foreground hover:text-emerald-700'}`}>{f.tipo==='receber'?'✓ Já recebido':'✓ Já pago'}</button>
   </div>}
  </div>
  {!f.id&&modo==='unico'&&jaPago&&<div className="grid gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 sm:col-span-2 sm:grid-cols-2">
   <Field label={f.tipo==='receber'?'Data do recebimento':'Data do pagamento'}><Input type="date" value={dataPagamento} onChange={e=>setDataPagamento(e.target.value||hoje())}/></Field>
   {contas.length>0?<Field label="Conta bancária (opcional)"><Select value={String(f.conta_bancaria_id??'')} onChange={e=>set('conta_bancaria_id',e.target.value||null)}><option value="">Selecionar conta…</option>{contas.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}</Select></Field>:<div className="flex items-end text-xs text-emerald-800">Será salvo como quitado diretamente no caixa.</div>}
  </div>}
  {campo('descricao','Descrição','text',{required:true,placeholder:f.tipo==='receber'?'Ex.: Mensalidade de novembro':'Ex.: Aluguel da sede — novembro',erro:mostrar('descricao'),className:'sm:col-span-2'})}
  <Field label="Valor (R$)" required error={mostrar('valor')} hint="Digite o valor em reais: 62000 = R$ 62.000,00"><CampoMoeda aria-label="Valor (R$)" zeroVazio valor={f.valor} invalido={!!mostrar('valor')} onValor={v=>set('valor',v??0)}/></Field>
  {campo('data_vencimento','Vencimento','date',{required:true,erro:mostrar('data_vencimento')})}
  {seletor('contraparte_id',f.tipo==='receber'?'Cliente':'Fornecedor','contrapartes',contrapartes,x=>x.documento,`Novo ${papel}`)}
  <div className="space-y-1.5">{seletor('categoria_id','Categoria','categorias',categorias,x=>x.codigo,'Nova categoria')}
   {sugestaoCategoria&&<button type="button" onClick={()=>set('categoria_id',sugestaoCategoria.id)} className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-gold/10 px-2.5 py-0.5 text-xs text-navy hover:bg-gold/20"><Lightbulb className="h-3 w-3"/>Sugestão {sugestaoCategoria.motivo}: <strong>{nomeDe(categorias,sugestaoCategoria.id)}</strong> · usar</button>}</div>
  {sugestaoContraparte&&<div className="flex flex-wrap items-center gap-2 rounded-lg border border-gold/50 bg-gold/5 p-3 text-sm sm:col-span-2"><Lightbulb className="h-4 w-4 text-gold"/><span className="min-w-0 flex-1">Último lançamento deste {papel}: {[sugestaoContraparte.categoria_id&&`categoria ${nomeDe(categorias,sugestaoContraparte.categoria_id)}`,sugestaoContraparte.centro_custo_id&&`centro ${nomeDe(centros,sugestaoContraparte.centro_custo_id)}`,sugestaoContraparte.conta_bancaria_id&&`conta ${nomeDe(contas,sugestaoContraparte.conta_bancaria_id)}`,sugestaoContraparte.forma_pagamento&&`forma ${sugestaoContraparte.forma_pagamento}`].filter(Boolean).join(' · ')}</span><Button type="button" size="sm" variant="outline" onClick={()=>setF(s=>({...s,...sugestaoContraparte}))}>Aplicar sugestões</Button></div>}
  {possiveisDuplicados.length>0&&<div role="alert" className="flex gap-2 rounded-lg border border-warning/50 bg-warning/10 p-3 text-sm sm:col-span-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-strong"/><span>Possível duplicidade: {possiveisDuplicados.slice(0,2).map(x=>`"${x.descricao}" de ${moeda(Number(x.valor))} com vencimento ${fmtData(x.data_vencimento)}`).join('; ')}{possiveisDuplicados.length>2?` e mais ${possiveisDuplicados.length-2}`:''}. Confira antes de salvar.</span></div>}
 </Secao>
 <Secao titulo="Classificação" resumo={nomeDe(centros,f.centro_custo_id)??'centro de custo, setor, projeto e contrato'} aberta={abertas.classificacao} onAlternar={()=>alternar('classificacao')}>
  <div className="sm:col-span-2">{seletor('centro_custo_id','Centro de custo','centros',centros,x=>x.codigo,'Novo centro de custo')}</div>
  {campo('setor','Setor')}{campo('projeto','Projeto')}{campo('contrato','Contrato')}{campo('atividade','Atividade')}
 </Secao>
 <Secao titulo="Detalhes financeiros" resumo={nomeDe(contas,f.conta_bancaria_id)??'conta, competência, emissão, documento e forma'} aberta={abertas.detalhes} onAlternar={()=>alternar('detalhes')}>
  <div className="sm:col-span-2">{seletor('conta_bancaria_id','Conta bancária','contas',contas,x=>x.banco,'Nova conta bancária')}</div>
  {campo('data_competencia','Competência (padrão: vencimento)','date')}{campo('data_emissao','Emissão','date')}
  {campo('documento_numero','Documento nº','text',{placeholder:'NF, boleto, contrato…'})}
  {campo('forma_pagamento','Forma de pagamento','text',{list:formaPagamentoId,placeholder:'Escolha ou digite'})}<datalist id={formaPagamentoId}>{FORMAS.map(x=><option key={x} value={x}/>)}</datalist>
  {campo('observacao','Observações','text',{className:'sm:col-span-2'})}
 </Secao>
 {!f.id&&<Secao titulo="Parcelamento" resumo={modo==='unico'?'pagamento único':`${MODOS.find(m=>m[0]===modo)?.[1]} · ${quantidade}×`} aberta={abertas.parcelamento} onAlternar={()=>alternar('parcelamento')}>
  <Field label="Forma de geração"><Select value={modo} onChange={e=>setModo(e.target.value)}>{MODOS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</Select></Field>
  {modo!=='unico'&&<Field label="Quantidade" error={mostrar('quantidade')} hint={modo==='parcelas'?'O valor é dividido entre as parcelas':'Cada ocorrência repete o valor integral'}><Input type="number" min={1} max={120} value={quantidade} aria-invalid={!!mostrar('quantidade')||undefined} onChange={e=>setQuantidade(Number(e.target.value))}/></Field>}
  {modo!=='unico'&&previa.length>0&&<div className="sm:col-span-2"><p className="mb-1.5 text-xs font-medium text-muted-foreground">Prévia dos vencimentos</p><ol className="grid max-h-48 gap-1 overflow-y-auto rounded-lg border border-border p-2 text-sm sm:grid-cols-2">{previa.map((p,i)=><li key={i} className="flex justify-between gap-2 rounded px-2 py-1 odd:bg-secondary/60"><span>{i+1}/{previa.length} · {fmtData(p.vencimento)}</span><span className="tabular-nums font-medium">{moeda(p.valor)}</span></li>)}</ol></div>}
 </Secao>}
 <Secao titulo="Anexos" resumo={arquivos.length?`${arquivos.length} arquivo(s) para enviar`:Array.isArray(f.anexos)&&f.anexos.length?`${f.anexos.length} anexado(s)`:'anexe um boleto PDF para preencher automaticamente'} aberta={abertas.anexos} onAlternar={()=>alternar('anexos')}>
  <Field label="Adicionar arquivos (PDF de boleto preenche o formulário automaticamente)" className="sm:col-span-2"><Input ref={inputArquivoRef} type="file" multiple accept=".pdf,image/*,.xml" onChange={e=>{void aoSelecionarArquivos(Array.from(e.target.files||[]));}}/></Field>
  {lendoBoleto&&<div className="flex items-center gap-2 rounded-lg border border-gold/50 bg-gold/10 px-3 py-2 text-sm text-navy sm:col-span-2"><Loader2 className="h-4 w-4 animate-spin text-gold"/>Lendo informações do boleto PDF…</div>}
  {boletoLido&&!lendoBoleto&&<div className={`space-y-2 rounded-xl border p-3.5 text-sm sm:col-span-2 ${boletoLido.textoExtraido?'border-success/40 bg-success/5':'border-warning/50 bg-warning/10'}`}>
   <div className="flex flex-wrap items-center justify-between gap-2">
    <p className="flex items-center gap-1.5 font-semibold text-navy">{boletoLido.textoExtraido?<><CheckCircle2 className="h-4 w-4 text-success-strong"/>Informações extraídas do boleto</>:<><AlertTriangle className="h-4 w-4 text-warning-strong"/>PDF sem texto selecionável</>}</p>
    <div className="flex flex-wrap items-center gap-1.5">
     {boletoLido.textoExtraido&&boletoLido.beneficiario&&!f.contraparte_id&&podeEscrever&&<Button type="button" size="sm" variant="outline" onClick={()=>setPedido({aba:'contrapartes',campo:'contraparte_id',papel:'fornecedor',nomeSugerido:boletoLido.beneficiario??undefined,documentoSugerido:boletoLido.cnpjBeneficiario??undefined})}>+ Cadastrar fornecedor</Button>}
     <Button type="button" size="sm" variant="outline" onClick={removerBoleto} className="text-destructive hover:text-destructive"><Trash2 className="mr-1 h-3.5 w-3.5"/>Remover boleto</Button>
    </div>
   </div>
   {boletoLido.textoExtraido?<><dl className="grid gap-x-4 gap-y-1.5 text-xs sm:grid-cols-2">
    <div><dt className="text-muted-foreground">Beneficiário</dt><dd className="font-medium text-navy">{boletoLido.beneficiario??'Não identificado'}</dd></div>
    <div><dt className="text-muted-foreground">CNPJ do Beneficiário</dt><dd className="font-mono font-medium text-navy">{boletoLido.cnpjBeneficiario??'—'}</dd></div>
    <div><dt className="text-muted-foreground">Banco</dt><dd className="font-medium text-navy">{boletoLido.banco?`${boletoLido.codigoBanco?`${boletoLido.codigoBanco} - `:''}${boletoLido.banco}`:'—'}</dd></div>
    <div><dt className="text-muted-foreground">Valor</dt><dd className="font-semibold tabular-nums text-navy">{boletoLido.valor?moeda(boletoLido.valor):'—'}</dd></div>
    <div><dt className="text-muted-foreground">Vencimento</dt><dd className="font-medium text-navy">{boletoLido.dataVencimento?fmtData(boletoLido.dataVencimento):'—'}</dd></div>
    <div><dt className="text-muted-foreground">Emissão</dt><dd className="font-medium text-navy">{boletoLido.dataEmissao?fmtData(boletoLido.dataEmissao):'—'}</dd></div>
    <div><dt className="text-muted-foreground">Nº do documento</dt><dd className="font-mono font-medium text-navy">{boletoLido.numeroDocumento??'—'}</dd></div>
    <div><dt className="text-muted-foreground">Nosso número</dt><dd className="font-mono font-medium text-navy">{boletoLido.nossoNumero??'—'}</dd></div>
    {boletoLido.pagador&&<div className="sm:col-span-2"><dt className="text-muted-foreground">Pagador</dt><dd className="font-medium text-navy">{boletoLido.pagador}</dd></div>}
    {boletoLido.linhaDigitavelFormatada&&<div className="sm:col-span-2"><dt className="text-muted-foreground">Linha digitável</dt><dd className="mt-0.5 flex flex-wrap items-center gap-2"><code className="break-all rounded bg-card px-2 py-1 font-mono text-[11px] text-navy ring-1 ring-border">{boletoLido.linhaDigitavelFormatada}</code><Button type="button" size="sm" variant="outline" onClick={copiarLinhaDigitavel}><Copy className="mr-1 h-3 w-3"/>Copiar</Button>{boletoLido.linhaDigitavel&&<Button type="button" size="sm" variant="outline" onClick={()=>setPagarBoleto({linhaDigitavel:boletoLido.linhaDigitavel!,beneficiario:boletoLido.beneficiario,valor:f.valor||boletoLido.valor,vencimento:f.data_vencimento||boletoLido.dataVencimento,descricao:f.descricao})}><Landmark className="mr-1 h-3.5 w-3.5"/>Pagar no banco</Button>}</dd></div>}
   </dl>
   {boletoLido.linhaDigitavel&&<div className="border-t border-success/25 pt-3"><PagamentoBoletoInline linhaDigitavel={boletoLido.linhaDigitavel} compacto/></div>}</>:<p className="text-xs text-muted-foreground">Este PDF parece ser uma imagem digitalizada. O arquivo continua anexado, mas os campos precisam ser conferidos manualmente.</p>}
  </div>}
  {(arquivos.length>0||(Array.isArray(f.anexos)&&f.anexos.length>0))&&<ul className="space-y-1.5 text-sm sm:col-span-2">{(Array.isArray(f.anexos)?f.anexos as {nome?:string}[]:[]).map((a,i)=><li key={`a${i}`} className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-secondary/40 px-2.5 py-1.5 text-muted-foreground"><span className="flex min-w-0 items-center gap-1.5 truncate"><Paperclip className="h-3.5 w-3.5 shrink-0"/><span className="truncate">{a?.nome??'Anexo'}</span><span className="shrink-0 text-xs">· já anexado</span></span>{podeEscrever&&<button type="button" onClick={()=>removerAnexoSalvo(i)} className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5"/>Remover</button>}</li>)}{arquivos.map((a,i)=><li key={`n${i}`} className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-1.5"><span className="flex min-w-0 items-center gap-1.5 truncate"><Paperclip className="h-3.5 w-3.5 shrink-0 text-navy"/><span className="truncate font-medium text-navy">{a.name}</span><span className="shrink-0 text-xs text-muted-foreground">· será enviado ao salvar</span></span><button type="button" onClick={()=>removerArquivoNovo(i)} className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5"/>Remover</button></li>)}</ul>}
 </Secao>
 <AvisoAnexosRascunho quantidade={arquivos.length}/>
 </div>
 {resumo}
 </div>
 </form></Modal>
 {pedido&&<CadastroRapidoModal pedido={pedido} onClose={()=>setPedido(null)} onSalvo={id=>{set(pedido.campo,id);setPedido(null);void q.refresh();}}/>}
 <PagarBoletoModal dados={pagarBoleto} onClose={()=>setPagarBoleto(null)}/>
 </>;
}
