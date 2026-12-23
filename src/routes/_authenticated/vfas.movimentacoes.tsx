import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, TrendingUp } from "lucide-react";
import { ExportButtons } from "@/components/export-buttons";
import { Select } from "@/components/ui-kit";
import {
  fmtVfasDataHora,
  useVfasAllMovements,
  useVfasWards,
  VFAS_MOV_TYPE_LABEL,
  type VfasMovement,
} from "@/lib/vfas-store";

export const Route = createFileRoute("/_authenticated/vfas/movimentacoes")({
  component: VfasMovimentacoesPage,
});

function VfasMovimentacoesPage() {
  const wards = useVfasWards();
  const wardIds = useMemo(() => wards.items.map((w) => w.id), [wards.items]);
  const movements = useVfasAllMovements(wardIds, 50);

  const [wardFiltro, setWardFiltro] = useState("todas");
  const [tipoFiltro, setTipoFiltro] = useState<"todos" | VfasMovement["type"]>("todos");
  const [busca, setBusca] = useState("");

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return movements.items.filter((m) => {
      if (wardFiltro !== "todas" && m.wardId !== wardFiltro) return false;
      if (tipoFiltro !== "todos" && m.type !== tipoFiltro) return false;
      if (!q) return true;
      return `${m.productName} ${m.technicianName} ${m.wardName} ${m.lotNumber} ${m.observation || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [movements.items, wardFiltro, tipoFiltro, busca]);

  const exportRows = useMemo(
    () =>
      filtrados.map((m) => ({
        dataHora: fmtVfasDataHora(m.createdAt),
        enfermaria: m.wardName,
        tipo: VFAS_MOV_TYPE_LABEL[m.type] || m.type,
        produto: m.productName,
        lote: m.lotNumber,
        qtd: `${m.quantity} ${m.unit}`,
        saldo: `${m.previousTotal} -> ${m.newTotal}`,
        tecnico: m.technicianName,
      })),
    [filtrados],
  );

  const exportCols = useMemo(
    () => [
      { header: "Data/Hora", accessor: (r: (typeof exportRows)[number]) => r.dataHora },
      { header: "Enfermaria", accessor: (r: (typeof exportRows)[number]) => r.enfermaria },
      { header: "Tipo", accessor: (r: (typeof exportRows)[number]) => r.tipo },
      { header: "Produto", accessor: (r: (typeof exportRows)[number]) => r.produto },
      { header: "Lote", accessor: (r: (typeof exportRows)[number]) => r.lote },
      { header: "Qtd.", accessor: (r: (typeof exportRows)[number]) => r.qtd },
      { header: "Saldo", accessor: (r: (typeof exportRows)[number]) => r.saldo },
      { header: "Técnico", accessor: (r: (typeof exportRows)[number]) => r.tecnico },
    ],
    [],
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <TrendingUp className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Movimentações ao Vivo · VFAS Control
            </h1>
            <p className="text-xs text-slate-500">
              Cada consumo, entrada, ajuste, transferência ou descarte feito pelas técnicas aparece aqui em tempo real
            </p>
          </div>
        </div>

        <ExportButtons
          rows={exportRows}
          cols={exportCols}
          filename="vfas-movimentacoes"
          title="Movimentações — VFAS Control"
        />
      </header>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar produto, técnica, lote ou observação…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-8 text-xs outline-none focus:border-[#C8A96A] focus:bg-white"
          />
        </div>
        <Select value={wardFiltro} onChange={(e) => setWardFiltro(e.target.value)}>
          <option value="todas">Todas as enfermarias</option>
          {wards.items.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </Select>
        <Select value={tipoFiltro} onChange={(e) => setTipoFiltro(e.target.value as typeof tipoFiltro)}>
          <option value="todos">Todos os tipos</option>
          {(Object.keys(VFAS_MOV_TYPE_LABEL) as VfasMovement["type"][]).map((k) => (
            <option key={k} value={k}>
              {VFAS_MOV_TYPE_LABEL[k]}
            </option>
          ))}
        </Select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        {movements.loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando movimentações ao vivo…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Data / Hora</th>
                  <th className="px-3 py-3">Enfermaria</th>
                  <th className="px-3 py-3">Tipo</th>
                  <th className="px-3 py-3">Produto / Lote</th>
                  <th className="px-3 py-3 text-right">Qtd.</th>
                  <th className="px-3 py-3 text-right">Saldo</th>
                  <th className="px-4 py-3">Técnico / Obs.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((m) => (
                  <tr key={`${m.wardId}-${m.id}`} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {fmtVfasDataHora(m.createdAt)}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#0F2747]">{m.wardName}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          m.type === "consumo"
                            ? "bg-amber-100 text-amber-800"
                            : m.type === "entrada" || m.type === "transferencia_entrada"
                              ? "bg-emerald-100 text-emerald-800"
                              : m.type === "perda" || m.type === "descarte"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {VFAS_MOV_TYPE_LABEL[m.type] || m.type}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#0F2747]">{m.productName}</p>
                      <p className="font-mono text-[10.5px] text-slate-400">Lote {m.lotNumber}</p>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-[#0F2747]">
                      {m.quantity} {m.unit}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-500">
                      {m.previousTotal} → <strong className="text-[#0F2747]">{m.newTotal}</strong>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-slate-700">{m.technicianName}</p>
                      {m.observation && (
                        <p className="text-[10.5px] text-slate-500 line-clamp-1">{m.observation}</p>
                      )}
                    </td>
                  </tr>
                ))}
                {filtrados.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      Nenhuma movimentação encontrada neste filtro.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
