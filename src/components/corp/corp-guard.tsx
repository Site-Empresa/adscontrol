import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { CorpCtx, type CorpCtxValue as Ctx } from "@/components/corp/corp-context";
import { PainelIntegrado } from "@/components/corp/visao-geral";
import { Building2, Lock } from "lucide-react";
import { EmptyState, Button } from "@/components/ui-kit";
import { BrandLoader } from "@/components/brand";
import {
  CORP_INTERFACES,
  useCorpAccess,
  useEmpresaAtiva,
  type CorpInterface,
  type CorpNivel,
  type Empresa,
} from "@/lib/corp-access";

/**
 * Protege uma tela corporativa. Exige acesso à interface e uma empresa ativa.
 * `semEmpresa` libera telas que não dependem de empresa (ex.: cadastro de empresas).
 */
export function CorpGuard({
  interface: iface,
  nivel = "leitor",
  semEmpresa = false,
  children,
}: {
  interface: CorpInterface;
  nivel?: CorpNivel;
  semEmpresa?: boolean;
  children: ReactNode;
}) {
  const access = useCorpAccess();
  const { empresa, loading: empLoading } = useEmpresaAtiva();
  const meta = CORP_INTERFACES.find((i) => i.key === iface)!;
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const naVisaoGeral = pathname === meta.home || pathname === `${meta.home}/`;

  if (access.loading || (!semEmpresa && empLoading)) return <BrandLoader label="Verificando acesso…" />;

  if (!access.pode(iface, nivel)) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title={`Sem acesso a ${meta.label}`}
          description="Seu usuário não possui autorização para esta interface. Solicite à Direção Geral ou ao Administrador Master."
          action={<Link to="/financeiro"><Button variant="secondary">Voltar ao início</Button></Link>}
        />
      </div>
    );
  }

  if (!semEmpresa && !empresa) {
    const aviso = (
      <div className={naVisaoGeral ? "" : "mx-auto max-w-xl py-10"}>
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title="Nenhuma empresa disponível"
          description={
            access.isMaster
              ? "Cadastre a primeira empresa do grupo para começar a usar esta interface."
              : "Nenhuma empresa foi liberada para o seu usuário. Solicite à Direção Geral."
          }
          action={access.isMaster ? <Link to="/financeiro"><Button>Voltar ao início</Button></Link> : undefined}
        />
      </div>
    );
    // Na VISÃO GERAL, os recursos corporativos continuam disponíveis sem empresa;
    // somente os indicadores que dependem de empresa ficam em estado vazio.
    if (naVisaoGeral) {
      return (
        <div className="space-y-4">
          <h1 className="text-xl font-semibold tracking-tight text-navy">VISÃO GERAL</h1>
          <PainelIntegrado iface={iface} />
          {aviso}
        </div>
      );
    }
    return aviso;
  }

  const nivelAtual = access.nivel(iface);
  const value: Ctx = {
    interface: iface,
    empresa: (empresa ?? { id: "", nome: "", nome_fantasia: null, cnpj: null, ativa: true }) as Empresa,
    podeEscrever: access.pode(iface, "operador"),
    podeGerir: access.pode(iface, "gestor"),
    isMaster: access.isMaster,
  };
  void nivelAtual;
  return <CorpCtx.Provider value={value}>{children}</CorpCtx.Provider>;
}

/** Seletor compacto da empresa ativa (exibido no topo das interfaces corporativas). */
export function EmpresaSelector({ className }: { className?: string }) {
  const { empresa, empresas, definir } = useEmpresaAtiva();
  if (empresas.length === 0) return null;
  return (
    <label className={className}>
      <span className="sr-only">Empresa ativa</span>
      <select
        value={empresa?.id ?? ""}
        onChange={(e) => definir(e.target.value)}
        className="h-8 max-w-[220px] truncate rounded-md border border-border bg-card px-2 text-xs font-medium text-navy outline-none focus:border-gold"
      >
        {empresas.map((e) => (
          <option key={e.id} value={e.id}>{e.nome_fantasia || e.nome}</option>
        ))}
      </select>
    </label>
  );
}
