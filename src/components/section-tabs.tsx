import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { canAccessRoute } from "@/lib/rbac";
import { cn } from "@/lib/utils";

export type SectionTabDef = {
  /** Rota já existente — nada é recriado, apenas navegação. */
  to: string;
  label: string;
  icon?: ReactNode;
  /** Só considera ativo em correspondência exata do caminho. */
  exact?: boolean;
};

/**
 * Navegação interna de área (abas horizontais grandes).
 *
 * Substitui as barras de chips/botões pequenos: cada área operacional
 * (Equipamentos, Estoque) passa a ter navegação secundária permanente,
 * com alvo clicável amplo, estado ativo evidente e rolagem horizontal em
 * telas menores. A visibilidade respeita o RBAC (`canAccessRoute`) — a
 * autoridade final continua na RLS/RPCs do banco.
 */
export function SectionTabs({
  items,
  label,
  className,
}: {
  items: SectionTabDef[];
  label?: string;
  className?: string;
}) {
  const { roles, rolesLoading } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (rolesLoading) return null;
  const visible = items.filter((i) => canAccessRoute(i.to, roles));
  if (visible.length === 0) return null;

  // Ativo = correspondência mais específica (evita duas abas acesas).
  let activeTo: string | null = null;
  for (const i of visible) {
    const match = i.exact ? pathname === i.to : pathname === i.to || pathname.startsWith(i.to + "/");
    if (match && (!activeTo || i.to.length > activeTo.length)) activeTo = i.to;
  }

  return (
    <nav
      aria-label={label ?? "Navegação da área"}
      className={cn("-mx-1 overflow-x-auto pb-1", className)}
    >
      <ul className="flex min-w-max items-stretch gap-2 px-1">
        {visible.map((i) => {
          const active = i.to === activeTo;
          return (
            <li key={i.to + i.label}>
              <Link
                to={i.to as never}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full min-w-[8.5rem] items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors",
                  active
                    ? "border-navy bg-navy text-navy-foreground shadow-sm"
                    : "border-border bg-card text-navy hover:border-navy/40 hover:bg-secondary/60",
                )}
              >
                {i.icon && (
                  <span
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-lg",
                      active ? "bg-card/15" : "bg-navy/8 text-navy",
                    )}
                  >
                    {i.icon}
                  </span>
                )}
                <span className="whitespace-nowrap">{i.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Abas locais (sem troca de rota), mesmo peso visual das abas de área.
 */
export function LocalTabs<T extends string>({
  value,
  onChange,
  items,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  items: Array<{ value: T; label: string; icon?: ReactNode; hint?: string }>;
  label?: string;
  className?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn("-mx-1 overflow-x-auto pb-1", className)}>
      <div className="flex min-w-max gap-2 px-1">
        {items.map((i) => {
          const active = i.value === value;
          return (
            <button
              key={i.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(i.value)}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors",
                active
                  ? "border-navy bg-navy text-navy-foreground shadow-sm"
                  : "border-border bg-card text-navy hover:border-navy/40 hover:bg-secondary/60",
              )}
            >
              {i.icon && (
                <span
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-lg",
                    active ? "bg-card/15" : "bg-navy/8 text-navy",
                  )}
                >
                  {i.icon}
                </span>
              )}
              <span className="whitespace-nowrap">{i.label}</span>
              {i.hint && (
                <span className={cn("text-xs font-normal", active ? "text-navy-foreground/70" : "text-muted-foreground")}>
                  {i.hint}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
