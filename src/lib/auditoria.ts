/**
 * Motor de auditoria automática do ERP.
 *
 * Toda ação relevante deve chamar `registrarAuditoria` (ou `comAuditoria`).
 * O usuário autenticado é resolvido no banco (`auth.uid()`) pela função
 * `audit_registrar`, portanto NUNCA é informado pelo cliente — não há como
 * forjar autoria. O registro é imutável: o banco bloqueia UPDATE/DELETE.
 *
 * A auditoria nunca pode derrubar o fluxo operacional: falhas de log são
 * silenciadas (apenas console) para não bloquear a operação homologada.
 */
import { supabase } from "@/integrations/supabase/client";

export type AuditoriaModulo =
  | "pacientes"
  | "pads"
  | "farmacia"
  | "inventario"
  | "reposicao"
  | "chamados"
  | "equipamentos"
  | "manutencoes"
  | "documentos"
  | "relatorios"
  | "recalls"
  | "usuarios"
  | "qualidade"
  | "rastreabilidade"
  | "patrimonio"
  | "requisicoes"
  | "configuracoes";

export type AuditoriaAcao =
  | "criar"
  | "editar"
  | "excluir"
  | "cancelar"
  | "aprovar"
  | "reprovar"
  | "entregar"
  | "receber"
  | "dispensar"
  | "imprimir"
  | "exportar"
  | "anexar"
  | "status"
  | "login"
  | "consultar";

export const MODULO_LABEL: Record<string, string> = {
  pacientes: "Pacientes",
  pads: "PAD",
  farmacia: "Farmácia",
  inventario: "Inventário",
  reposicao: "Reposição Domiciliar",
  chamados: "Chamados Internos",
  equipamentos: "Equipamentos",
  manutencoes: "Manutenções",
  documentos: "Documentos",
  relatorios: "Relatórios",
  recalls: "Recalls",
  usuarios: "Usuários",
  qualidade: "Qualidade",
  rastreabilidade: "Rastreabilidade",
  configuracoes: "Configurações",
};

export const ACAO_LABEL: Record<string, string> = {
  criar: "Criação",
  editar: "Edição",
  excluir: "Exclusão",
  cancelar: "Cancelamento",
  aprovar: "Aprovação",
  reprovar: "Reprovação",
  entregar: "Entrega",
  receber: "Recebimento",
  dispensar: "Dispensação",
  imprimir: "Impressão",
  exportar: "Exportação",
  anexar: "Anexo",
  status: "Mudança de status",
  login: "Acesso",
  consultar: "Consulta",
  // ações legadas de activity_log
  insert: "Criação",
  create: "Criação",
  update: "Edição",
  delete: "Exclusão",
  status_change: "Mudança de status",
  upload: "Anexo",
};

export interface AuditoriaEvento {
  modulo: AuditoriaModulo;
  acao: AuditoriaAcao;
  /** Tipo do registro afetado (ex.: "paciente", "inv_lotes"). */
  entidade?: string;
  entidadeId?: string | null;
  pacienteId?: string | null;
  codigoInterno?: string | null;
  resultado?: "sucesso" | "falha";
  detalhes?: Record<string, unknown>;
}

function contextoNavegador(): Record<string, unknown> {
  if (typeof window === "undefined") return {};
  return {
    rota: window.location.pathname + window.location.search,
    origem: "web",
  };
}

/** Grava um evento de auditoria vinculado ao usuário autenticado. */
export async function registrarAuditoria(ev: AuditoriaEvento): Promise<void> {
  try {
    const { error } = await supabase.rpc("audit_registrar", {
      _modulo: ev.modulo,
      _acao: ev.acao,
      _entity_type: ev.entidade ?? undefined,
      _entity_id: ev.entidadeId ?? undefined,
      _paciente_id: ev.pacienteId ?? undefined,
      _codigo_interno: ev.codigoInterno ?? undefined,

      _resultado: ev.resultado ?? "sucesso",
      _detalhes: { ...contextoNavegador(), ...(ev.detalhes ?? {}) } as never,
    });
    if (error) console.warn("[auditoria] falha ao registrar", error.message);
  } catch (e) {
    console.warn("[auditoria] falha ao registrar", e);
  }
}

/**
 * Executa uma operação registrando sucesso ou falha automaticamente.
 * O erro original é sempre repropagado — a auditoria não altera o fluxo.
 */
export async function comAuditoria<T>(
  ev: AuditoriaEvento,
  fn: () => Promise<T>,
  resolveEvento?: (resultado: T) => Partial<AuditoriaEvento>,
): Promise<T> {
  try {
    const out = await fn();
    await registrarAuditoria({ ...ev, ...(resolveEvento?.(out) ?? {}), resultado: "sucesso" });
    return out;
  } catch (e) {
    await registrarAuditoria({
      ...ev,
      resultado: "falha",
      detalhes: { ...(ev.detalhes ?? {}), erro: e instanceof Error ? e.message : String(e) },
    });
    throw e;
  }
}
