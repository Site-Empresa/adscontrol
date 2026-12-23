import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Boxes, PackageMinus, Pill, Plus, ShieldAlert, Truck } from "lucide-react";
import { hoje } from "@/components/financeiro/fin-shared-utils";
import { CalendarioSetor, type EventoCalendarioSetor } from "@/components/calendario-setor";
import {
  useHcCollection,
  CATEGORIA_RD_LABEL,
  STATUS_REPOSICAO_LABEL,
  type HcEstoqueItem,
  type HcRd,
  type HcRetirada,
} from "@/lib/homecare-store";
import { useRealtimeCollection, type HcControlado } from "@/lib/corp-store";

export const Route = createFileRoute("/_authenticated/homecare/farmacia")({
  component: VisaoGeralFarmaciaPage,
});

function VisaoGeralFarmaciaPage() {
  const rds = useHcCollection<HcRd>("rds");
  const estoque = useHcCollection<HcEstoqueItem>("estoque");
  const retiradas = useHcCollection<HcRetirada>("retiradas");
  const controlados = useRealtimeCollection<HcControlado>("hc_controlados");

  const h = hoje();
  const em30Dias = (() => {
    const dt = new Date(h + "T12:00:00");
    dt.setDate(dt.getDate() + 30);
    return dt.toISOString().slice(0, 10);
  })();

  const rdsNaFila = rds.items.filter((r) =>
    ["aprovada", "solicitada", "em_separacao", "separada", "conferida", "devolvida_farmacia"].includes(r.status),
  );
  const rdsEmRota = rds.items.filter((r) => r.status === "aguardando_saida" || r.status === "em_rota");
  const estoqueCritico = estoque.items.filter((i) => i.quantidade <= i.estoque_minimo);
  const lotesVencendo = estoque.items.filter((i) => !!i.validade && i.validade <= em30Dias);
  const retiradasAbertas = retiradas.items.filter((r) => r.status !== "destinada" && r.status !== "cancelada");

  const eventosCalendario = useMemo<EventoCalendarioSetor[]>(() => {
    const list: EventoCalendarioSetor[] = [];
    for (const r of rds.items) {
      if (r.status !== "entregue" && r.status !== "finalizada" && r.status !== "cancelada" && r.data_prevista) {
        list.push({
          id: `rd-${r.id}`,
          data: r.data_prevista,
          titulo: `${r.protocolo} · ${r.paciente_nome}`,
          subtitulo: `${CATEGORIA_RD_LABEL[r.categoria]} · ${(r.itens || []).length} item(ns)`,
          badge: "RD Farmácia",
          cor: "azul",
        });
      }
    }
    for (const e of estoque.items) {
      if (e.validade && e.quantidade > 0) {
        list.push({
          id: `val-${e.id}`,
          data: e.validade,
          titulo: `Validade Lote ${e.lote} · ${e.nome}`,
          subtitulo: `Saldo: ${e.quantidade} ${e.unidade}`,
          badge: "Validade Lote",
          cor: "vermelho",
        });
      }
    }
    for (const ret of retiradas.items) {
      if (ret.status !== "destinada" && ret.status !== "cancelada" && ret.data_prevista) {
        list.push({
          id: `ret-${ret.id}`,
          data: ret.data_prevista,
          titulo: `${ret.protocolo} · ${ret.paciente_nome}`,
          subtitulo: ret.itens_resumo,
          badge: "Retirada",
          cor: "verde",
        });
      }
    }
    return list;
  }, [rds.items, estoque.items, retiradas.items]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <Pill className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Visão Geral · Farmácia
            </h1>
            <p className="text-xs text-slate-500">
              Fila de Reposição Domiciliar (RD), estoque FEFO, controlados e retiradas em tempo real
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/homecare/estoque"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2747] shadow-2xs hover:border-[#C8A96A]"
          >
            <Boxes className="h-3.5 w-3.5 text-[#B8924A]" />
            Estoque & Relatórios
          </Link>
          <Link
            to="/homecare/farmacia-fila"
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105"
            style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Abrir Fila de Reposição (RD)
          </Link>
        </div>
      </header>

      {/* 6 KPIs em 2, 2, 2 */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="flex flex-col gap-3">
          <Link
            to="/homecare/farmacia-fila"
            className="relative overflow-hidden rounded-xl bg-[#0F2747] p-3.5 text-white shadow-sm transition hover:-translate-y-[1px]"
          >
            <div className="pointer-events-none absolute -top-5 -right-5 h-20 w-20 rounded-full bg-[#D6B776]/15" />
            <div className="flex items-center justify-between text-[11px] text-white/75">
              <span className="font-semibold uppercase tracking-wider">RDs na Fila</span>
              <Truck className="h-4 w-4 text-[#D6B776]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums">{rdsNaFila.length}</div>
            <div className="mt-1 text-[11px] text-white/60">
              Aguardando separação FEFO · ver fila →
            </div>
          </Link>

          <Link
            to="/homecare/rd"
            className="rounded-xl border border-blue-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-blue-300"
          >
            <div className="flex items-center justify-between text-[11px] text-blue-700">
              <span className="font-semibold uppercase tracking-wider">RDs em Rota</span>
              <Truck className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">{rdsEmRota.length}</div>
            <div className="mt-1 text-[11px] text-slate-500">
              {rds.items.length} RD(s) registrada(s) no total
            </div>
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            to="/homecare/estoque"
            className="rounded-xl border border-rose-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-rose-300"
          >
            <div className="flex items-center justify-between text-[11px] text-rose-700">
              <span className="font-semibold uppercase tracking-wider">Estoque Crítico</span>
              <AlertTriangle className="h-4 w-4 text-rose-600" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-rose-700">
              {estoqueCritico.length}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Itens abaixo do estoque mínimo ({estoque.items.length} no total)
            </div>
          </Link>

          <Link
            to="/homecare/estoque"
            className="rounded-xl border border-[#C8A96A]/50 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]"
          >
            <div className="flex items-center justify-between text-[11px] text-[#7A5E24]">
              <span className="font-semibold uppercase tracking-wider">Validade (30 dias)</span>
              <Boxes className="h-4 w-4 text-[#B8924A]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
              {lotesVencendo.length}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Lotes vencidos ou vencendo em breve</div>
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            to="/homecare/controlados"
            className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold uppercase tracking-wider">Controlados & Recall</span>
              <ShieldAlert className="h-4 w-4 text-[#B8924A]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
              {controlados.items.length}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Registros SNCR / Portaria 344</div>
          </Link>

          <Link
            to="/homecare/retiradas"
            className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold uppercase tracking-wider">Retiradas Abertas</span>
              <PackageMinus className="h-4 w-4 text-[#B8924A]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
              {retiradasAbertas.length}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Ordens de coleta e destinação</div>
          </Link>
        </div>
      </section>

      {/* Calendário da Farmácia em tempo real */}
      <CalendarioSetor
        setorKey="farmacia"
        titulo="Calendário da Farmácia"
        subtitulo="Acompanhe vencimentos de lotes FEFO, previsões de RDs, retiradas e adicione lembretes com registro de ciência"
        legenda={[
          { label: "RD Farmácia", dotClass: "bg-blue-600" },
          { label: "Validade de Lote", dotClass: "bg-rose-500" },
          { label: "Retirada", dotClass: "bg-emerald-500" },
        ]}
        eventos={eventosCalendario}
      />

      {/* Fila resumida de RDs */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0F2747]">Fila de Reposição Domiciliar (RD)</h2>
            <p className="text-xs text-slate-500">Últimas solicitações em tempo real</p>
          </div>
          <Link to="/homecare/farmacia-fila" className="text-xs font-semibold text-[#8C6D2E] hover:underline">
            Abrir Fila da Farmácia →
          </Link>
        </div>
        {rds.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
            Nenhuma RD na fila no momento.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 text-xs">
            {rds.items.slice(0, 6).map((rd) => (
              <li key={rd.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-mono font-bold text-[#0F2747]">{rd.protocolo}</span> ·{" "}
                  <strong className="text-[#0F2747]">{rd.paciente_nome}</strong>
                  <span className="ml-2 text-[11px] text-slate-500">
                    {CATEGORIA_RD_LABEL[rd.categoria]} · {(rd.itens || []).length} item(ns)
                  </span>
                </div>
                <span className="rounded-full bg-[#FAF3E0] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#7A5E24]">
                  {STATUS_REPOSICAO_LABEL[rd.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
