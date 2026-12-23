/** Cálculos monetários em centavos; datas civis ISO, sem dependência de fuso horário. */
/** Baixa efetiva (pagamento/recebimento) registrada no título. */
export type Liquidacao = { data_pagamento: string; valor: number; conta_bancaria_id?: string | null };
export type Movimento = { tipo: string; status: string; valor: number; valor_pago?: number | null; juros?: number | null; desconto?: number | null; baixas?: Liquidacao[] | null; data_vencimento: string; data_competencia?: string | null; data_pagamento?: string | null; conta_bancaria_id?: string | null; categoria_id?: string | null; centro_custo_id?: string | null; setor?: string | null };
export const centavos = (v: number) => Math.round(v * 100);
export const somar = (vs: number[]) => vs.reduce((s,v)=>s+centavos(v),0)/100;
export function parcelar(valor: number, n: number): number[] {
 const total=centavos(valor); if(!Number.isFinite(valor)||!Number.isInteger(n)||n<1||total<n) throw new Error('Valor deve comportar parcelas positivas');
 const base=Math.floor(total/n); return Array.from({length:n},(_,i)=>(i===n-1?total-base*(n-1):base)/100);
}
export function adicionarData(data: string, n: number, unidade: 'mensal'|'semanal'|'anual'='mensal') {
 const [y,m,d]=data.split('-').map(Number); const dt=new Date(Date.UTC(y,m-1,d));
 if(unidade==='semanal') dt.setUTCDate(d+7*n); else { dt.setUTCDate(1); dt.setUTCMonth(m-1+n*(unidade==='anual'?12:1)); const ultimo=new Date(Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()+1,0)).getUTCDate(); dt.setUTCDate(Math.min(d,ultimo)); }
 return dt.toISOString().slice(0,10);
}
export type Regime = 'caixa' | 'competencia';
/** Regime gerencial vigente nos painéis. Não há configuração persistida por empresa; a DRE permite alternar o regime na própria tela. */
export const REGIME_GERENCIAL_PADRAO: Regime = 'competencia';
/** Competência oficial do lançamento: data de competência; na ausência, o vencimento (mesmo padrão do formulário). */
export const dataCompetencia = (l: Pick<Movimento,'data_competencia'|'data_vencimento'>) => l.data_competencia || l.data_vencimento;
/** Liquidação efetiva: há data de pagamento e valor pago registrados e o lançamento não foi cancelado. */
export const liquidado = (l: Pick<Movimento,'status'|'valor_pago'|'data_pagamento'>) => l.status !== 'cancelado' && !!l.data_pagamento && l.valor_pago != null;
/** Valor efetivamente recebido/pago; nunca usa o valor integral do título como substituto. */
export const valorLiquidado = (l: Pick<Movimento,'status'|'valor_pago'|'data_pagamento'>) => liquidado(l) ? Math.max(0, Number(l.valor_pago)) : 0;
/** Liquidações do título por data: as baixas ativas registradas; títulos antigos sem baixas usam o pagamento único. */
export function liquidacoes(l: Pick<Movimento,'status'|'valor_pago'|'data_pagamento'|'conta_bancaria_id'|'baixas'>): Liquidacao[] {
 if (l.status === 'cancelado') return [];
 if (l.baixas?.length) return l.baixas;
 return liquidado(l) ? [{ data_pagamento: l.data_pagamento!, valor: Math.max(0, Number(l.valor_pago)), conta_bancaria_id: l.conta_bancaria_id ?? null }] : [];
}
/** Valor efetivamente pago/recebido com data dentro do período (cada baixa na sua própria data). */
export const valorLiquidadoEntre = (l: Parameters<typeof liquidacoes>[0], inicio: string, fim: string) => somar(liquidacoes(l).filter(b => b.data_pagamento >= inicio && b.data_pagamento <= fim).map(b => b.valor));
/** Quanto do título já foi abatido: valor pago − juros + desconto. */
export const valorAbatido = (l: Pick<Movimento,'status'|'valor_pago'|'juros'|'desconto'>) => l.status === 'cancelado' || l.valor_pago == null ? 0 : (centavos(Number(l.valor_pago)) - centavos(Number(l.juros ?? 0)) + centavos(Number(l.desconto ?? 0))) / 100;
/** Saldo ainda em aberto de um título aberto (desconta as baixas parciais já registradas). */
export const valorEmAberto = (l: Pick<Movimento,'status'|'valor'|'valor_pago'|'juros'|'desconto'>) => l.status !== 'aberto' ? 0 : Math.max(0, centavos(Number(l.valor)) - centavos(valorAbatido(l))) / 100;
export type SituacaoTitulo = 'aberto' | 'parcial' | 'quitado' | 'cancelado';
/** Situação exibida: em aberto, parcialmente pago/recebido, quitado ou cancelado. */
export const situacaoTitulo = (l: Pick<Movimento,'status'|'valor_pago'|'juros'|'desconto'>): SituacaoTitulo => l.status === 'cancelado' ? 'cancelado' : l.status === 'pago' ? 'quitado' : valorAbatido(l) > 0 ? 'parcial' : 'aberto';
export const rotuloSituacaoTitulo = (s: SituacaoTitulo, tipo: string) => s === 'parcial' ? (tipo === 'receber' ? 'parcialmente recebido' : 'parcialmente pago') : s === 'quitado' ? 'quitado' : s === 'cancelado' ? 'cancelado' : 'em aberto';
/** Uma baixa abate no máximo o saldo em aberto (mesma regra validada no banco). */
export const baixaExcedeSaldo = (saldo: number, valor: number, juros = 0, desconto = 0) => centavos(valor) - centavos(juros) + centavos(desconto) > centavos(saldo);
export const vencido=(l: Pick<Movimento,'status'|'data_vencimento'>, hoje: string)=>l.status==='aberto'&&l.data_vencimento<hoje;
export function saldo(contas: {id:string;saldo_inicial:number;data_saldo_inicial:string}[], ls: Movimento[], ate: string) {
 return somar(contas.filter(c=>c.data_saldo_inicial<=ate).map(c=>somar([c.saldo_inicial,...ls.flatMap(l=>liquidacoes(l).filter(b=>b.conta_bancaria_id===c.id&&b.data_pagamento>c.data_saldo_inicial&&b.data_pagamento<=ate).map(b=>(l.tipo==='receber'?1:-1)*b.valor))])));
}
export function chavePeriodo(data:string, unidade:'dia'|'semana'|'mes') { if(unidade==='mes') return data.slice(0,7); if(unidade==='dia')return data; const dt=new Date(data+'T00:00:00Z'); dt.setUTCDate(dt.getUTCDate()-((dt.getUTCDay()+6)%7));return dt.toISOString().slice(0,10); }
/** caixa = data de pagamento × valor liquidado; competencia = competência × valor do título; projetado = vencimento × saldo em aberto. */
export function agregar(ls: Movimento[], inicio:string,fim:string,unidade:'dia'|'semana'|'mes',regime:Regime|'projetado') {
 const grupos=new Map<string,{periodo:string;receitas:number;despesas:number}>();
 const add=(tipo:string,data:string|null|undefined,valor:number)=>{if(!data||data<inicio||data>fim)return;const key=chavePeriodo(data,unidade);const g=grupos.get(key)||{periodo:key,receitas:0,despesas:0};const campo=tipo==='receber'?'receitas':'despesas';g[campo]=somar([g[campo],valor]);grupos.set(key,g);};
 for(const l of ls){if(l.status==='cancelado'||(regime==='projetado'&&l.status!=='aberto'))continue; if(regime==='caixa'){for(const b of liquidacoes(l))add(l.tipo,b.data_pagamento,b.valor);continue;} add(l.tipo,regime==='competencia'?dataCompetencia(l):l.data_vencimento,regime==='projetado'?valorEmAberto(l):l.valor); }return [...grupos.values()].sort((a,b)=>a.periodo.localeCompare(b.periodo));
}
export function dre(ls:Movimento[],categorias:{id:string;grupo_dre:string}[],inicio:string,fim:string,regime:Regime){
 const grupos:Record<string,number>={};for(const l of ls){if(l.status==='cancelado')continue;const valor=regime==='caixa'?valorLiquidadoEntre(l,inicio,fim):(()=>{const d=dataCompetencia(l);return d&&d>=inicio&&d<=fim?Number(l.valor):0;})();if(!valor)continue;const grupo=categorias.find(c=>c.id===l.categoria_id)?.grupo_dre||'sem_classificacao';grupos[grupo]=somar([grupos[grupo]||0,(l.tipo==='receber'?1:-1)*valor]);}
 const receita=grupos.receita_bruta||0;const contribuicao=somar(['receita_bruta','deducoes','impostos','custo_variavel'].map(g=>grupos[g]||0));const operacional=somar([contribuicao,...['custo_fixo','despesa_operacional','despesa_administrativa','despesa_pessoal'].map(g=>grupos[g]||0)]);const liquido=somar([operacional,grupos.receita_financeira||0,grupos.despesa_financeira||0]);
 /** Resultado gerencial = todos os lançamentos do regime, inclusive os sem classificação; igual ao dos painéis. */
 const gerencial=somar(Object.values(grupos));
 return {grupos,receita,contribuicao,operacional,liquido,gerencial,margemContribuicao:receita?contribuicao/receita*100:null,margemLiquida:receita?liquido/receita*100:null};
}
export function documentoValido(raw:string){const s=raw.replace(/\D/g,'');if(![11,14].includes(s.length)||/^(\d)\1+$/.test(s))return false;const dig=(base:string, pesos:number[])=>{const r=[...base].reduce((t,v,i)=>t+Number(v)*pesos[i],0)%11;return r<2?0:11-r;};if(s.length===11){const a=dig(s.slice(0,9),[10,9,8,7,6,5,4,3,2]);return a===+s[9]&&dig(s.slice(0,10),[11,10,9,8,7,6,5,4,3,2])===+s[10];}return dig(s.slice(0,12),[5,4,3,2,9,8,7,6,5,4,3,2])===+s[12]&&dig(s.slice(0,13),[6,5,4,3,2,9,8,7,6,5,4,3,2])===+s[13];}
export function mascaraDocumento(raw:string){const s=raw.replace(/\D/g,'').slice(0,14);return s.length<=11?s.replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/,'$1.$2.$3').replace(/(\d{3})(\d{1,2})$/,'$1-$2'):s.replace(/^(\d{2})(\d)/,'$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/,'$1.$2.$3').replace(/(\d{3})(\d{4})/,'$1/$2').replace(/(\d{4})(\d{1,2})$/,'$1-$2');}
export type IndicadoresFinanceiros = {
 receitas_previstas: number; recebimentos_realizados: number;
 despesas_previstas: number; pagamentos_realizados: number;
 resultado_caixa: number; resultado_gerencial: number;
 contas_vencidas_pagar: number; contas_vencidas_receber: number;
};
/** Primeiro e último dia do mês civil da data ISO informada. */
export function periodoMes(data: string) { const [y,m]=data.split('-').map(Number); return { inicio: `${data.slice(0,7)}-01`, fim: new Date(Date.UTC(y,m,0)).toISOString().slice(0,10) }; }
/**
 * Indicadores oficiais usados pelo FINANCEIRO e pela DIREÇÃO GERAL (mesma função, mesmos critérios):
 * - previstas: títulos não cancelados cuja competência cai no período, pelo valor do título;
 * - realizados: valores efetivamente liquidados com data de pagamento no período;
 * - vencidas: saldo em aberto de títulos abertos com vencimento anterior a hoje (independe do período);
 * - resultado de caixa: recebimentos − pagamentos realizados; gerencial: conforme o regime.
 */
export function indicadoresFinanceiros(ls: Pick<Movimento,'tipo'|'status'|'valor'|'valor_pago'|'juros'|'desconto'|'baixas'|'conta_bancaria_id'|'data_vencimento'|'data_competencia'|'data_pagamento'>[], p: { inicio: string; fim: string; hoje: string; regime?: Regime }): IndicadoresFinanceiros {
 const ativos=ls.filter(l=>l.status!=='cancelado');
 const no=(d:string|null|undefined)=>!!d&&d>=p.inicio&&d<=p.fim;
 const previsto=(t:string)=>somar(ativos.filter(l=>l.tipo===t&&no(dataCompetencia(l))).map(l=>Number(l.valor)));
 const realizado=(t:string)=>somar(ativos.filter(l=>l.tipo===t).map(l=>valorLiquidadoEntre(l,p.inicio,p.fim)));
 const emAtraso=(t:string)=>somar(ls.filter(l=>l.tipo===t&&vencido(l,p.hoje)).map(valorEmAberto));
 const receitas_previstas=previsto('receber'),despesas_previstas=previsto('pagar');
 const recebimentos_realizados=realizado('receber'),pagamentos_realizados=realizado('pagar');
 const resultado_caixa=somar([recebimentos_realizados,-pagamentos_realizados]);
 const resultado_gerencial=(p.regime??REGIME_GERENCIAL_PADRAO)==='caixa'?resultado_caixa:somar([receitas_previstas,-despesas_previstas]);
 return {receitas_previstas,recebimentos_realizados,despesas_previstas,pagamentos_realizados,resultado_caixa,resultado_gerencial,contas_vencidas_pagar:emAtraso('pagar'),contas_vencidas_receber:emAtraso('receber')};
}

/**
 * Títulos que compõem cada indicador oficial — mesmo critério de `indicadoresFinanceiros`.
 * Usado pelas listagens abertas a partir de um indicador (Financeiro e Direção Geral).
 */
export type ChaveIndicadorFinanceiro = keyof IndicadoresFinanceiros;
export function lancamentoNoIndicador(
  l: Pick<Movimento,'tipo'|'status'|'valor_pago'|'baixas'|'conta_bancaria_id'|'data_vencimento'|'data_competencia'|'data_pagamento'>,
  indicador: ChaveIndicadorFinanceiro,
  p: { inicio: string; fim: string; hoje: string; regime?: Regime },
): boolean {
  const no=(d:string|null|undefined)=>!!d&&d>=p.inicio&&d<=p.fim;
  const previsto=(t:string)=>l.status!=='cancelado'&&l.tipo===t&&no(dataCompetencia(l));
  const realizado=(t:string)=>l.status!=='cancelado'&&l.tipo===t&&liquidacoes(l).some(b=>no(b.data_pagamento));
  switch (indicador) {
    case 'receitas_previstas': return previsto('receber');
    case 'despesas_previstas': return previsto('pagar');
    case 'recebimentos_realizados': return realizado('receber');
    case 'pagamentos_realizados': return realizado('pagar');
    case 'resultado_caixa': return realizado('receber')||realizado('pagar');
    case 'resultado_gerencial': return (p.regime??REGIME_GERENCIAL_PADRAO)==='caixa'?realizado('receber')||realizado('pagar'):previsto('receber')||previsto('pagar');
    case 'contas_vencidas_pagar': return l.tipo==='pagar'&&vencido(l,p.hoje);
    case 'contas_vencidas_receber': return l.tipo==='receber'&&vencido(l,p.hoje);
  }
}
/** Indicadores que independem do período (vencidas olham só a data de hoje). */
export const INDICADOR_SEM_PERIODO: ChaveIndicadorFinanceiro[] = ['contas_vencidas_pagar','contas_vencidas_receber'];
