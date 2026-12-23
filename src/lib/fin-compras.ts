/**
 * Etapas de COMPRAS usadas pelas abas, pelos indicadores clicáveis e pelo
 * vínculo com o Chamado Gerencial. O banco (`fin_compra_guard`) é autoritativo.
 */
export type AbaCompra = 'solicitacoes' | 'cotacoes' | 'aprovacoes' | 'pedidos' | 'recebimentos' | 'historico' | 'alcadas';
export const ABAS_COMPRA: AbaCompra[] = ['solicitacoes', 'cotacoes', 'aprovacoes', 'pedidos', 'recebimentos', 'historico', 'alcadas'];
export const STATUS_ABA_COMPRA: Record<Exclude<AbaCompra, 'historico' | 'alcadas'>, string[]> = {
  solicitacoes: ['solicitada'],
  cotacoes: ['em_cotacao'],
  aprovacoes: ['aguardando_aprovacao'],
  pedidos: ['aprovada', 'pedido_emitido'],
  recebimentos: ['recebida'],
};
/** Compra ainda ocupa o chamado (reprovadas/canceladas ficam só no histórico). */
export const compraAtiva = (status: string) => !['cancelada', 'reprovada'].includes(status);

export const ROTULO_ETAPA_COMPRA: Record<string, string> = {
  solicitada: 'Solicitada', em_cotacao: 'Em cotação', aguardando_aprovacao: 'Aguardando aprovação', aprovada: 'Aprovada',
  reprovada: 'Reprovada', pedido_emitido: 'Pedido emitido', recebida: 'Recebida', cancelada: 'Cancelada',
};
