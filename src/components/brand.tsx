import { cn } from "@/lib/utils";
import { INSTITUTIONAL_DEFAULTS } from "@/lib/institutional-config";

type LogoProps = {
  className?: string;
  size?: number;
};

/** Monograma oficial para espaços compactos, sem redesenho ou alteração de proporção. */
export function BrandMark({ size = 40, className }: LogoProps) {
  return (
    <img
      src={INSTITUTIONAL_DEFAULTS.logoCompactaUrl}
      alt="Monograma Vital Family"
      width={size}
      height={size}
      className={cn("shrink-0 object-contain", className)}
    />
  );
}

/** Marca EVOMENTIS CONTROL — monograma tipográfico em azul-marinho e dourado. */
export function EvoMark({ size = 40, className }: LogoProps) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size * 0.5) }}
      className={cn(
        "relative inline-grid shrink-0 place-items-center rounded-[22%] border border-gold/60 bg-navy font-semibold leading-none text-gold shadow-sm",
        className,
      )}
    >
      <span className="translate-y-[-1px] tracking-tight">E</span>
      <span className="absolute inset-x-[22%] bottom-[18%] h-[2px] rounded-full bg-gold/70" />
    </span>
  );
}

export const EVOMENTIS = {
  nome: "EVOMENTIS CONTROL",
  slogan: "A evolução da sua empresa começa com uma gestão inteligente.",
  assinatura: "Desenvolvido pela ADS Evolution",
  descricao: "Plataforma Inteligente de Gestão Empresarial",
} as const;

/** Marca da plataforma acompanhada da identificação do sistema. */
export function BrandLogo({
  variant = "light",
  size = "md",
  showTagline = false,
  className,
}: {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}) {
  const dims = { sm: 42, md: 56, lg: 84 }[size];
  return (
    <div className={cn("inline-flex min-w-0 items-center gap-3", className)}>
      <EvoMark size={dims} />
      <div className="min-w-0 leading-tight">
        <div className={cn("truncate font-semibold tracking-[0.08em]", size === "lg" ? "text-xl" : "text-base", variant === "dark" ? "text-navy-foreground" : "text-navy")}>{EVOMENTIS.nome}</div>
        {showTagline ? <div className={cn("mt-1 text-[10.5px] font-medium uppercase tracking-[0.1em]", variant === "dark" ? "text-gold" : "text-muted-foreground")}>{EVOMENTIS.descricao}</div> : null}
      </div>
    </div>
  );
}

export function BrandSplash({ label = "Carregando" }: { label?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-navy text-navy-foreground">
      <div className="flex flex-col items-center gap-5">
        <BrandLogo variant="dark" size="lg" showTagline />
        <div className="flex items-center gap-2 text-xs text-navy-foreground/65"><span className="h-2 w-2 animate-pulse rounded-full bg-gold" />{label}…</div>
      </div>
    </div>
  );
}

export function BrandLoader({ label }: { label?: string }) {
  return <div className="flex items-center justify-center gap-3 py-12 text-sm text-muted-foreground"><BrandMark size={32} className="animate-pulse rounded-md" />{label ?? "Carregando…"}</div>;
}