import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui-kit";

/**
 * Kit visual corporativo (ERP) — apenas apresentação.
 * Nenhuma regra de negócio, consulta ou permissão vive aqui.
 */

export type ErpTone = "navy" | "info" | "success" | "warn" | "danger" | "purple" | "gold";

const TONE: Record<ErpTone, { icon: string; value: string; ring: string }> = {
  navy: { icon: "bg-navy/10 text-navy", value: "text-navy", ring: "hover:border-navy/30" },
  info: { icon: "bg-info/15 text-info-strong", value: "text-info-strong", ring: "hover:border-info/40" },
  success: { icon: "bg-success/15 text-success-strong", value: "text-success-strong", ring: "hover:border-success/40" },
  warn: { icon: "bg-warning/20 text-warning-strong", value: "text-warning-strong", ring: "hover:border-warning/50" },
  danger: { icon: "bg-destructive/12 text-destructive", value: "text-destructive", ring: "hover:border-destructive/40" },
  purple: { icon: "bg-purple-strong/12 text-purple-strong", value: "text-purple-strong", ring: "hover:border-purple-strong/40" },
  gold: { icon: "bg-gold/18 text-gold", value: "text-gold", ring: "hover:border-gold/50" },
};

const CARD_BASE =
  "rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-all duration-200";

/** Cartão de indicador com ícone grande, valor destacado e descrição curta. */
export function MetricCard({
  icon, label, value, hint, tone = "navy", to, search, loading,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: ErpTone;
  to?: string;
  search?: Record<string, unknown>;
  loading?: boolean;
}) {
  const t = TONE[tone];
  const body = (
    <div className={`${CARD_BASE} h-full p-4 ${to ? `cursor-pointer hover:shadow-md hover:-translate-y-[1px] ${t.ring}` : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${t.icon} [&_svg]:h-5 [&_svg]:w-5`}>{icon}</span>
        {loading ? (
          <Skeleton className="h-7 w-16" />
        ) : (
          <div className={`whitespace-nowrap text-[1.2rem] font-semibold leading-tight tracking-tight tabular-nums ${t.value}`}>{value}</div>
        )}
      </div>
      <div className="mt-2.5 text-[12px] font-medium leading-snug text-foreground">{label}</div>
      {hint ? <div className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">{hint}</div> : null}
    </div>

  );
  if (!to) return body;
  return (
    <Link to={to as never} search={search as never} className="block h-full">
      {body}
    </Link>
  );
}

/** Painel branco com título, ação opcional e conteúdo em lista. */
const PANEL_TONE = {
  info: "bg-info/[0.06] [&_.panel-ico]:bg-info/12 [&_.panel-ico]:text-info-strong",
  gold: "bg-gold/[0.08] [&_.panel-ico]:bg-gold/18 [&_.panel-ico]:text-gold-foreground",
  success: "bg-success/[0.06] [&_.panel-ico]:bg-success/12 [&_.panel-ico]:text-success-strong",
  purple: "bg-purple-strong/[0.05] [&_.panel-ico]:bg-purple-strong/10 [&_.panel-ico]:text-purple-strong",
  warn: "bg-warning/[0.08] [&_.panel-ico]:bg-warning/18 [&_.panel-ico]:text-warning-strong",
  navy: "bg-navy/[0.04] [&_.panel-ico]:bg-navy/10 [&_.panel-ico]:text-navy",
} as const;
export type PanelTone = keyof typeof PANEL_TONE;

export function Panel({
  title, description, icon, action, children, className, loading, empty, tone, compactEmpty,
}: {
  /** Tonalidade suave do cabeçalho (evita excesso de branco). */
  tone?: PanelTone;
  /** Estado vazio em uma linha, para colunas laterais. */
  compactEmpty?: boolean;
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  loading?: boolean;
  empty?: { title: string; description?: string } | null;
}) {
  return (
    <section className={`${CARD_BASE} flex h-full flex-col ${className ?? ""}`}>
      <header className={`flex items-start justify-between gap-3 rounded-t-xl border-b border-border/60 px-5 py-3.5 ${tone ? PANEL_TONE[tone] : ""}`}>
        <div className="flex min-w-0 items-center gap-2.5">
          {icon ? <span className={`panel-ico text-navy [&_svg]:h-4 [&_svg]:w-4 ${tone ? "grid h-7 w-7 place-items-center rounded-lg" : ""}`}>{icon}</span> : null}
          <div className="min-w-0">
            <h2 className="text-sm font-semibold leading-tight tracking-tight text-navy">{title}</h2>
            {description ? <p className="line-clamp-1 text-[11px] text-muted-foreground">{description}</p> : null}
          </div>
        </div>
        {action ? <div className="shrink-0 text-xs">{action}</div> : null}
      </header>
      <div className="flex-1 px-2.5 py-2.5">
        {loading ? (
          <div className="space-y-2 p-2">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-full" />)}
          </div>
        ) : empty ? (
          <div className={`grid place-items-center px-4 text-center ${compactEmpty ? "py-3" : "py-8"}`}>
            <p className="text-sm font-medium text-navy">{empty.title}</p>
            {empty.description ? <p className="mt-1 text-xs text-muted-foreground">{empty.description}</p> : null}
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

export function PanelLink({ to, search, children }: { to: string; search?: Record<string, unknown>; children: ReactNode }) {
  return (
    <Link to={to as never} search={search as never} className="font-medium text-navy hover:text-gold">
      {children}
    </Link>
  );
}

/** Linha de alerta / prioridade (barra colorida + textos + ação). */
export function AlertRow({
  tone = "info", icon, title, subtitle, meta, to, search, actionLabel,
}: {
  tone?: ErpTone;
  icon: ReactNode;
  title: string;
  subtitle?: string;
  meta?: string;
  to?: string;
  search?: Record<string, unknown>;
  actionLabel?: string;
}) {
  const t = TONE[tone];
  const inner = (
    <div className="flex items-center gap-3 rounded-lg px-2.5 py-2.5 transition-colors hover:bg-secondary/60">
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${t.icon} [&_svg]:h-4 [&_svg]:w-4`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <div className={`truncate text-[13px] font-semibold ${t.value}`}>{title}</div>
        {subtitle ? <div className="truncate text-[11px] text-muted-foreground">{subtitle}</div> : null}
      </div>
      {meta ? <span className="shrink-0 text-[11px] font-medium text-muted-foreground">{meta}</span> : null}
      {to ? (
        <span className="hidden shrink-0 items-center gap-1 text-[11px] font-medium text-navy sm:flex">
          {actionLabel ?? "Abrir"} <ArrowRight className="h-3 w-3" />
        </span>
      ) : null}
    </div>
  );
  if (!to) return inner;
  return (
    <Link to={to as never} search={search as never} className="block">
      {inner}
    </Link>
  );
}

/** Linha compacta de lista (chave → valor → situação). */
export function ListRow({
  title, subtitle, right, badge, to, search,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  badge?: ReactNode;
  to?: string;
  search?: Record<string, unknown>;
}) {
  const inner = (
    <div className="flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-secondary/60">
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-medium text-foreground">{title}</div>
        {subtitle ? <div className="truncate text-[11px] text-muted-foreground">{subtitle}</div> : null}
      </div>
      {right ? <div className="shrink-0 text-[11px] text-muted-foreground">{right}</div> : null}
      {badge ? <div className="shrink-0">{badge}</div> : null}
    </div>
  );
  if (!to) return inner;
  return <Link to={to as never} search={search as never} className="block">{inner}</Link>;
}

/** Cartão de acesso operacional (ícone grande + descrição + seta). */
export function ShortcutCard({
  to, search, icon, title, desc, tone = "navy",
}: {
  to: string;
  search?: Record<string, unknown>;
  icon: ReactNode;
  title: string;
  desc: string;
  tone?: ErpTone;
}) {
  const t = TONE[tone];
  return (
    <Link to={to as never} search={search as never} className="block h-full">
      <div className={`${CARD_BASE} group flex h-full items-start gap-3 p-4 hover:shadow-md hover:-translate-y-[1px] ${t.ring}`}>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${t.icon} [&_svg]:h-5 [&_svg]:w-5`}>{icon}</span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-navy">{title}</div>
          <div className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">{desc}</div>
        </div>
        <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-navy" />
      </div>
    </Link>
  );
}

/** Etapa de fluxo (numerada) — usada no fluxo farmacêutico. */
export function FlowStep({
  index, icon, label, count, to, search, tone = "info",
}: {
  index: number;
  icon: ReactNode;
  label: string;
  count: number;
  to: string;
  search?: Record<string, unknown>;
  tone?: ErpTone;
}) {
  const t = TONE[count > 0 ? tone : "success"];
  return (
    <Link to={to as never} search={search as never} className="block">
      <div className="flex items-center gap-3 rounded-lg border border-transparent px-2.5 py-2.5 transition-colors hover:border-border hover:bg-secondary/50">
        <span className="w-4 shrink-0 text-[11px] font-semibold text-muted-foreground">{index}</span>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${t.icon} [&_svg]:h-4 [&_svg]:w-4`}>{icon}</span>
        <span className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-foreground">{label}</span>
        <span className={`shrink-0 rounded-md px-2 py-0.5 text-sm font-semibold ${t.icon}`}>{count}</span>
      </div>
    </Link>
  );
}
