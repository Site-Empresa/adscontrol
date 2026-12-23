import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  Boxes,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  Hospital,
  ShieldAlert,
  Truck,
  Users,
} from "lucide-react";
import {
  diasParaVencer,
  fmtVfasDataHora,
  useVfasAlerts,
  useVfasAllMovements,
  useVfasAllPhysicalAudits,
  useVfasAllWardLots,
  useVfasAllWardProducts,
  useVfasReplenishments,
  useVfasTechnicians,
  useVfasWards,
  VFAS_MOV_TYPE_LABEL,
  VFAS_REQ_STATUS_LABEL,
} from "@/lib/vfas-store";

export const Route = createFileRoute("/_authenticated/vfas/")({
  component: VfasDashboardPage,
});

function VfasDashboardPage() {
  const wards = useVfasWards();
  const wardIds = useMemo(() => wards.items.map((w) => w.id), [wards.items]);
  const allProducts = useVfasAllWardProducts(wardIds);
  const allLots = useVfasAllWardLots(wardIds);
  const movements = useVfasAllMovements(wardIds, 25);
  const physicalAudits = useVfasAllPhysicalAudits(wardIds);
  const replenishments = useVfasReplenishments();
  const alerts = useVfasAlerts();
  const technicians = useVfasTechnicians();

  const plantoesAbertos = wards.items.filter((w) => Boolean(w.activeShiftId));
  const produtosAtivos = allProducts.items.filter((p) => !p.archivedFromActiveList && p.active);
  const totalUnidades = produtosAtivos.reduce((s, p) => s + Number(p.totalQty || 0), 0);
  const itensCriticos = produtosAtivos.filter((p) => p.totalQty <= p.minStock);
  const itensZerados = produtosAtivos.filter((p) => p.totalQty <= 0);

  const lotesVencendo30 = allLots.items.filter((l) => {
    if (l.status !== "active" || l.totalQty <= 0) return false;
    const d = diasParaVencer(l.expiryDate);
    return d !== null && d <= 30;
  });

  const alertasPendentes = alerts.items.filter((a) => !a.acknowledged);
  const alertasCriticos = alertasPendentes.filter((a) => a.severity === "critical");
  const pedidosPendentes = replenishments.items.filter(
    (r) => r.status === "pendente" || r.status === "em_analise",
  );
  const divergenciasPendentes = physicalAudits.items.filter((a) => a.status === "pending_review");
  const tecnicosBloqueados = technicians.items.filter((t) => {
    const ms = t.lockedUntil && typeof t.lockedUntil.toMillis === "function" ? t.lockedUntil.toMillis() : 0;
    return ms > Date.now();
  });

  return (
    <div className="space-y-5">
      {/* Banner Executivo ADS CONTROL · VFAS */}
      <section
        className="overflow-hidden rounded-2xl p-5 text-white shadow-sm"
        style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 68%, #153560 100%)" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-[#C8A96A]/40 bg-[#C8A96A]/15">
              <Hospital className="h-6 w-6 text-[#D8B978]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-white">
                  VFAS Control · Dashboard Hospitalar
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Tempo Real
                </span>
              </div>
              <p className="mt-0.5 text-xs text-white/75">
                Monitoramento integrado das 7 enfermarias, estoque fechado/aberto, plantões, reposições e auditoria
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/vfas/relatorios"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#D8B978]" />
              Relatórios PDF/Excel
            </Link>
            <Link
              to="/vfas/enfermarias"
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-[#0A182D] shadow-sm transition hover:brightness-105"
              style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
            >
              <Boxes className="h-3.5 w-3.5" />
              Gerenciar Estoque
            </Link>
          </div>
        </div>
      </section>

      {wards.error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          <strong>Sem permissão de leitura no VFAS Control:</strong> {wards.error}.
        </div>
      )}

      {/* 8 KPIs Executivos em 2 linhas x 4 colunas */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          to="/vfas/enfermarias"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-[#C8A96A]"
        >
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            <span>Enfermarias & Plantões</span>
            <Hospital className="h-4 w-4 text-[#0F2747]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#0F2747]">
            {plantoesAbertos.length} / {wards.items.length}
          </p>
          <p className="text-[11px] text-emerald-700 font-semibold">plantão(ões) aberto(s) agora</p>
        </Link>

        <Link
          to="/vfas/enfermarias"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-[#C8A96A]"
        >
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            <span>Saldo Total nas Enfermarias</span>
            <Boxes className="h-4 w-4 text-[#B8924A]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#0F2747]">
            {totalUnidades.toLocaleString("pt-BR")}
          </p>
          <p className="text-[11px] text-slate-500">{produtosAtivos.length} itens ativos monitorados</p>
        </Link>

        <Link
          to="/vfas/enfermarias"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-amber-300"
        >
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            <span>Estoque Baixo / Zerado</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-amber-700">{itensCriticos.length}</p>
          <p className="text-[11px] text-rose-600 font-semibold">{itensZerados.length} zerado(s) no momento</p>
        </Link>

        <Link
          to="/vfas/relatorios"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-rose-300"
        >
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            <span>Validade ≤ 30 Dias</span>
            <CalendarClock className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-rose-600">{lotesVencendo30.length}</p>
          <p className="text-[11px] text-slate-500">lote(s) críticos ou vencidos</p>
        </Link>

        <Link
          to="/vfas/reposicoes"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-[#C8A96A]"
        >
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            <span>Reposições Pendentes</span>
            <Truck className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#0F2747]">{pedidosPendentes.length}</p>
          <p className="text-[11px] text-slate-500">{replenishments.items.length} solicitação(ões) no histórico</p>
        </Link>

        <Link
          to="/vfas/alertas"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-rose-300"
        >
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            <span>Alertas em Aberto</span>
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-rose-600">{alertasPendentes.length}</p>
          <p className="text-[11px] text-slate-500">{alertasCriticos.length} crítico(s) aguardando ciência</p>
        </Link>

        <Link
          to="/vfas/auditoria-fisica"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-[#C8A96A]"
        >
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            <span>Divergências Físicas</span>
            <ClipboardCheck className="h-4 w-4 text-[#0F2747]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#0F2747]">{divergenciasPendentes.length}</p>
          <p className="text-[11px] text-slate-500">aguardando revisão do ADM</p>
        </Link>

        <Link
          to="/vfas/equipe"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-[#C8A96A]"
        >
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            <span>Técnicos de Enfermagem</span>
            <Users className="h-4 w-4 text-[#0F2747]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#0F2747]">{technicians.items.length}</p>
          <p className="text-[11px] text-slate-500">
            {tecnicosBloqueados.length > 0 ? `${tecnicosBloqueados.length} PIN bloqueado` : "Todos os PINs ativos"}
          </p>
        </Link>
      </section>

      {/* Painel das 7 Enfermarias com Saúde de Estoque + Plantão */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F2747]">Saúde das Enfermarias ao Vivo</h2>
            <p className="text-[11px] text-slate-500">
              Plantão ativo, total de itens em estoque e alertas de estoque baixo por unidade
            </p>
          </div>
          <Link to="/vfas/enfermarias" className="text-xs font-bold text-[#8C6D2E] hover:underline">
            Abrir Estoque & Operações →
          </Link>
        </div>

        {wards.loading ? (
          <p className="py-6 text-center text-xs text-slate-400">Carregando enfermarias…</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {wards.items.map((w) => {
              const aberto = Boolean(w.activeShiftId && w.activeShiftSummary);
              const wProds = (allProducts.byWard[w.id] || []).filter((p) => !p.archivedFromActiveList && p.active);
              const wZerados = wProds.filter((p) => p.totalQty <= 0).length;
              const wBaixos = wProds.filter((p) => p.totalQty > 0 && p.totalQty <= p.minStock).length;
              return (
                <Link
                  key={w.id}
                  to="/vfas/enfermarias"
                  className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-3.5 text-xs transition hover:border-[#C8A96A]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-bold uppercase text-slate-500">
                      {w.code || w.id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        aberto ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {aberto ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Plantão aberto
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3" /> Sem plantão
                        </>
                      )}
                    </span>
                  </div>
                  <p className="mt-1 font-bold text-[#0F2747] truncate">{w.name}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                    {aberto && w.activeShiftSummary
                      ? `${w.activeShiftSummary.shiftName} · ${w.activeShiftSummary.openedByTechName}`
                      : "Aguardando abertura de plantão"}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2 text-[10.5px]">
                    <span className="rounded-md bg-white px-2 py-0.5 font-semibold text-[#0F2747] border border-slate-200">
                      {wProds.length} itens
                    </span>
                    {wZerados > 0 && (
                      <span className="rounded-md bg-rose-100 px-2 py-0.5 font-bold text-rose-700">
                        {wZerados} zerado(s)
                      </span>
                    )}
                    {wBaixos > 0 && (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                        {wBaixos} baixo(s)
                      </span>
                    )}
                    {wZerados === 0 && wBaixos === 0 && wProds.length > 0 && (
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                        Regular
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Feed em Tempo Real: Movimentações + Reposições */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-[#0F2747]">Últimas Movimentações ao Vivo</h2>
            </div>
            <Link to="/vfas/movimentacoes" className="text-xs font-bold text-[#8C6D2E] hover:underline">
              Ver todas →
            </Link>
          </div>

          {movements.loading ? (
            <p className="py-8 text-center text-xs text-slate-400">Escutando movimentações em tempo real…</p>
          ) : movements.items.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">Nenhuma movimentação recente.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {movements.items.slice(0, 10).map((m) => (
                <div key={`${m.wardId}-${m.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          m.type === "consumo"
                            ? "bg-amber-100 text-amber-800"
                            : m.type === "entrada" || m.type === "transferencia_entrada"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {VFAS_MOV_TYPE_LABEL[m.type] || m.type}
                      </span>
                      <span className="font-bold text-[#0F2747] truncate">{m.productName}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {m.wardName} · Téc.: <strong>{m.technicianName}</strong> · Lote {m.lotNumber} ·{" "}
                      {fmtVfasDataHora(m.createdAt)}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-extrabold text-[#0F2747]">
                      {m.quantity} {m.unit}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Saldo: {m.previousTotal} → {m.newTotal}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-bold text-[#0F2747]">Pedidos de Reposição Recentes</h2>
            </div>
            <Link to="/vfas/reposicoes" className="text-xs font-bold text-[#8C6D2E] hover:underline">
              Gerenciar →
            </Link>
          </div>

          {replenishments.loading ? (
            <p className="py-8 text-center text-xs text-slate-400">Carregando pedidos…</p>
          ) : replenishments.items.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">Nenhuma solicitação de reposição.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {replenishments.items.slice(0, 8).map((r) => (
                <div key={r.id} className="flex items-start justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="font-bold text-[#0F2747] truncate">{r.productName}</p>
                    <p className="text-[11px] text-slate-500">
                      {r.wardName} · {r.requestedQty} {r.unit} · {r.requestedByName}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      r.status === "pendente"
                        ? "bg-amber-100 text-amber-800"
                        : r.status === "entregue"
                          ? "bg-emerald-100 text-emerald-800"
                          : r.status === "recusada"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {VFAS_REQ_STATUS_LABEL[r.status] || r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
