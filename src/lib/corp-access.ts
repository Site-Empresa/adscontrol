/**
 * EVOMENTIS CONTROL — camada corporativa compartilhada.
 *
 * Interfaces corporativas (Direção Geral, Cursos, Transportes, Financeiro)
 * são autorizadas por `corp_interface_acessos` + `corp_pode()` no banco.
 * O HOME CARE continua autorizado exclusivamente pelo RBAC existente
 * (`src/lib/rbac.ts` + RLS) e não depende desta camada.
 *
 * Esta camada é apenas navegação/UI; a autoridade final é a RLS.
 */
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { hasOperationalRole } from "@/lib/rbac";

export type CorpInterface = "direcao" | "homecare" | "cursos" | "transportes" | "financeiro";
export type CorpNivel = "leitor" | "operador" | "gestor";

export const CORP_INTERFACES: Array<{ key: CorpInterface; label: string; short: string; home: string; prefixes: string[] }> = [
  { key: "direcao", label: "DIREÇÃO GERAL", short: "DIREÇÃO", home: "/direcao", prefixes: ["/direcao"] },
  { key: "homecare", label: "HOME CARE", short: "HOME CARE", home: "/dashboard", prefixes: [] },
  { key: "cursos", label: "CURSOS E CAPACITAÇÕES", short: "CURSOS", home: "/cursos", prefixes: ["/cursos"] },
  { key: "financeiro", label: "FINANCEIRO", short: "FINANCEIRO", home: "/financeiro", prefixes: ["/financeiro"] },
];

/** Rotas compartilhadas entre interfaces (não pertencem a nenhuma). */
export const CORP_SHARED_PREFIXES = ["/calendario", "/reunioes", "/notificacoes", "/demandas", "/comunicacao", "/perfil", "/transportes"];

export const NIVEL_LABEL: Record<CorpNivel, string> = { leitor: "Leitura", operador: "Operação", gestor: "Gestão" };
const NIVEL_RANK: Record<CorpNivel, number> = { leitor: 1, operador: 2, gestor: 3 };

export function nivelAtende(atual: CorpNivel | null | undefined, exigido: CorpNivel): boolean {
  if (!atual) return false;
  return NIVEL_RANK[atual] >= NIVEL_RANK[exigido];
}

/** Interface dona da rota atual. Rotas sem prefixo corporativo pertencem ao HOME CARE. */
export function interfaceDaRota(pathname: string): CorpInterface | "shared" {
  if (CORP_SHARED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return "shared";
  for (const i of CORP_INTERFACES) {
    if (i.prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return i.key;
  }
  return "homecare";
}

type AcessoRow = { interface: CorpInterface; nivel: CorpNivel; empresa_id: string | null };

export const CORP_ACCESS_QUERY_KEY = ["corp", "minhas-interfaces"] as const;

/** Interfaces e níveis do usuário atual (Master recebe todas como gestão). */
export function useCorpAccess() {
  const { user, roles, loading, rolesLoading } = useAuth();
  const q = useQuery({
    queryKey: [...CORP_ACCESS_QUERY_KEY, user?.id ?? "anon"],
    enabled: !!user,
    staleTime: 60_000,
    // Concessões e revogações feitas pelo Master chegam à tela em até 1 minuto (o servidor já aplica na hora).
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("corp_minhas_interfaces");
      if (error) throw error;
      return (data ?? []) as AcessoRow[];
    },
  });

  return useMemo(() => {
    const rows = q.data ?? [];
    const nivelPor = new Map<CorpInterface, CorpNivel>();
    for (const r of rows) {
      const prev = nivelPor.get(r.interface);
      if (!prev || NIVEL_RANK[r.nivel] > NIVEL_RANK[prev]) nivelPor.set(r.interface, r.nivel);
    }
    const isMaster = roles.includes("admin");
    // HOME CARE: autorizado pelos papéis operacionais existentes.
    if (hasOperationalRole(roles) && !nivelPor.has("homecare")) nivelPor.set("homecare", "operador");
    const disponiveis = CORP_INTERFACES.filter((i) => nivelPor.has(i.key));
    return {
      loading: loading || rolesLoading || (!!user && q.isLoading),
      error: q.error as Error | null,
      isMaster,
      nivel: (i: CorpInterface) => nivelPor.get(i) ?? null,
      pode: (i: CorpInterface, n: CorpNivel = "leitor") => nivelAtende(nivelPor.get(i), n),
      disponiveis,
      empresasRestritas: rows.filter((r) => r.empresa_id).map((r) => r.empresa_id as string),
    };
  }, [q.data, q.isLoading, q.error, roles, loading, rolesLoading, user]);
}

export type Empresa = { id: string; nome: string; nome_fantasia: string | null; cnpj: string | null; ativa: boolean };

export const CORP_EMPRESAS_QUERY_KEY = ["corp", "empresas"] as const;

export function useEmpresas() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...CORP_EMPRESAS_QUERY_KEY, user?.id ?? "anon"],
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("corp_empresas")
        .select("id,nome,nome_fantasia,cnpj,ativa")
        .order("nome");
      if (error) throw error;
      return (data ?? []) as Empresa[];
    },
  });
}

const EMPRESA_KEY = "evm-empresa-ativa";
const listeners = new Set<() => void>();

/** Empresa ativa da sessão (persistida no navegador, validada contra as empresas autorizadas). */
export function useEmpresaAtiva() {
  const empresas = useEmpresas();
  const [selecionada, setSelecionada] = useState<string | null>(null);

  useEffect(() => {
    const read = () => setSelecionada(window.localStorage.getItem(EMPRESA_KEY));
    read();
    listeners.add(read);
    return () => {
      listeners.delete(read);
    };
  }, []);

  const ativas = (empresas.data ?? []).filter((e) => e.ativa);
  const empresa = ativas.find((e) => e.id === selecionada) ?? ativas[0] ?? null;

  const definir = (id: string) => {
    window.localStorage.setItem(EMPRESA_KEY, id);
    listeners.forEach((l) => l());
  };

  return { empresa, empresas: ativas, loading: empresas.isLoading, error: empresas.error as Error | null, definir };
}

export const fmtBRL = (v: number | null | undefined) =>
  (Number(v ?? 0)).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const fmtDataBR = (d: string | null | undefined) => {
  if (!d) return "—";
  const [y, m, dd] = d.slice(0, 10).split("-");
  return `${dd}/${m}/${y}`;
};

/** Data local de hoje no formato AAAA-MM-DD. */
export function hojeISO(): string {
  const d = new Date();
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

export function diasAte(data: string | null | undefined): number | null {
  if (!data) return null;
  const alvo = new Date(`${data.slice(0, 10)}T00:00:00`);
  const hoje = new Date(`${hojeISO()}T00:00:00`);
  return Math.round((alvo.getTime() - hoje.getTime()) / 86400000);
}

/**
 * Interface ativa do usuário. Telas compartilhadas (calendário, chamado gerencial,
 * comunicação, notificações, perfil) mantêm a interface de origem — inclusive após recarregar.
 */
const IFACE_ATIVA_KEY = "evo-interface-ativa";
let ifaceAtivaAtual: CorpInterface = lerInterfaceSalva() ?? "homecare";
const ifaceListeners = new Set<() => void>();
export function lerInterfaceSalva(): CorpInterface | null {
  if (typeof window === "undefined") return null;
  let v: string | null = null;
  try {
    // A aba atual tem prioridade; uma nova aba/janela herda a última interface usada neste navegador.
    v = window.sessionStorage.getItem(IFACE_ATIVA_KEY) ?? window.localStorage.getItem(IFACE_ATIVA_KEY);
  } catch {
    v = null;
  }
  return CORP_INTERFACES.some((i) => i.key === v) ? (v as CorpInterface) : null;
}
export function definirInterfaceAtiva(i: CorpInterface, persistir = true) {
  if (persistir && typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(IFACE_ATIVA_KEY, i);
      window.localStorage.setItem(IFACE_ATIVA_KEY, i);
    } catch {
      /* armazenamento indisponível: mantém só em memória */
    }
  }
  if (ifaceAtivaAtual === i) return;
  ifaceAtivaAtual = i;
  ifaceListeners.forEach((l) => l());
}
export function useInterfaceAtiva(): CorpInterface {
  return useSyncExternalStore(
    (l) => { ifaceListeners.add(l); return () => ifaceListeners.delete(l); },
    () => ifaceAtivaAtual,
    () => "homecare" as CorpInterface,
  );
}

/**
 * Interface em que uma tela é exibida. Rotas próprias definem a interface; telas
 * compartilhadas (abas da VISÃO GERAL, notificações, perfil) herdam a interface de
 * origem, desde que o usuário ainda tenha acesso a ela — nunca caem em outra
 * interface por ordem alfabética ou por ser a primeira da lista.
 */
export function resolverInterface(
  rota: CorpInterface | "shared",
  salva: CorpInterface | null,
  disponiveis: CorpInterface[],
): CorpInterface {
  if (rota !== "shared") return rota;
  if (salva && CORP_INTERFACES.some((i) => i.key === salva) && (disponiveis.length === 0 || disponiveis.includes(salva))) return salva;
  return disponiveis.includes("homecare") ? "homecare" : disponiveis[0] ?? "homecare";
}

/** Abas internas da VISÃO GERAL de cada interface (mesmas telas, contexto da interface ativa). */
export type AbaVisaoGeral = "painel" | "comunicacao" | "calendario" | "chamados" | "reunioes";
export function abasVisaoGeral(iface: CorpInterface): Array<{ key: AbaVisaoGeral; label: string; to: string }> {
  const home = CORP_INTERFACES.find((i) => i.key === iface)?.home ?? "/dashboard";
  return [
    { key: "painel", label: "PAINEL", to: home },
    { key: "comunicacao", label: "COMUNICAÇÃO", to: "/comunicacao" },
    { key: "calendario", label: "CALENDÁRIO", to: "/calendario" },
    { key: "chamados", label: "CHAMADOS", to: "/demandas" },
    { key: "reunioes", label: "REUNIÕES", to: "/reunioes" },
  ];
}
/** Aba ativa para a rota atual (`null` fora da VISÃO GERAL). Detalhes (ex.: /demandas/123) não exibem as abas. */
export function abaDaRota(pathname: string, iface: CorpInterface): AbaVisaoGeral | null {
  const p = pathname.replace(/\/+$/, "") || "/";
  return abasVisaoGeral(iface).find((a) => a.to === p)?.key ?? null;
}
