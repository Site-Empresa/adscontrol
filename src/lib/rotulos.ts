/**
 * Rótulos em português para códigos técnicos exibidos em listas e botões
 * das interfaces corporativas. Apenas apresentação: o valor gravado
 * continua sendo o código original.
 */
const ROTULOS: Record<string, string> = {
  // Situações gerais
  pendente: "Pendente",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  concluido: "Concluído",
  cancelada: "Cancelada",
  cancelado: "Cancelado",
  aberta: "Aberta",
  aberto: "Em aberto",
  planejada: "Planejada",
  vencido: "Vencido",
  vencida: "Vencida",
  pago: "Pago",
  parcial: "Parcial",
  erro: "Erro",
  aplicado: "Aplicado",
  descartado: "Descartado",
  processando: "Processando",
  rascunho: "Rascunho",
  enviada: "Enviada",
  aceita: "Aceita",
  recusada: "Recusada",
  aguardando_aprovacao: "Aguardando aprovação",
  aprovada: "Aprovada",
  reprovada: "Reprovada",
  em_cotacao: "Em cotação",
  cotacao: "Cotação",
  comprada: "Comprada",
  recebida: "Recebida",
  ativa: "Ativa",
  ativo: "Ativo",
  inativo: "Inativo",
  inativa: "Inativa",
  // Períodos
  dia: "Dia",
  semana: "Semana",
  mes: "Mês",
  trimestre: "Trimestre",
  ano: "Ano",
  // Níveis de acesso
  leitor: "Leitura",
  operador: "Operação",
  gestor: "Gestão",
  // Interfaces
  direcao: "DIREÇÃO GERAL",
  homecare: "HOME CARE",
  cursos: "CURSOS E CAPACITAÇÕES",
  transportes: "TRANSPORTES E VEÍCULOS",
  financeiro: "FINANCEIRO",
  // Financeiro
  receita: "Receita",
  despesa: "Despesa",
  pagar: "A pagar",
  receber: "A receber",
  caixa: "Caixa",
  competencia: "Competência",
};

/** Rótulo legível; códigos desconhecidos viram texto com inicial maiúscula. */
export function rotuloSituacao(codigo: string | null | undefined): string {
  const v = String(codigo ?? "");
  if (!v) return "—";
  if (ROTULOS[v]) return ROTULOS[v];
  const t = v.replaceAll("_", " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
