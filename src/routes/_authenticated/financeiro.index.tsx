import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCorp } from "@/components/corp/corp-context";
import {
  agregar,
  saldo,
  somar,
  vencido,
  valorEmAberto,
  indicadoresFinanceiros,
  periodoMes,
  type ChaveIndicadorFinanceiro,
} from "@/lib/fin-utils";
import { Estado } from "@/components/financeiro/fin-shared";
import { useFinanceiro, hoje, moeda, meta } from "@/components/financeiro/fin-shared-utils";
import { CalendarioFinanceiro } from "@/components/financeiro/calendario-financeiro";

export const Route = createFileRoute("/_authenticated/financeiro/")({
  head: () => meta("Visão Geral · FINANCEIRO"),
  component: Pagina,
});

type PeriodoKey = "mes" | "tri" | "ano";

function calcularPeriodo(chave: PeriodoKey, h: string): { inicio: string; fim: string; rotulo: string } {
  const mesAtual = periodoMes(h);
  if (chave === "mes") return { ...mesAtual, rotulo: "Mês atual" };
  const [y, m] = h.split("-").map(Number);
  if (chave === "tri") {
    const dt = new Date(y, m - 3, 1);
    const inicio = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-01`;
    return { inicio, fim: mesAtual.fim, rotulo: "Último trimestre" };
  }
  return { inicio: `${y}-01-01`, fim: `${y}-12-31`, rotulo: `Ano ${y}` };
}

const MESES_CURTOS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function rotuloMes(ym: string) {
  const [, m] = ym.split("-").map(Number);
  return MESES_CURTOS[(m || 1) - 1] ?? ym;
}

function Pagina() {
  const { empresa } = useCorp();
  const q = useFinanceiro();
  const [periodoKey, setPeriodoKey] = useState<PeriodoKey>("mes");

  const h = hoje();
  const periodo = useMemo(() => calcularPeriodo(periodoKey, h), [periodoKey, h]);
  const ls = q.data?.lancamentos ?? [];
  const contas = q.data?.contas ?? [];
  const categorias = q.data?.categorias ?? [];
  const contrapartes = q.data?.contrapartes ?? [];
  const orcamentos = q.data?.orcamentos ?? [];

  const ind = useMemo(
    () => indicadoresFinanceiros(ls, { inicio: periodo.inicio, fim: periodo.fim, hoje: h }),
    [ls, periodo.inicio, periodo.fim, h],
  );

  const saldoAtual = useMemo(() => saldo(contas, ls, h), [contas, ls, h]);

  const seteDias = useMemo(() => {
    const dt = new Date(h + "T12:00:00");
    dt.setDate(dt.getDate() + 7);
    return dt.toISOString().slice(0, 10);
  }, [h]);

  const vencidosPagar = useMemo(
    () => ls.filter((l) => l.tipo === "pagar" && vencido(l, h)),
    [ls, h],
  );
  const proximos7Pagar = useMemo(
    () =>
      ls.filter(
        (l) =>
          l.tipo === "pagar" &&
          l.status === "aberto" &&
          l.data_vencimento >= h &&
          l.data_vencimento <= seteDias,
      ),
    [ls, h, seteDias],
  );
  const totalAtencao = useMemo(
    () =>
      ind.contas_vencidas_pagar + somar(proximos7Pagar.map(valorEmAberto)),
    [ind.contas_vencidas_pagar, proximos7Pagar],
  );

  // Dados do gráfico Fluxo de Caixa · Últimos 6 meses
  const dadosGrafico = useMemo(() => {
    const seis = new Date(h + "T12:00:00");
    seis.setMonth(seis.getMonth() - 5, 1);
    const serie = agregar(ls, seis.toISOString().slice(0, 10), h, "mes", "caixa");
    let acumulado = 0;
    return serie.map((g) => {
      acumulado += g.receitas - g.despesas;
      return {
        mes: rotuloMes(g.periodo),
        entradas: Number(g.receitas.toFixed(2)),
        saidas: Number(g.despesas.toFixed(2)),
        saldo: Number(acumulado.toFixed(2)),
      };
    });
  }, [ls, h]);

  // Orçamento do mês (Realizado x Previsto por categoria)
  const itensOrcamento = useMemo(() => {
    const [anoAtual, mesAtual] = h.split("-").map(Number);
    const doMes = orcamentos.filter((o) => o.ano === anoAtual && o.mes === mesAtual);
    const lista = doMes.length ? doMes : orcamentos.slice(0, 4);
    return lista.slice(0, 4).map((o) => {
      const cat = categorias.find((c) => c.id === o.categoria_id);
      const previsto = Number(o.valor_previsto || 0);
      const ym = `${o.ano ?? anoAtual}-${String(o.mes ?? mesAtual).padStart(2, "0")}`;
      const realizado = somar(
        ls
          .filter(
            (l) =>
              l.tipo === "pagar" &&
              l.status !== "cancelado" &&
              l.categoria_id === o.categoria_id &&
              String(l.data_competencia || l.data_vencimento).slice(0, 7) === ym,
          )
          .map((l) => Number(l.valor)),
      );
      const pct = previsto > 0 ? Math.min(100, Math.round((realizado / previsto) * 100)) : 0;
      return {
        id: o.id,
        nome: cat?.nome ?? "Categoria",
        previsto,
        realizado,
        pct,
      };
    });
  }, [orcamentos, categorias, ls, h]);

  const pctRecebido =
    ind.receitas_previstas > 0
      ? Math.min(100, Math.round((ind.recebimentos_realizados / ind.receitas_previstas) * 100))
      : 0;
  const pctPago =
    ind.despesas_previstas > 0
      ? Math.min(100, Math.round((ind.pagamentos_realizados / ind.despesas_previstas) * 100))
      : 0;
  const aReceberPeriodo = Math.max(0, ind.receitas_previstas - ind.recebimentos_realizados);
  const aPagarPeriodo = Math.max(0, ind.despesas_previstas - ind.pagamentos_realizados);

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Seletor de Período */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">Visão Geral Financeira</h1>
          <p className="text-xs text-slate-500">
            Consolidado · {empresa.nome_fantasia || empresa.nome} · {periodo.rotulo}
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs shadow-2xs">
          {(
            [
              ["mes", "Mês atual"],
              ["tri", "Trimestre"],
              ["ano", "Ano"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setPeriodoKey(k)}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                periodoKey === k
                  ? "bg-[#0F2747] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#0F2747]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <Estado q={q}>
        <div className="space-y-6">
            {/* FAIXA 1: 6 KPIs COMPACTOS EM 2, 2, 2 (3 colunas × 2 cards) */}
            <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {/* Coluna 1: Saldo Consolidado + Atenção Imediata */}
              <div className="flex flex-col gap-3">
                <Link
                  to="/financeiro/fluxo-caixa"
                  className="relative overflow-hidden rounded-xl bg-[#0F2747] p-3.5 text-white shadow-sm transition hover:-translate-y-[1px] hover:shadow-md"
                >
                  <div className="pointer-events-none absolute -top-5 -right-5 h-20 w-20 rounded-full bg-[#D6B776]/15" />
                  <div className="flex items-center justify-between text-[11px] text-white/75">
                    <span className="font-semibold uppercase tracking-wider">Saldo Consolidado</span>
                    <span className="rounded-full bg-[#D6B776]/20 px-2 py-0.5 text-[10px] font-semibold text-[#D6B776]">
                      {contas.filter((c) => c.ativa).length} conta(s)
                    </span>
                  </div>
                  <div className="mt-1.5 text-xl font-bold tabular-nums tracking-tight">
                    {moeda(saldoAtual)}
                  </div>
                  <div className="mt-1 truncate text-[11px] text-white/60">
                    Saldo até hoje · ver fluxo de caixa →
                  </div>
                </Link>

                <Link
                  to="/financeiro/lancamentos"
                  search={{
                    indicador: "contas_vencidas_pagar" as ChaveIndicadorFinanceiro,
                    inicio: periodo.inicio,
                    fim: periodo.fim,
                  }}
                  className="rounded-xl border border-rose-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-rose-300 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between text-[11px] text-rose-700">
                    <span className="font-semibold uppercase tracking-wider">Atenção Imediata</span>
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                      {vencidosPagar.length} vencido(s)
                    </span>
                  </div>
                  <div className="mt-1.5 text-xl font-bold tabular-nums text-rose-700">
                    {moeda(totalAtencao)}
                  </div>
                  <div className="mt-1 truncate text-[11px] text-slate-500">
                    {vencidosPagar.length} vencido(s) · {proximos7Pagar.length} nos próx. 7 dias
                  </div>
                </Link>
              </div>

              {/* Coluna 2: Entradas Realizadas + Saídas Realizadas */}
              <div className="flex flex-col gap-3">
                <Link
                  to="/financeiro/lancamentos"
                  search={{
                    indicador: "recebimentos_realizados" as ChaveIndicadorFinanceiro,
                    inicio: periodo.inicio,
                    fim: periodo.fim,
                  }}
                  className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold uppercase tracking-wider">Entradas Realizadas</span>
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  </div>
                  <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
                    {moeda(ind.recebimentos_realizados)}
                  </div>
                  <div className="mt-1 truncate text-[11px] text-slate-500">
                    Recebimentos em caixa · {periodo.rotulo.toLowerCase()}
                  </div>
                </Link>

                <Link
                  to="/financeiro/lancamentos"
                  search={{
                    indicador: "pagamentos_realizados" as ChaveIndicadorFinanceiro,
                    inicio: periodo.inicio,
                    fim: periodo.fim,
                  }}
                  className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold uppercase tracking-wider">Saídas Realizadas</span>
                    <span className="h-2 w-2 rounded-full bg-slate-400" />
                  </div>
                  <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
                    {moeda(ind.pagamentos_realizados)}
                  </div>
                  <div className="mt-1 truncate text-[11px] text-slate-500">
                    Resultado caixa:{" "}
                    <strong className={ind.resultado_caixa >= 0 ? "text-emerald-700" : "text-rose-700"}>
                      {moeda(ind.resultado_caixa)}
                    </strong>
                  </div>
                </Link>
              </div>

              {/* Coluna 3: Receitas Previstas + Despesas Previstas */}
              <div className="flex flex-col gap-3">
                <Link
                  to="/financeiro/lancamentos"
                  search={{
                    indicador: "receitas_previstas" as ChaveIndicadorFinanceiro,
                    inicio: periodo.inicio,
                    fim: periodo.fim,
                  }}
                  className="rounded-xl border border-emerald-200/70 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between text-[11px] text-emerald-700">
                    <span className="font-semibold uppercase tracking-wider">Receitas Previstas</span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      Competência
                    </span>
                  </div>
                  <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
                    {moeda(ind.receitas_previstas)}
                  </div>
                  <div className="mt-1 truncate text-[11px] text-slate-500">
                    <strong className="text-emerald-700">{pctRecebido}% recebido</strong> ·{" "}
                    {moeda(aReceberPeriodo)} a receber
                  </div>
                </Link>

                <Link
                  to="/financeiro/lancamentos"
                  search={{
                    indicador: "despesas_previstas" as ChaveIndicadorFinanceiro,
                    inicio: periodo.inicio,
                    fim: periodo.fim,
                  }}
                  className="rounded-xl border border-[#C8A96A]/50 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A] hover:shadow-sm"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#7A5E24]">
                    <span className="font-semibold uppercase tracking-wider">Despesas Previstas</span>
                    <span className="rounded-full bg-[#FAF3E0] px-2 py-0.5 text-[10px] font-semibold text-[#7A5E24]">
                      Competência
                    </span>
                  </div>
                  <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
                    {moeda(ind.despesas_previstas)}
                  </div>
                  <div className="mt-1 truncate text-[11px] text-slate-500">
                    <strong className="text-[#7A5E24]">{pctPago}% pago</strong> ·{" "}
                    {moeda(aPagarPeriodo)} em aberto
                  </div>
                </Link>
              </div>
            </section>

            {/* FAIXA 2: CALENDÁRIO FINANCEIRO COMPLETO (100% LARGURA) */}
            <CalendarioFinanceiro
              empresaId={empresa.id}
              lancamentos={ls}
              contrapartes={contrapartes}
            />

            {/* FAIXA 3: FLUXO DE CAIXA (RECHARTS) + ORÇAMENTO DO MÊS */}
            <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs lg:col-span-2">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0F2747]">
                      Fluxo de Caixa · Últimos 6 meses
                    </h2>
                    <p className="text-xs text-slate-500">
                      Entradas, saídas e evolução da linha de saldo acumulado
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#0F2747]" />
                      Entradas
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-slate-300" />
                      Saídas
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-0.5 w-4 bg-[#C8A96A]" />
                      Saldo
                    </span>
                  </div>
                </div>

                {dadosGrafico.length > 0 ? (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={dadosGrafico} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="mes"
                          tick={{ fill: "#64748B", fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fill: "#64748B", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v: number) =>
                            v >= 1000 || v <= -1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                          }
                        />
                        <Tooltip
                          formatter={(value: number, name: string) => [
                            moeda(Number(value)),
                            name === "entradas"
                              ? "Entradas"
                              : name === "saidas"
                                ? "Saídas"
                                : "Saldo acumulado",
                          ]}
                          contentStyle={{
                            borderRadius: 12,
                            borderColor: "#E2E8F0",
                            fontSize: 12,
                          }}
                        />
                        <Bar dataKey="entradas" fill="#0F2747" radius={[5, 5, 0, 0]} maxBarSize={28} />
                        <Bar dataKey="saidas" fill="#CBD5E1" radius={[5, 5, 0, 0]} maxBarSize={28} />
                        <Line
                          type="monotone"
                          dataKey="saldo"
                          stroke="#C8A96A"
                          strokeWidth={2.5}
                          dot={{ r: 4, fill: "#C8A96A", stroke: "#ffffff", strokeWidth: 2 }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="py-10 text-center text-xs text-slate-400">
                    Sem movimentações realizadas nos últimos 6 meses.
                  </p>
                )}
              </div>

              <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0F2747]">Orçamento do Mês</h2>
                    <p className="text-xs text-slate-500">Realizado × Teto planejado</p>
                  </div>
                  <Link
                    to="/financeiro/orcamentos"
                    className="text-xs font-medium text-[#8C6D2E] hover:underline"
                  >
                    Ver todos →
                  </Link>
                </div>

                {itensOrcamento.length > 0 ? (
                  <div className="space-y-3.5 text-xs">
                    {itensOrcamento.map((it) => {
                      const corBarra =
                        it.pct >= 95
                          ? "bg-rose-500"
                          : it.pct >= 80
                            ? "bg-[#C8A96A]"
                            : "bg-[#0F2747]";
                      return (
                        <div key={it.id}>
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="truncate font-medium text-[#0F2747]">{it.nome}</span>
                            <span className="shrink-0 tabular-nums text-slate-600">
                              {it.pct}% · {moeda(it.realizado)} / {moeda(it.previsto)}
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full transition-all ${corBarra}`}
                              style={{ width: `${it.pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="py-6 text-center text-xs text-slate-400">
                    Nenhum orçamento cadastrado para o mês atual.
                  </p>
                )}
              </div>
            </section>
          </div>
      </Estado>
    </div>
  );
}
