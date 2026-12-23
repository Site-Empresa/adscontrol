import { type ReactNode, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes, type ButtonHTMLAttributes, forwardRef, useId } from "react";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { Loader2, X, HelpCircle } from "lucide-react";
import { Tooltip as TooltipRoot, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

/* ============================================================
 * Vital Family — UI Kit (Design System)
 * ============================================================ */

/* ------ Page header ------ */
export function PageHeader({
  title, subtitle, actions, back, breadcrumb,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  back?: { to: string; label?: string };
  breadcrumb?: Array<{ to?: string; label: string }>;
}) {
  return (
    <div className="space-y-3">
      {breadcrumb && breadcrumb.length > 0 && (
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {breadcrumb.map((b, i) => (
            <span key={i} className="inline-flex items-center gap-1.5">
              {i > 0 && <span className="text-muted-foreground/50">/</span>}
              {b.to ? (
                <Link to={b.to} className="transition-colors hover:text-foreground">{b.label}</Link>
              ) : (
                <span className="text-foreground">{b.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}
      {back && !breadcrumb && (
        <Link to={back.to} className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground">
          ← {back.label ?? "Voltar"}
        </Link>
      )}
      <div className="grid grid-cols-1 items-start gap-3 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight text-navy sm:text-[1.75rem]">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/* ------ Card / Section ------ */
export function Card({ children, className, elevated }: { children: ReactNode; className?: string; elevated?: boolean }) {
  return (
    <div className={cn(elevated ? "surface-elevated" : "surface-card", "p-5 sm:p-6", className)}>
      {children}
    </div>
  );
}

export function Section({ title, description, children, actions, className }: { title?: string; description?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={cn("surface-card p-5 sm:p-6", className)}>
      {(title || actions) && (
        <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-semibold tracking-tight text-navy">{title}</h2>}
            {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/* ------ Grid / Field ------ */
export function Grid({ children, cols = 2 }: { children: ReactNode; cols?: 1 | 2 | 3 | 4 }) {
  const map = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" };
  return <div className={`grid gap-5 ${map[cols]}`}>{children}</div>;
}

export function Field({ label, error, hint, tooltip, required, children, className }: { label: ReactNode; error?: string; hint?: ReactNode; tooltip?: ReactNode; required?: boolean; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 flex items-center gap-1 text-[13px] font-medium text-foreground">
        {label}
        {tooltip && (
          <TooltipProvider delayDuration={0}>
            <TooltipRoot>
              <TooltipTrigger asChild>
                <button type="button" className="ml-0.5 inline-flex text-muted-foreground hover:text-navy" aria-label="Ajuda">
                  <HelpCircle className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs whitespace-pre-wrap text-left">
                {tooltip}
              </TooltipContent>
            </TooltipRoot>
          </TooltipProvider>
        )}
        {required && <span className="text-destructive">*</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1.5 block text-xs text-muted-foreground">{hint}</span>}
      {error && <span className="mt-1.5 block text-xs font-medium text-destructive">{error}</span>}
    </label>
  );
}

const inputBase =
  "w-full rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 " +
  "shadow-xs transition-all outline-none " +
  "hover:border-navy/25 " +
  "focus:border-ring focus:ring-4 focus:ring-ring/15 " +
  "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70 " +
  "aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-destructive/15";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  (props, ref) => <input ref={ref} {...props} className={cn(inputBase, props.className)} />
);
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  (props, ref) => <textarea ref={ref} {...props} className={cn(inputBase, "min-h-[96px] resize-y", props.className)} />
);
Textarea.displayName = "Textarea";

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  (props, ref) => <select ref={ref} {...props} className={cn(inputBase, "appearance-none bg-[url('data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22%2364748B%22%3E%3Cpath%20d%3D%22M5.5%208l4.5%204.5L14.5%208z%22%2F%3E%3C%2Fsvg%3E')] bg-[right_0.75rem_center] bg-no-repeat pr-9", props.className)} />
);
Select.displayName = "Select";

/* ------ Buttons ------ */
type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "gold" | "success";
type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  loading,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize; loading?: boolean }) {
  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-navy text-navy-foreground shadow-sm hover:bg-navy/92 active:scale-[0.985] " +
      "focus-visible:ring-4 focus-visible:ring-navy/25",
    secondary:
      "bg-secondary text-secondary-foreground border border-border hover:bg-secondary/70 " +
      "focus-visible:ring-4 focus-visible:ring-navy/15",
    outline:
      "border border-border bg-card text-foreground hover:bg-secondary hover:border-navy/25 " +
      "focus-visible:ring-4 focus-visible:ring-navy/15",
    ghost:
      "text-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-navy/20",
    danger:
      "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/92 active:scale-[0.985] " +
      "focus-visible:ring-4 focus-visible:ring-destructive/25",
    gold:
      "bg-gold text-gold-foreground shadow-[var(--shadow-gold)] hover:brightness-105 active:scale-[0.985] " +
      "focus-visible:ring-4 focus-visible:ring-gold/30",
    success:
      "bg-success text-success-foreground shadow-sm hover:bg-success/92 " +
      "focus-visible:ring-4 focus-visible:ring-success/25",
  };
  const sizes: Record<ButtonSize, string> = {
    sm: "h-8 px-3 text-xs gap-1.5",
    md: "h-10 px-4 text-sm gap-2",
    lg: "h-11 px-5 text-[15px] gap-2",
    icon: "h-10 w-10",
    "icon-sm": "h-8 w-8",
  };
  return (
    <button
      {...rest}
      disabled={loading || rest.disabled}
      className={cn(
        "inline-flex items-center justify-center rounded-lg font-medium outline-none transition-all",
        "disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/* ------ Icon Button ------ */
export function IconButton({ label, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; variant?: ButtonVariant; size?: ButtonSize }) {
  return <Button aria-label={label} title={label} size="icon-sm" variant="ghost" {...rest} />;
}

/* ------ Badge ------ */
type BadgeTone = "neutral" | "success" | "warn" | "danger" | "info" | "gold" | "navy" | "interdicted";
export function Badge({ children, tone = "neutral", className, dot }: { children: ReactNode; tone?: BadgeTone; className?: string; dot?: boolean }) {
  const tones: Record<BadgeTone, string> = {
    neutral: "bg-secondary text-muted-foreground border-border",
    success: "bg-success/10 text-success border-success/25",
    warn: "bg-warning/12 text-[oklch(0.45_0.13_60)] border-warning/30",
    danger: "bg-destructive/10 text-destructive border-destructive/25",
    info: "bg-info/10 text-info border-info/25",
    navy: "bg-navy/8 text-navy border-navy/15",
    gold: "bg-gold/12 text-[oklch(0.42_0.08_70)] border-gold/35",
    interdicted: "bg-interdicted/10 text-interdicted border-interdicted/25",
  };
  const dotColor: Record<BadgeTone, string> = {
    neutral: "bg-muted-foreground",
    success: "bg-success",
    warn: "bg-warning",
    danger: "bg-destructive",
    info: "bg-info",
    navy: "bg-navy",
    gold: "bg-gold",
    interdicted: "bg-interdicted",
  };
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium", tones[tone], className)}>
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dotColor[tone])} />}
      {children}
    </span>
  );
}

/* ------ Modal ------ */
export function Modal({ open, onClose, title, description, children, size = "md", footer, closeOnBackdrop = true }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; size?: "sm" | "md" | "lg" | "xl"; footer?: ReactNode; closeOnBackdrop?: boolean }) {
  // Nome acessível da janela = título (leitores de tela e testes encontram a janela pelo nome).
  const tituloId = useId();
  if (!open) return null;
  const w = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" }[size];
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 backdrop-blur-[3px] p-4 animate-in fade-in duration-200"
      onMouseDown={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={tituloId}
    >
      <div
        className={cn("w-full surface-elevated overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-2 duration-200", w)}
        style={{ boxShadow: "var(--shadow-xl)" }}
      >
        <div className="flex items-start justify-between gap-4 border-b px-6 py-4">
          <div className="min-w-0">
            <h3 id={tituloId} className="text-base font-semibold tracking-tight text-navy">{title}</h3>
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          <button onClick={onClose} className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground" aria-label="Fechar">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t bg-secondary/40 px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

/* ------ Drawer (side sheet) ------ */
export function Drawer({ open, onClose, title, children, side = "right", size = "md" }: { open: boolean; onClose: () => void; title: string; children: ReactNode; side?: "right" | "left"; size?: "sm" | "md" | "lg" }) {
  if (!open) return null;
  const w = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-xl" }[size];
  const slide = side === "right" ? "slide-in-from-right" : "slide-in-from-left";
  const pos = side === "right" ? "right-0" : "left-0";
  return (
    <div
      className="fixed inset-0 z-50 bg-navy/40 backdrop-blur-[3px] animate-in fade-in duration-200"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className={cn("absolute inset-y-0 flex h-full w-full flex-col bg-card animate-in duration-200", pos, w, slide)}
        style={{ boxShadow: "var(--shadow-xl)" }}
      >
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h3 className="text-base font-semibold tracking-tight text-navy">{title}</h3>
          <button onClick={onClose} className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="Fechar">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </aside>
    </div>
  );
}

/* ------ EmptyState ------ */
export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-secondary/40 px-6 py-12 text-center">
      {icon && (
        <div className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-card text-muted-foreground shadow-xs">
          {icon}
        </div>
      )}
      <div className="text-sm font-semibold text-navy">{title}</div>
      {description && <div className="mt-1.5 max-w-sm text-xs text-muted-foreground">{description}</div>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

/* ------ Skeleton ------ */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton-shimmer rounded-md", className)} />;
}

/* ------ Pager ------ */
export function Pager({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-2 border-t px-4 py-3 text-sm">
      <div className="text-xs text-muted-foreground">Página {page} de {totalPages}</div>
      <div className="flex gap-1.5">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Anterior</Button>
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Próxima</Button>
      </div>
    </div>
  );
}

function useLocalPagination<T>(rows: T[], pageSize: number) {
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return { total, totalPages };
}

/* ------ Confirm dialog ------ */
export function ConfirmDialog({
  open, onClose, onConfirm, title, description, confirmLabel = "Excluir", loading, tone = "danger",
}: {
  open: boolean; onClose: () => void; onConfirm: () => void;
  title: string; description?: string; confirmLabel?: string; loading?: boolean;
  tone?: "danger" | "primary";
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
            {loading ? "Aguarde..." : confirmLabel}
          </Button>
        </>
      }
    >
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </Modal>
  );
}

/* ------ Tooltip (simples, CSS-only) ------ */
export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-navy px-2 py-1 text-[11px] font-medium text-navy-foreground opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
        {label}
      </span>
    </span>
  );
}

/* ------ KPI Card premium ------ */
export function KpiCard({
  label, value, icon, tone = "navy", hint, trend, sparkline,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  tone?: "navy" | "gold" | "success" | "warn" | "danger" | "info";
  hint?: string;
  trend?: { value: number; label?: string };
  sparkline?: number[];
}) {
  const toneMap: Record<string, string> = {
    navy: "bg-navy/8 text-navy",
    gold: "bg-gold/12 text-[oklch(0.42_0.08_70)]",
    success: "bg-success/10 text-success",
    warn: "bg-warning/12 text-[oklch(0.45_0.13_60)]",
    danger: "bg-destructive/10 text-destructive",
    info: "bg-info/10 text-info",
  };
  const strokeMap: Record<string, string> = {
    navy: "oklch(0.235 0.06 258)",
    gold: "oklch(0.74 0.096 85)",
    success: "oklch(0.72 0.19 145)",
    warn: "oklch(0.78 0.16 75)",
    danger: "oklch(0.575 0.22 27)",
    info: "oklch(0.55 0.20 260)",
  };
  const trendUp = trend && trend.value > 0;
  const trendDown = trend && trend.value < 0;
  return (
    <div className="group surface-card relative overflow-hidden p-5 transition-all hover:-translate-y-[1px] hover:shadow-md">
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-[2px] scale-x-0 bg-gradient-to-r from-transparent via-gold to-transparent opacity-0 transition-all duration-300 group-hover:scale-x-100 group-hover:opacity-100"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="mt-2 text-[26px] font-semibold tracking-tight text-navy leading-none tabular-nums">{value}</div>
          {hint && <div className="mt-2 text-[11px] text-muted-foreground">{hint}</div>}
          {trend && (
            <div className={cn("mt-2 inline-flex items-center gap-1 text-[11px] font-medium",
              trendUp ? "text-success" : trendDown ? "text-destructive" : "text-muted-foreground")}>
              <span>{trendUp ? "▲" : trendDown ? "▼" : "◆"}</span>
              <span>{Math.abs(trend.value)}%</span>
              {trend.label && <span className="text-muted-foreground">{trend.label}</span>}
            </div>
          )}
        </div>
        {icon && <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg ring-1 ring-inset ring-border/60 transition-transform group-hover:scale-105", toneMap[tone])}>{icon}</div>}
      </div>
      {sparkline && sparkline.length > 1 && (
        <div className="mt-3 h-10">
          <Sparkline data={sparkline} color={strokeMap[tone]} />
        </div>
      )}
    </div>
  );
}


/* ------ Sparkline SVG puro ------ */
export function Sparkline({ data, color = "currentColor", height = 40 }: { data: number[]; color?: string; height?: number }) {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const w = 100;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(" ");
  const area = `M0,${height} L${pts.replace(/ /g, " L")} L${w},${height} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="h-full w-full">
      <defs>
        <linearGradient id={`spark-${color}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${color})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/* ------ Timeline ------ */
export type TimelineItem = { id: string; icon?: ReactNode; title: ReactNode; description?: ReactNode; timestamp?: string; tone?: BadgeTone; meta?: ReactNode };
export function Timeline({ items }: { items: TimelineItem[] }) {
  if (items.length === 0) return null;
  const toneDot: Record<BadgeTone, string> = {
    neutral: "bg-muted-foreground",
    success: "bg-success",
    warn: "bg-warning",
    danger: "bg-destructive",
    info: "bg-info",
    navy: "bg-navy",
    gold: "bg-gold",
    interdicted: "bg-interdicted",
  };
  return (
    <ol className="relative space-y-6 border-l border-border pl-6">
      {items.map((it) => (
        <li key={it.id} className="relative">
          <span className={cn("absolute -left-[27px] top-1 grid h-4 w-4 place-items-center rounded-full ring-4 ring-background", toneDot[it.tone ?? "navy"])}>
            {it.icon && <span className="text-[8px] text-navy-foreground">{it.icon}</span>}
          </span>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-medium text-foreground">{it.title}</div>
              {it.description && <div className="mt-0.5 text-xs text-muted-foreground">{it.description}</div>}
            </div>
            {it.timestamp && <div className="text-[11px] text-muted-foreground">{it.timestamp}</div>}
          </div>
          {it.meta && <div className="mt-2">{it.meta}</div>}
        </li>
      ))}
    </ol>
  );
}

/* ------ Tag (removable chip) ------ */
export function Tag({ children, onRemove, tone = "neutral" }: { children: ReactNode; onRemove?: () => void; tone?: BadgeTone }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Badge tone={tone}>{children}</Badge>
      {onRemove && (
        <button onClick={onRemove} aria-label="Remover" className="rounded-full p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}

/* ------ Avatar ------ */
export function Avatar({ name, src, size = 32 }: { name?: string; src?: string | null; size?: number }) {
  const initials = (name ?? "?").split(" ").filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
  return (
    <span
      className="inline-grid place-items-center overflow-hidden rounded-full bg-navy text-navy-foreground ring-2 ring-card"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {src ? <img src={src} alt={name ?? ""} className="h-full w-full object-cover" /> : <span className="font-semibold">{initials}</span>}
    </span>
  );
}
