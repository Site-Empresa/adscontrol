import { createContext, useContext } from "react";
import type { CorpInterface, Empresa } from "@/lib/corp-access";

export type CorpCtxValue = {
  interface: CorpInterface;
  empresa: Empresa;
  /** Pode cadastrar/editar (operação ou gestão). */
  podeEscrever: boolean;
  /** Pode aprovar, estornar e configurar. */
  podeGerir: boolean;
  isMaster: boolean;
};

export const CorpCtx = createContext<CorpCtxValue | null>(null);

/** Empresa e permissões da interface corporativa atual. */
export function useCorp(): CorpCtxValue {
  const ctx = useContext(CorpCtx);
  if (!ctx) throw new Error("useCorp deve ser usado dentro de <CorpGuard>");
  return ctx;
}
