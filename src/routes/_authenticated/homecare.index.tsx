import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, HeartPulse, Pill, Plus, Siren, Stethoscope, Users } from "lucide-react";
import {
  useHcCollection,
  STATUS_PACIENTE_LABEL,
  STATUS_PAD_LABEL,
  COMPLEXIDADE_LABEL,
  type HcChamado,
  type HcEquipamento,
  type HcEstoqueItem,
  type HcPaciente,
  type HcPad,
  type HcRd,
} from "@/lib/homecare-store";
import { moeda } from "@/components/financeiro/fin-shared-utils";
import { CalendarioSetor, type EventoCalendarioSetor } from "@/components/calendario-setor";

export const Route = createFileRoute("/_authenticated/homecare/")({
  component: HomeCareDashboard,
});

function HomeCareDashboard() {
  const pacientes = useHcCollection<HcPaciente>("pacientes");
  const pads = useHcCollection<HcPad>("pads");
  const equipamentos = useHcCollection<HcEquipamento>("equipamentos");
  const estoque = useHcCollection<HcEstoqueItem>("estoque");
  const chamados = useHcCollection<HcChamado>("chamados");
  const rds = useHcCollection<HcRd>("rds");

  const eventosCalendario = useMemo<EventoCalendarioSetor[]>(() => {
    const list: EventoCalendarioSetor[] = [];
    for (const p of pads.items) {
      if (p.status === "ativo" && p.data_renovacao) {
        list.push({
          id: `pad-${p.id}`,
          data: p.data_renovacao,
          titulo: `Renovação PAD · ${p.paciente_nome}`,
          subtitulo: `${p.numero || "PAD"} · ${p.convenio || "Particular"}`,
          badge: "Renovação PAD",
          cor: "roxo",
        });
      }
    }
    for (const r of rds.items) {
      if (r.status !== "entregue" && r.status !== "finalizada" && r.status !== "cancelada" && r.data_prevista) {
        list.push({
          id: `rd-${r.id}`,
          data: r.data_prevista,
          titulo: `${r.protocolo} · ${r.paciente_nome}`,
          subtitulo: `${(r.itens || []).length} item(ns) na RD`,
          badge: "RD Prevista",
          cor: "azul",
        });
      }
    }
    for (const eq of equipamentos.items) {
      if (eq.proxima_calibracao) {
        list.push({
          id: `cal-${eq.id}`,
          data: eq.proxima_calibracao,
          titulo: `Calibração · ${eq.nome}`,
          subtitulo: `Patrimônio ${eq.patrimonio}`,
          badge: "Calibração",
          cor: "vermelho",
        });
      }
    }
    return list;
  }, [pads.items, rds.items, equipamentos.items]);

  const ativos = pacientes.items.filter((p) => p.status === "ativo").length;
  const internados = pacientes.items.filter((p) => p.status === "internado").length;
  const padsAtivos = pads.items.filter((p) => p.status === "ativo");
  const receitaMensalPads = padsAtivos.reduce((s, p) => s + Number(p.valor_mensal || 0), 0);
  const eqDomicilio = equipamentos.items.filter((e) => e.status === "em_domicilio").length;
  const estoqueBaixo = estoque.items.filter((i) => i.quantidade <= i.estoque_minimo).length;
  const chamadosAbertos = chamados.items.filter((c) => c.status === "aberto" || c.status === "em_andamento").length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <HeartPulse className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Visão Geral · Home Care
            </h1>
            <p className="text-xs text-slate-500">
              Assistência domiciliar em tempo real · Pacientes e Planos Assistenciais (PAD)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/homecare/pacientes"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2747] shadow-2xs transition hover:border-[#C8A96A]"
          >
            <Users className="h-3.5 w-3.5 text-[#B8924A]" />
            Gerenciar Pacientes
          </Link>
          <Link
            to="/homecare/pacientes"
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105"
            style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Novo PAD
          </Link>
        </div>
      </header>

      {/* 6 KPIs Compactos em 2, 2, 2 */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="flex flex-col gap-3">
          <Link
            to="/homecare/pacientes"
            className="relative overflow-hidden rounded-xl bg-[#0F2747] p-3.5 text-white shadow-sm transition hover:-translate-y-[1px]"
          >
            <div className="pointer-events-none absolute -top-5 -right-5 h-20 w-20 rounded-full bg-[#D6B776]/15" />
            <div className="flex items-center justify-between text-[11px] text-white/75">
              <span className="font-semibold uppercase tracking-wider">Pacientes Ativos</span>
              <Users className="h-4 w-4 text-[#D6B776]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums">{ativos}</div>
            <div className="mt-1 text-[11px] text-white/60">
              {pacientes.items.length} cadastrado(s) · {internados} internado(s)
            </div>
          </Link>

          <Link
            to="/homecare/chamados"
            className="rounded-xl border border-rose-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-rose-300"
          >
            <div className="flex items-center justify-between text-[11px] text-rose-700">
              <span className="font-semibold uppercase tracking-wider">Chamados Abertos</span>
              <Siren className="h-4 w-4 text-rose-600" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-rose-700">
              {chamadosAbertos}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {chamados.items.length} ocorrência(s) no total
            </div>
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            to="/homecare/pacientes"
            className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold uppercase tracking-wider">PADs Vigentes</span>
              <ClipboardList className="h-4 w-4 text-[#B8924A]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
              {padsAtivos.length}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Receita mensal: <strong className="text-emerald-700">{moeda(receitaMensalPads)}</strong>
            </div>
          </Link>

          <Link
            to="/homecare/equipamentos"
            className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold uppercase tracking-wider">Equipamentos em Domicílio</span>
              <Stethoscope className="h-4 w-4 text-[#B8924A]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">{eqDomicilio}</div>
            <div className="mt-1 text-[11px] text-slate-500">
              {equipamentos.items.length} equipamento(s) cadastrado(s)
            </div>
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            to="/homecare/farmacia"
            className="rounded-xl border border-[#C8A96A]/50 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]"
          >
            <div className="flex items-center justify-between text-[11px] text-[#7A5E24]">
              <span className="font-semibold uppercase tracking-wider">Estoque Farmácia</span>
              <Pill className="h-4 w-4 text-[#B8924A]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
              {estoque.items.length} item(ns)
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {estoqueBaixo > 0 ? (
                <strong className="text-rose-600">{estoqueBaixo} em estoque baixo</strong>
              ) : (
                "Níveis de estoque regulares"
              )}
            </div>
          </Link>

          <Link
            to="/financeiro"
            className="rounded-xl border border-emerald-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]"
          >
            <div className="flex items-center justify-between text-[11px] text-emerald-700">
              <span className="font-semibold uppercase tracking-wider">Faturamento PADs</span>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
              {moeda(receitaMensalPads)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Integrado ao módulo Financeiro →
            </div>
          </Link>
        </div>
      </section>

      {/* Calendário Home Care em tempo real */}
      <CalendarioSetor
        setorKey="homecare"
        titulo="Calendário Operacional · Home Care"
        subtitulo="Clique em qualquer dia para visualizar RDs previstas, renovações de PAD, calibrações e registrar ciência"
        legenda={[
          { label: "RD Prevista", dotClass: "bg-blue-600" },
          { label: "Renovação PAD", dotClass: "bg-purple-600" },
          { label: "Calibração", dotClass: "bg-rose-500" },
        ]}
        eventos={eventosCalendario}
      />

      {/* Listas recentes em tempo real */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0F2747]">Pacientes recentes</h2>
              <p className="text-xs text-slate-500">Sincronizados em tempo real</p>
            </div>
            <Link to="/homecare/pacientes" className="text-xs font-semibold text-[#8C6D2E] hover:underline">
              Ver todos →
            </Link>
          </div>
          {pacientes.loading ? (
            <p className="py-6 text-center text-xs text-slate-400">Carregando pacientes…</p>
          ) : pacientes.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              Nenhum paciente cadastrado ainda.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {pacientes.items.slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#0F2747]">{p.nome}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {p.convenio || "Particular"} {p.cidade ? `· ${p.cidade}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0F2747]">
                    {STATUS_PACIENTE_LABEL[p.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0F2747]">Planos Assistenciais (PAD)</h2>
              <p className="text-xs text-slate-500">Vigência e complexidade</p>
            </div>
            <Link to="/homecare/pacientes" className="text-xs font-semibold text-[#8C6D2E] hover:underline">
              Ver nos pacientes →
            </Link>
          </div>
          {pads.loading ? (
            <p className="py-6 text-center text-xs text-slate-400">Carregando PADs…</p>
          ) : pads.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              Nenhum PAD cadastrado ainda.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {pads.items.slice(0, 5).map((pad) => (
                <li key={pad.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#0F2747]">
                      {pad.paciente_nome} · {pad.numero || "PAD"}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {COMPLEXIDADE_LABEL[pad.complexidade]} · {moeda(Number(pad.valor_mensal || 0))}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FAF3E0] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#7A5E24]">
                    {STATUS_PAD_LABEL[pad.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
