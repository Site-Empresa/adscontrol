import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Wallet,
  HeartPulse,
  Hospital,
  Crown,
  GraduationCap,
  BookOpen,
  CalendarDays,
  ListTodo,
  CheckSquare,
  ShieldAlert,
  ShieldCheck,
  Users,
  ClipboardList,
  Stethoscope,
  Pill,
  Truck,
  Boxes,
  Siren,
  Landmark,
  QrCode,
  Barcode,
  Syringe,
  Building2,
  Receipt,
  TrendingUp,
  Sparkles,
  LineChart,
  PiggyBank,
  Calculator,
  ShoppingCart,
  FileSpreadsheet,
  Menu,
  X,
  Download,
  Plus,
  ChevronLeft,
  ChevronsUpDown,
  Check,
  LogOut,
  MoreHorizontal,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useAuthContext } from "@/lib/auth-store";
import { CorpGuard, EmpresaSelector } from "@/components/corp/corp-guard";
import { supabase } from "@/integrations/supabase/client";
import { baixarBackupCompletoAdsControl } from "@/lib/backup-adscontrol";
import { toast } from "sonner";
import { useEmpresaAtiva } from "@/lib/corp-access";
import { vencido } from "@/lib/fin-utils";
import { hoje } from "@/components/financeiro/fin-shared-utils";
import { LancamentoFormModal } from "@/components/financeiro/lancamento-form-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  badgeType?: "vencidos" | "ia" | "compras";
};
type NavSection = { label: string; items: NavItem[] };

const FINANCEIRO_SECTIONS: NavSection[] = [
  {
    label: "Principal",
    items: [
      { to: "/financeiro", label: "Visão Geral", icon: LayoutDashboard, exact: true },
      { to: "/financeiro/lancamentos", label: "Contas a Pagar e Receber", icon: Receipt, badgeType: "vencidos" },
      { to: "/financeiro/fluxo-caixa", label: "Fluxo de Caixa", icon: TrendingUp },
    ],
  },
  {
    label: "Inteligência & Resultados",
    items: [
      { to: "/financeiro/leitura-ia", label: "Leitura Inteligente", icon: Sparkles, badgeType: "ia" },
      { to: "/financeiro/leitor-barras", label: "Leitor de Código de Barras", icon: Barcode },
      { to: "/financeiro/dre", label: "DRE e Resultados", icon: LineChart },
      { to: "/financeiro/orcamentos", label: "Orçamentos e Metas", icon: PiggyBank },
    ],
  },
  {
    label: "Operação & Fiscal",
    items: [
      { to: "/financeiro/precificacao", label: "Preços e Propostas", icon: Calculator },
      { to: "/financeiro/compras", label: "Compras", icon: ShoppingCart, badgeType: "compras" },
      { to: "/financeiro/fiscal", label: "Documentos Fiscais", icon: FileSpreadsheet },
    ],
  },
];

type SetorAtivo = "financeiro" | "homecare" | "direcao" | "cursos" | "vfas";

const SETORES_META: Record<
  SetorAtivo,
  { label: string; curto: string; desc: string; to: string; icon: LucideIcon }
> = {
  financeiro: {
    label: "Financeiro",
    curto: "Financeiro",
    desc: "Caixa, Boletos e DRE",
    to: "/financeiro",
    icon: Wallet,
  },
  homecare: {
    label: "Home Care",
    curto: "Home Care",
    desc: "Assistencial e Farmácia",
    to: "/homecare",
    icon: HeartPulse,
  },
  direcao: {
    label: "Direção Geral",
    curto: "Direção Geral",
    desc: "Governança e Aprovações",
    to: "/direcao",
    icon: Crown,
  },
  cursos: {
    label: "Cursos e Capacitações",
    curto: "Cursos",
    desc: "Catálogo, Turmas e Alunos",
    to: "/cursos",
    icon: GraduationCap,
  },
  vfas: {
    label: "VFAS Control",
    curto: "VFAS Control",
    desc: "Enfermarias em Tempo Real",
    to: "/vfas",
    icon: Hospital,
  },
};

const HOMECARE_SECTIONS: NavSection[] = [
  {
    label: "Administrativo",
    items: [
      { to: "/homecare", label: "Visão Geral", icon: LayoutDashboard, exact: true },
      { to: "/homecare/pacientes", label: "Pacientes", icon: Users },
      { to: "/homecare/rd", label: "Reposição Domiciliar (RD)", icon: Truck },
      { to: "/homecare/chamados", label: "Chamados", icon: Siren },
      { to: "/homecare/equipamentos", label: "Equipamentos Hospitalares", icon: Stethoscope },
      { to: "/homecare/patrimonio", label: "Patrimônio & Estoque ADM", icon: Landmark },
      { to: "/homecare/rastreabilidade", label: "Rastreabilidade & Etiquetas", icon: QrCode },
    ],
  },
  {
    label: "Farmácia",
    items: [
      { to: "/homecare/farmacia", label: "Visão Geral da Farmácia", icon: Pill, exact: true },
      { to: "/homecare/farmacia-fila", label: "Fila de Reposição (RD)", icon: Truck },
      { to: "/homecare/bipagem", label: "Bipagem / Scanner", icon: Barcode },
      { to: "/homecare/estoque", label: "Itens e Estoque", icon: Boxes },
      { to: "/homecare/farmacia-ops", label: "Dispensações, Inventário & Relatórios", icon: Syringe },
      { to: "/homecare/controlados", label: "Controlados, SNCR e Recall", icon: ShieldAlert },
    ],
  },
  {
    label: "Gestão Geral",
    items: [
      { to: "/homecare/gestao", label: "Usuários e Acessos", icon: ShieldCheck },
      { to: "/homecare/auditoria", label: "Auditoria, Qualidade & Config", icon: ClipboardList },
    ],
  },
];

const DIRECAO_SECTIONS: NavSection[] = [
  {
    label: "Direção Geral",
    items: [
      { to: "/direcao", label: "Visão Geral", icon: LayoutDashboard, exact: true },
      { to: "/direcao/tarefas", label: "Tarefas e Pendências", icon: ListTodo },
      { to: "/direcao/aprovacoes", label: "Aprovações", icon: CheckSquare },
    ],
  },
  {
    label: "Governança",
    items: [
      { to: "/direcao/governanca", label: "Empresas, Acessos & Trilha", icon: Building2 },
    ],
  },
];

const CURSOS_SECTIONS: NavSection[] = [
  {
    label: "Cursos e Capacitações",
    items: [
      { to: "/cursos", label: "Visão Geral", icon: LayoutDashboard, exact: true },
      { to: "/cursos/catalogo", label: "Catálogo de Cursos", icon: BookOpen },
      { to: "/cursos/turmas", label: "Turmas e Frequência", icon: CalendarDays },
      { to: "/cursos/pessoas", label: "Alunos e Instrutores", icon: Users },
      { to: "/cursos/pagamentos", label: "Controle de Pagamentos", icon: Receipt },
    ],
  },
];

const VFAS_SECTIONS: NavSection[] = [
  {
    label: "Visão Geral",
    items: [
      { to: "/vfas", label: "Dashboard VFAS", icon: LayoutDashboard, exact: true },
      { to: "/vfas/enfermarias", label: "Enfermarias", icon: Building2 },
    ],
  },
  {
    label: "Estoque & Catálogo",
    items: [
      { to: "/vfas/catalogo", label: "Catálogo de Produtos", icon: Pill },
      { to: "/vfas/listas", label: "Listas por Enfermaria", icon: ListTodo },
      { to: "/vfas/estoque", label: "Estoque Geral", icon: Boxes },
      { to: "/vfas/auditoria-fisica", label: "Conferência Física", icon: CheckSquare },
    ],
  },
  {
    label: "Operações & Equipe",
    items: [
      { to: "/vfas/equipe", label: "Técnicas de Enfermagem", icon: Users },
      { to: "/vfas/movimentacoes", label: "Movimentações", icon: TrendingUp },
      { to: "/vfas/alertas", label: "Alertas", icon: ShieldAlert },
      { to: "/vfas/reposicoes", label: "Solicitações", icon: Truck },
    ],
  },
  {
    label: "Gestão",
    items: [
      { to: "/vfas/relatorios", label: "Relatórios", icon: FileSpreadsheet },
      { to: "/vfas/configuracoes", label: "Configurações", icon: ShieldCheck },
    ],
  },
];

const SECTIONS_POR_SETOR: Record<SetorAtivo, NavSection[]> = {
  financeiro: FINANCEIRO_SECTIONS,
  homecare: HOMECARE_SECTIONS,
  direcao: DIRECAO_SECTIONS,
  cursos: CURSOS_SECTIONS,
  vfas: VFAS_SECTIONS,
};

const SIDEBAR_COLLAPSED_KEY = "ads-control-sidebar-collapsed";

export function FinanceiroShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [novoLancamentoAberto, setNovoLancamentoAberto] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1";
  });

  const navigate = useNavigate();
  const { perfil, isMaster, sair, temPermissao, temAcessoModulo, primeiraRotaPermitida } = useAuthContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const moduloAtivo: SetorAtivo = pathname.startsWith("/homecare")
    ? "homecare"
    : pathname.startsWith("/direcao")
      ? "direcao"
      : pathname.startsWith("/cursos")
        ? "cursos"
        : pathname.startsWith("/vfas")
          ? "vfas"
          : "financeiro";

  // Redireciona automaticamente se o usuário cair em um módulo sem permissão
  useEffect(() => {
    if (!temAcessoModulo(moduloAtivo)) {
      void navigate({ to: primeiraRotaPermitida() as never, replace: true });
    }
  }, [moduloAtivo, temAcessoModulo, navigate, primeiraRotaPermitida]);

  // Atualiza o título da aba do navegador conforme o módulo ativo
  useEffect(() => {
    const labelModulo = SETORES_META[moduloAtivo]?.label;
    document.title = labelModulo ? `ADS CONTROL · ${labelModulo}` : "ADS CONTROL";
    return () => {
      document.title = "ADS CONTROL";
    };
  }, [moduloAtivo]);

  const setoresPermitidos = (Object.keys(SETORES_META) as SetorAtivo[]).filter((k) => temAcessoModulo(k));
  const setorMeta = SETORES_META[moduloAtivo];
  const SetorIcon = setorMeta.icon;
  const sectionsAtivas = SECTIONS_POR_SETOR[moduloAtivo].filter((sec) => {
    if (moduloAtivo !== "homecare" || isMaster) return true;
    if (sec.label === "Administrativo") return temPermissao("homecare_adm");
    if (sec.label === "Farmácia") return temPermissao("homecare_farmacia");
    if (sec.label === "Gestão Geral") return temPermissao("homecare_gestao");
    return true;
  });
  const nomeExibido = perfil?.nome || "Adson Gabriel";
  const iniciaisUsuario = nomeExibido
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "AG";
  const { empresa } = useEmpresaAtiva();

  // Contadores vivos para os badges do menu lateral
  const badges = useQuery({
    queryKey: ["fin-sidebar-badges", empresa?.id],
    enabled: !!empresa?.id,
    staleTime: 15_000,
    queryFn: async () => {
      const h = hoje();
      const [lancRes, compRes] = await Promise.all([
        supabase
          .from("fin_lancamentos")
          .select("id,tipo,status,data_vencimento,valor,valor_pago")
          .eq("empresa_id", empresa!.id)
          .eq("status", "aberto"),
        supabase
          .from("fin_compras")
          .select("id,status")
          .eq("empresa_id", empresa!.id)
          .in("status", ["em_cotacao", "aguardando_aprovacao"]),
      ]);
      const vencidos = (lancRes.data ?? []).filter((l) =>
        vencido(l as Parameters<typeof vencido>[0], h),
      ).length;
      const comprasPendentes = (compRes.data ?? []).length;
      return { vencidos, comprasPendentes };
    },
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.to || pathname === `${item.to}/`;
    return pathname === item.to || pathname.startsWith(`${item.to}/`);
  };

  const handleBackup = async () => {
    const id = toast.loading("Gerando backup completo do ADS Control...");
    try {
      const res = await baixarBackupCompletoAdsControl();
      toast.success(
        `Backup salvo (${res.arquivo}) · ${res.totalRegistros} registro(s) em ${res.colecoesComDados} módulo(s).`,
        { id },
      );
    } catch {
      toast.error("Não foi possível gerar o backup agora.", { id });
    }
  };

  const renderBadge = (type?: NavItem["badgeType"], compact?: boolean) => {
    if (compact || !type) return null;
    if (type === "ia") {
      return (
        <span className="rounded-md border border-[#D6B776]/40 bg-[#D6B776]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#D6B776]">
          IA
        </span>
      );
    }
    if (type === "vencidos" && (badges.data?.vencidos ?? 0) > 0) {
      return (
        <span className="rounded-full border border-rose-400/40 bg-rose-500/20 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-rose-200">
          {badges.data!.vencidos}
        </span>
      );
    }
    if (type === "compras" && (badges.data?.comprasPendentes ?? 0) > 0) {
      return (
        <span className="rounded-full border border-amber-300/40 bg-amber-400/20 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-amber-200">
          {badges.data!.comprasPendentes}
        </span>
      );
    }
    return null;
  };

  const renderSidebar = (isMobile = false) => {
    const compact = !isMobile && collapsed;
    return (
      <div
        className="flex h-full flex-col text-white select-none"
        style={{
          background: "linear-gradient(180deg, #081529 0%, #0E2240 55%, #0A1B33 100%)",
        }}
      >
        {/* Marca + Botão recolher */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-4">
          <Link
            to={setorMeta.to as never}
            className={cn("flex min-w-0 items-center gap-3", compact && "mx-auto")}
            onClick={() => setMobileOpen(false)}
          >
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#D6B776]/60 bg-[#0D213E] shadow-inner">
              <span className="text-base font-bold tracking-tight text-[#D6B776]">A</span>
            </div>
            {!compact && (
              <div className="min-w-0 leading-tight">
                <div className="truncate text-sm font-semibold tracking-[0.1em] text-white">
                  ADS CONTROL
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#D6B776]">
                  <SetorIcon className="h-3 w-3" />
                  {setorMeta.curto}
                </div>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
              onClick={() => setMobileOpen(false)}
              aria-label="Fechar menu"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            !compact && (
              <button
                type="button"
                onClick={toggleCollapsed}
                title="Recolher menu"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Botão expandir quando recolhido */}
        {compact && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Expandir menu"
              className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4 rotate-180" />
            </button>
          </div>
        )}

        {/* Seletor Executivo Único de Setor (Workspace Switcher Premium) */}
        <div className="px-3 pt-3.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              {!compact ? (
                <button
                  type="button"
                  className="group flex w-full items-center gap-2.5 rounded-xl border border-[#D6B776]/30 bg-white/[0.06] px-3 py-2.5 text-left transition hover:border-[#D6B776]/60 hover:bg-white/[0.10]"
                >
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#D6B776]/40 bg-[#0D213E] text-[#D6B776]">
                    <SetorIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#D6B776]/85">
                      Módulo ativo
                    </div>
                    <div className="truncate text-xs font-semibold text-white">
                      {setorMeta.curto}
                    </div>
                  </div>
                  <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-white/50 transition group-hover:text-[#D6B776]" />
                </button>
              ) : (
                <button
                  type="button"
                  title={`Trocar módulo (atual: ${setorMeta.label})`}
                  className="mx-auto grid h-9 w-9 place-items-center rounded-xl border border-[#D6B776]/45 bg-white/[0.08] text-[#D6B776] transition hover:bg-white/[0.14]"
                >
                  <SetorIcon className="h-4 w-4" />
                </button>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              side={compact ? "right" : "bottom"}
              sideOffset={8}
              className="w-60 rounded-xl border border-[#C8A96A]/35 bg-[#0B1C34] p-1.5 text-white shadow-2xl"
            >
              <DropdownMenuLabel className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#D6B776]/80">
                Alternar Setor · ADS Control
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-white/10" />
              {(setoresPermitidos.length > 0 ? setoresPermitidos : [moduloAtivo]).map((k) => {
                const m = SETORES_META[k];
                const Icon = m.icon;
                const ativo = moduloAtivo === k;
                return (
                  <DropdownMenuItem key={k} asChild className="p-0 focus:bg-transparent">
                    <Link
                      to={m.to as never}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 transition",
                        ativo
                          ? "bg-[#D6B776]/15 text-white"
                          : "text-white/80 hover:bg-white/[0.07] hover:text-white",
                      )}
                    >
                      <div
                        className={cn(
                          "grid h-7 w-7 shrink-0 place-items-center rounded-lg border",
                          ativo
                            ? "border-[#D6B776]/60 bg-[#D6B776]/20 text-[#D6B776]"
                            : "border-white/10 bg-white/5 text-white/70",
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1 leading-tight">
                        <div className="truncate text-xs font-semibold">{m.curto}</div>
                        <div className="truncate text-[10.5px] text-white/50">{m.desc}</div>
                      </div>
                      {ativo && <Check className="h-3.5 w-3.5 shrink-0 text-[#D6B776]" />}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* CTA Principal Dourado (no Financeiro) */}
        {moduloAtivo === "financeiro" && (
          <div className="px-3 pt-3 pb-1">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setNovoLancamentoAberto(true);
              }}
              title="Novo lançamento / Anexar boleto"
              className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#0A182D] shadow-md transition hover:brightness-105 active:scale-[0.99]"
              style={{
                background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)",
              }}
            >
              <Plus className="h-4 w-4 shrink-0 stroke-[2.5]" />
              {!compact && <span className="truncate">Novo lançamento / Boleto</span>}
            </button>
          </div>
        )}

        {/* Navegação agrupada */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-3">
          {sectionsAtivas.map((sec) => (
            <div key={sec.label} className="space-y-1">
              {!compact && (
                <div className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/40">
                  {sec.label}
                </div>
              )}
              {sec.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.to}
                    to={item.to as never}
                    title={compact ? item.label : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-all",
                      compact && "justify-center px-2",
                      active
                        ? "text-white"
                        : "text-white/75 hover:bg-white/5 hover:text-white",
                    )}
                    style={
                      active
                        ? {
                          background:
                            "linear-gradient(90deg, rgba(214, 183, 118, 0.17) 0%, rgba(214, 183, 118, 0.04) 100%)",
                          boxShadow: "inset 3px 0 0 #D6B776",
                        }
                        : undefined
                    }
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-[#D6B776]" : "text-white/60",
                      )}
                    />
                    {!compact && <span className="flex-1 truncate">{item.label}</span>}
                    {renderBadge(item.badgeType, compact)}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Rodapé executivo com perfil e menu utilitário */}
        <div className="border-t border-white/10 p-3">
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2",
              compact && "justify-center px-1.5",
            )}
          >
            <div
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold text-[#0A182D]"
              style={{
                background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)",
              }}
            >
              {iniciaisUsuario}
            </div>
            {!compact && (
              <>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-semibold text-white">
                      {nomeExibido}
                    </span>
                    {isMaster && (
                      <span className="shrink-0 rounded bg-[#D6B776]/20 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#D6B776]">
                        Master
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[10.5px] font-medium tracking-wider text-white/60">
                    ADS EVOLUTION
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label="Opções do ambiente"
                      className="rounded-md p-1 text-white/60 transition hover:bg-white/10 hover:text-white"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" side="top" className="w-52">
                    <DropdownMenuLabel className="text-xs">
                      {perfil?.login || "ADS Control"} · Tempo Real
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {isMaster && (
                      <DropdownMenuItem onClick={() => void handleBackup()} className="cursor-pointer text-xs">
                        <Download className="mr-2 h-3.5 w-3.5 text-[#B8924A]" />
                        Fazer Backup Completo
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => void sair()} className="cursor-pointer text-xs text-rose-600">
                      <LogOut className="mr-2 h-3.5 w-3.5" />
                      Sair da conta
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-dvh bg-[#F4F6FA] text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-white/10 transition-[width] duration-200 ease-out lg:block",
          collapsed ? "w-[76px]" : "w-64",
        )}
      >
        <div className="sticky top-0 h-dvh">{renderSidebar(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#081529]/60 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[82vw]">{renderSidebar(true)}</aside>
        </div>
      ) : null}

      {/* Coluna Principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b border-border/80 bg-white/90 px-4 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-border p-1.5 text-navy hover:bg-secondary lg:hidden"
              aria-label="Abrir menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8A96A]/40 bg-[#FAF3E0] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#0F2747]">
                <SetorIcon className="h-3.5 w-3.5 text-[#B8924A]" />
                ADS Control · {setorMeta.label}
              </span>
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 sm:inline-flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                Online · Tempo Real
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden lg:block">
              <EmpresaSelector />
            </div>
            <button
              type="button"
              onClick={() => setNovoLancamentoAberto(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2747] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#16345C] lg:hidden"
            >
              <Plus className="h-3.5 w-3.5 text-[#D6B776]" />
              Lançar
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>

      {/* Modal global de Novo Lançamento / Boleto acessível de qualquer tela */}
      {novoLancamentoAberto && (
        <CorpGuard interface="financeiro">
          <LancamentoFormModal
            open={novoLancamentoAberto}
            onClose={() => setNovoLancamentoAberto(false)}
          />
        </CorpGuard>
      )}
    </div>
  );
}
