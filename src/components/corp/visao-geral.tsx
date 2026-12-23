import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Receipt,
  TrendingUp,
  Sparkles,
  LineChart,
  ShoppingCart,
} from "lucide-react";
import { saudacao } from "@/lib/corp-diretorio";
import type { CorpInterface } from "@/lib/corp-access";

export type AcaoRapida = {
  to: string;
  label: string;
  icon: ReactNode;
  search?: Record<string, unknown>;
};

export function AcoesRapidas({ acoes }: { acoes: AcaoRapida[] }) {
  if (!acoes.length) return null;
  return (
    <nav aria-label="Ações rápidas" className="flex flex-wrap gap-2">
      {acoes.map((a) => (
        <Link
          key={a.to + a.label}
          to={a.to as never}
          search={a.search as never}
          className="group inline-flex items-center gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 text-[12.5px] font-medium text-navy transition-all duration-200 hover:-translate-y-[1px] hover:border-gold/60 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-gold"
        >
          {a.icon}
          {a.label}
        </Link>
      ))}
    </nav>
  );
}

const ACOES_FINANCEIRO: AcaoRapida[] = [
  { to: "/financeiro/lancamentos", label: "Contas a Pagar e Receber", icon: <Receipt /> },
  { to: "/financeiro/fluxo-caixa", label: "Fluxo de Caixa", icon: <TrendingUp /> },
  { to: "/financeiro/leitura-ia", label: "Leitura Inteligente", icon: <Sparkles /> },
  { to: "/financeiro/dre", label: "DRE e Resultados", icon: <LineChart /> },
  { to: "/financeiro/compras", label: "Compras", icon: <ShoppingCart /> },
];

export function PainelIntegrado({
  indicadores,
}: {
  iface: CorpInterface;
  indicadores?: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-navy">
            {saudacao()}, Administrador Financeiro
          </p>
          <p className="text-xs text-muted-foreground">
            Ambiente local ativo — todas as operações são salvas no navegador (localStorage).
          </p>
        </div>
        <AcoesRapidas acoes={ACOES_FINANCEIRO} />
      </div>
      {indicadores}
    </div>
  );
}
