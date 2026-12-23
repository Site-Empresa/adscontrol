import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FileSpreadsheet } from "lucide-react";
import { ExportButtons } from "@/components/export-buttons";
import { Field, Input, Select } from "@/components/ui-kit";
import {
  diasParaVencer,
  fmtVfasData,
  useVfasAllMovements,
  useVfasAllWardLots,
  useVfasAllWardProducts,
  useVfasWards,
  vfasTsToMs,
} from "@/lib/vfas-store";

export const Route = createFileRoute("/_authenticated/vfas/relatorios")({
  component: VfasRelatoriosPage,
});

type TipoRel = "consumo" | "estoque" | "criticos" | "validades";

function VfasRelatoriosPage() {
  const wards = useVfasWards();
  const wardIds = useMemo(() => wards.items.map((w) => w.id), [wards.items]);
  const wardMap = useMemo(() => new Map(wards.items.map((w) => [w.id, w.name])), [wards.items]);

  const allProducts = useVfasAllWardProducts(wardIds);
  const allLots = useVfasAllWardLots(wardIds);
  const allMovs = useVfasAllMovements(wardIds, 100);

  const [tipo, setTipo] = useState<TipoRel>("consumo");
  const [wardFiltro, setWardFiltro] = useState("todas");
  const [dataIni, setDataIni] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [dataFim, setDataFim] = useState(() => new Date().toISOString().slice(0, 10));

  // 1. Consumo agrupado por enfermaria + produto no período
  const rowsConsumo = useMemo(() => {
    const iniMs = dataIni ? Date.parse(`${dataIni}T00:00:00`) : 0;
    const fimMs = dataFim ? Date.parse(`${dataFim}T23:59:59`) : Number.MAX_SAFE_INTEGER;
    const mapa = new Map<string, { enfermaria: string; produto: string; unidade: string; qtd: number; lancamentos: number }>();

    for (const m of allMovs.items) {
      if (m.type !== "consumo" || m.isReversed) continue;
      if (wardFiltro !== "todas" && m.wardId !== wardFiltro) continue;
      const ms = vfasTsToMs(m.createdAt);
      if (ms < iniMs || ms > fimMs) continue;
      const k = `${m.wardId}::${m.catalogProductId}`;
      const atual = mapa.get(k) || {
        enfermaria: m.wardName,
        produto: m.productName,
        unidade: m.unit,
        qtd: 0,
        lancamentos: 0,
      };
      atual.qtd += Number(m.quantity || 0);
      atual.lancamentos += 1;
      mapa.set(k, atual);
    }
    return Array.from(mapa.values()).sort((a, b) => b.qtd - a.qtd);
  }, [allMovs.items, wardFiltro, dataIni, dataFim]);

  // 2. Posição atual de estoque
  const rowsEstoque = useMemo(() => {
    return allProducts.items
      .filter((p) => !p.archivedFromActiveList && p.active && (wardFiltro === "todas" || p.wardId === wardFiltro))
      .map((p) => ({
        enfermaria: wardMap.get(p.wardId) || p.wardId,
        produto: p.productName,
        fechado: p.closedQty,
        aberto: p.openedQty,
        total: p.totalQty,
        minimo: p.minStock,
        unidade: p.unit,
      }))
      .sort((a, b) => a.enfermaria.localeCompare(b.enfermaria) || a.produto.localeCompare(b.produto));
  }, [allProducts.items, wardFiltro, wardMap]);

  // 3. Itens críticos / zerados
  const rowsCriticos = useMemo(
    () => rowsEstoque.filter((r) => r.total <= r.minimo).sort((a, b) => a.total - b.total),
    [rowsEstoque],
  );

  // 4. Lotes e validades
  const rowsValidades = useMemo(() => {
    return allLots.items
      .filter((l) => l.status === "active" && l.totalQty > 0 && (wardFiltro === "todas" || l.wardId === wardFiltro))
      .map((l) => {
        const dias = diasParaVencer(l.expiryDate);
        return {
          enfermaria: wardMap.get(l.wardId) || l.wardId,
          produto: l.productName,
          lote: l.lotNumber,
          validade: fmtVfasData(l.expiryDate),
          dias: dias === null ? 99999 : dias,
          diasLabel: dias === null ? "Sem validade" : dias <= 0 ? `Vencido (${dias}d)` : `${dias} dia(s)`,
          saldo: `${l.totalQty} ${l.unit}`,
        };
      })
      .sort((a, b) => a.dias - b.dias);
  }, [allLots.items, wardFiltro, wardMap]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <FileSpreadsheet className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Relatórios Gerenciais · VFAS Control
            </h1>
            <p className="text-xs text-slate-500">
              Exporte consumo, posição de estoque, itens críticos e validades em PDF ou Excel (.xlsx)
            </p>
          </div>
        </div>

        {tipo === "consumo" && (
          <ExportButtons
            rows={rowsConsumo}
            cols={[
              { header: "Enfermaria", accessor: (r) => r.enfermaria },
              { header: "Produto", accessor: (r) => r.produto },
              { header: "Qtd. Consumida", accessor: (r) => `${r.qtd} ${r.unidade}` },
              { header: "Lançamentos", accessor: (r) => r.lancamentos },
            ]}
            filename={`vfas-consumo-${dataIni}-a-${dataFim}`}
            title={`Relatório de Consumo VFAS (${fmtVfasData(dataIni)} a ${fmtVfasData(dataFim)})`}
          />
        )}
        {(tipo === "estoque" || tipo === "criticos") && (
          <ExportButtons
            rows={tipo === "estoque" ? rowsEstoque : rowsCriticos}
            cols={[
              { header: "Enfermaria", accessor: (r) => r.enfermaria },
              { header: "Produto", accessor: (r) => r.produto },
              { header: "Fechado", accessor: (r) => r.fechado },
              { header: "Aberto", accessor: (r) => r.aberto },
              { header: "Total", accessor: (r) => `${r.total} ${r.unidade}` },
              { header: "Mínimo", accessor: (r) => r.minimo },
            ]}
            filename={tipo === "estoque" ? "vfas-posicao-estoque" : "vfas-estoque-critico"}
            title={tipo === "estoque" ? "Posição de Estoque — VFAS Control" : "Itens Críticos e Zerados — VFAS Control"}
          />
        )}
        {tipo === "validades" && (
          <ExportButtons
            rows={rowsValidades}
            cols={[
              { header: "Enfermaria", accessor: (r) => r.enfermaria },
              { header: "Produto", accessor: (r) => r.produto },
              { header: "Lote", accessor: (r) => r.lote },
              { header: "Validade", accessor: (r) => r.validade },
              { header: "Situação", accessor: (r) => r.diasLabel },
              { header: "Saldo", accessor: (r) => r.saldo },
            ]}
            filename="vfas-validades-lotes"
            title="Relatório de Validades e Lotes — VFAS Control"
          />
        )}
      </header>

      {/* Seletor de Relatório + Filtros */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { k: "consumo", l: `Consumo no Período (${rowsConsumo.length})` },
              { k: "estoque", l: `Posição de Estoque (${rowsEstoque.length})` },
              { k: "criticos", l: `Críticos / Zerados (${rowsCriticos.length})` },
              { k: "validades", l: `Lotes & Validades (${rowsValidades.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.k}
              type="button"
              onClick={() => setTipo(t.k)}
              className={`rounded-xl px-3.5 py-2 font-bold transition ${
                tipo === t.k ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              {t.l}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Enfermaria">
            <Select value={wardFiltro} onChange={(e) => setWardFiltro(e.target.value)}>
              <option value="todas">Todas as enfermarias</option>
              {wards.items.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </Select>
          </Field>
          {tipo === "consumo" && (
            <>
              <Field label="Data início">
                <Input type="date" value={dataIni} onChange={(e) => setDataIni(e.target.value)} />
              </Field>
              <Field label="Data fim">
                <Input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
              </Field>
            </>
          )}
        </div>
      </div>

      {/* Tabela do Relatório */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          {tipo === "consumo" && (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Enfermaria</th>
                  <th className="px-3 py-3">Produto</th>
                  <th className="px-3 py-3 text-right">Qtd. Consumida</th>
                  <th className="px-4 py-3 text-right">Lançamentos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rowsConsumo.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-semibold text-[#0F2747]">{r.enfermaria}</td>
                    <td className="px-3 py-2.5">{r.produto}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-[#0F2747]">
                      {r.qtd} {r.unidade}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-500">{r.lancamentos}</td>
                  </tr>
                ))}
                {rowsConsumo.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400">
                      Nenhum consumo registrado neste período.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {(tipo === "estoque" || tipo === "criticos") && (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Enfermaria</th>
                  <th className="px-3 py-3">Produto</th>
                  <th className="px-3 py-3 text-right">Fechado</th>
                  <th className="px-3 py-3 text-right">Aberto</th>
                  <th className="px-3 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Mínimo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(tipo === "estoque" ? rowsEstoque : rowsCriticos).map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-semibold text-[#0F2747]">{r.enfermaria}</td>
                    <td className="px-3 py-2.5">{r.produto}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{r.fechado}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{r.aberto}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-[#0F2747]">
                      {r.total} {r.unidade}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-500">{r.minimo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tipo === "validades" && (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Enfermaria</th>
                  <th className="px-3 py-3">Produto</th>
                  <th className="px-3 py-3">Lote</th>
                  <th className="px-3 py-3">Validade</th>
                  <th className="px-3 py-3">Situação</th>
                  <th className="px-4 py-3 text-right">Saldo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rowsValidades.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-semibold text-[#0F2747]">{r.enfermaria}</td>
                    <td className="px-3 py-2.5">{r.produto}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">{r.lote}</td>
                    <td className="px-3 py-2.5 font-mono">{r.validade}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                          r.dias <= 0
                            ? "bg-rose-100 text-rose-700"
                            : r.dias <= 30
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {r.diasLabel}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-[#0F2747]">{r.saldo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
