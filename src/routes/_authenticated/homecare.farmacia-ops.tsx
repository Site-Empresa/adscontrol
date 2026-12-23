import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CampoBuscaSelect } from "@/components/ui/campo-busca-select";
import { toast } from "sonner";
import { CheckCircle2, ClipboardList, FileBarChart2, Syringe } from "lucide-react";
import { ExportButtons } from "@/components/export-buttons";
import { hoje } from "@/components/financeiro/fin-shared-utils";
import {
  CATEGORIA_RD_LABEL,
  STATUS_REPOSICAO_LABEL,
  registrarAuditoria,
  saldoDisponivelEstoque,
  useHcCollection,
  type HcEstoqueItem,
  type HcMovEstoque,
  type HcPaciente,
  type HcRd,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/farmacia-ops")({
  component: FarmaciaOpsPage,
});

function FarmaciaOpsPage() {
  const estoque = useHcCollection<HcEstoqueItem>("estoque");
  const movs = useHcCollection<HcMovEstoque>("mov_estoque");
  const pacientes = useHcCollection<HcPaciente>("pacientes");
  const rds = useHcCollection<HcRd>("rds");

  const [aba, setAba] = useState<"dispensacao" | "inventario" | "relatorios">("dispensacao");

  // Dispensação avulsa / OS
  const [estoqueId, setEstoqueId] = useState("");
  const [pacienteId, setPacienteId] = useState("");
  const [qtdDisp, setQtdDisp] = useState("1");
  const [motivoDisp, setMotivoDisp] = useState("Dispensação avulsa / OS");
  const [respDisp, setRespDisp] = useState("");
  const [salvando, setSalvando] = useState(false);

  // Inventário / Contagem física (mapa de id -> qtd contada)
  const [contagens, setContagens] = useState<Record<string, string>>({});

  // Relatório selecionado
  const [tipoRel, setTipoRel] = useState<"lotes" | "rds" | "movs">("lotes");

  const estoqueFefo = useMemo(
    () =>
      [...estoque.items].sort((a, b) =>
        String(a.validade || "9999-12-31").localeCompare(String(b.validade || "9999-12-31")),
      ),
    [estoque.items],
  );

  const registrarDispensacao = async (e: React.FormEvent) => {
    e.preventDefault();
    const item = estoque.items.find((x) => x.id === estoqueId);
    const qtd = Math.max(1, Number(qtdDisp) || 1);
    if (!item) {
      toast.error("Selecione o lote no estoque.");
      return;
    }
    const disp = saldoDisponivelEstoque(item);
    if (qtd > disp) {
      toast.error(`Saldo disponível insuficiente (${disp} ${item.unidade}).`);
      return;
    }
    setSalvando(true);
    try {
      const pac = pacientes.items.find((p) => p.id === pacienteId);
      await estoque.salvar({
        ...item,
        quantidade: Math.max(0, Number(item.quantidade) - qtd),
      });
      await movs.salvar({
        estoque_id: item.id,
        item_nome: item.nome,
        lote: item.lote,
        tipo: "saida",
        quantidade: qtd,
        motivo: motivoDisp.trim() || "Dispensação avulsa",
        paciente_nome: pac?.nome || "Uso interno / OS",
        responsavel: respDisp.trim() || "Farmácia",
      });
      await registrarAuditoria({
        setor: "Farmácia",
        modulo: "Dispensações",
        acao: "Dispensação direta registrada",
        detalhe: `${item.nome} (Lote ${item.lote}) · Qtd: ${qtd} · Paciente: ${pac?.nome || "OS"}`,
      });
      toast.success("Dispensação registrada e estoque atualizado!");
      setQtdDisp("1");
      setEstoqueId("");
    } finally {
      setSalvando(false);
    }
  };

  const aplicarAjusteInventario = async (item: HcEstoqueItem) => {
    const raw = contagens[item.id];
    if (raw === undefined || raw === "") return;
    const contado = Math.max(0, Number(raw));
    const diff = contado - Number(item.quantidade || 0);
    if (diff === 0) {
      toast.info("Saldo contado igual ao saldo do sistema.");
      return;
    }
    await estoque.salvar({ ...item, quantidade: contado });
    await movs.salvar({
      estoque_id: item.id,
      item_nome: item.nome,
      lote: item.lote,
      tipo: "ajuste",
      quantidade: Math.abs(diff),
      motivo: `Ajuste de Inventário (${diff > 0 ? `+${diff}` : diff} · sistema ${item.quantidade} → contado ${contado})`,
      paciente_nome: "Inventário Físico",
      responsavel: "Farmácia",
    });
    await registrarAuditoria({
      setor: "Farmácia",
      modulo: "Inventário / Contagem",
      acao: "Ajuste auditado de estoque",
      detalhe: `${item.nome} (Lote ${item.lote}): ${item.quantidade} → ${contado}`,
    });
    toast.success(`Saldo de ${item.nome} ajustado para ${contado}!`);
    setContagens((prev) => {
      const n = { ...prev };
      delete n[item.id];
      return n;
    });
  };

  const h = hoje();
  const em60Dias = (() => {
    const dt = new Date(h + "T12:00:00");
    dt.setDate(dt.getDate() + 60);
    return dt.toISOString().slice(0, 10);
  })();
  const lotesAlerta = estoqueFefo.filter((e) => !!e.validade && e.validade <= em60Dias);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <Syringe className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Dispensações, Inventário & Relatórios · Farmácia
            </h1>
            <p className="text-xs text-slate-500">
              Saídas avulsas/OS, contagem física com ajuste auditado e relatórios gerenciais em PDF/Excel
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { k: "dispensacao", l: "Dispensações", icon: Syringe },
            { k: "inventario", l: "Inventário / Contagem", icon: ClipboardList },
            { k: "relatorios", l: "Relatórios (PDF/Excel)", icon: FileBarChart2 },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.k}
                type="button"
                onClick={() => setAba(t.k as typeof aba)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold ${
                  aba === t.k ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.l}
              </button>
            );
          })}
        </div>
      </header>

      {aba === "dispensacao" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          <form
            onSubmit={registrarDispensacao}
            className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3 text-xs"
          >
            <h2 className="text-sm font-bold text-[#0F2747]">Registrar Dispensação Direta / OS</h2>
            <div className="block">
              <span className="font-semibold text-slate-700">Item / Lote FEFO *</span>
              <div className="mt-1">
                <CampoBuscaSelect
                  value={estoqueId}
                  onChange={(val) => setEstoqueId(val)}
                  placeholder="Selecionar lote disponível..."
                  searchPlaceholder="Digite produto, lote, GTIN ou validade..."
                  options={estoqueFefo
                    .filter((e) => saldoDisponivelEstoque(e) > 0)
                    .map((e) => ({
                      value: e.id,
                      label: e.nome,
                      sublabel: `Lote ${e.lote || "—"} · Val ${e.validade ? e.validade.split("-").reverse().join("/") : "—"}`,
                      badge: `Disp: ${saldoDisponivelEstoque(e)} ${e.unidade}`,
                      searchText: `${e.codigo_barras || ""} ${e.codigo_interno || ""} ${e.categoria || ""}`,
                    }))}
                />
              </div>
            </div>

            <div className="block">
              <span className="font-semibold text-slate-700">Paciente (opcional)</span>
              <div className="mt-1">
                <CampoBuscaSelect
                  value={pacienteId}
                  onChange={(val) => setPacienteId(val)}
                  placeholder="Uso interno / Ordem de Serviço"
                  searchPlaceholder="Digite o nome do paciente..."
                  options={pacientes.items.map((p) => ({
                    value: p.id,
                    label: p.nome,
                    sublabel: p.convenio ? `Convênio: ${p.convenio}` : undefined,
                  }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-semibold text-slate-700">Quantidade *</span>
                <input
                  type="number"
                  min={1}
                  value={qtdDisp}
                  onChange={(e) => setQtdDisp(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Responsável</span>
                <input
                  value={respDisp}
                  onChange={(e) => setRespDisp(e.target.value)}
                  placeholder="Farmacêutico"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </label>
            </div>

            <label className="block">
              <span className="font-semibold text-slate-700">Motivo / Nº da OS</span>
              <input
                value={motivoDisp}
                onChange={(e) => setMotivoDisp(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>

            <button
              type="submit"
              disabled={salvando}
              className="w-full rounded-xl bg-[#0F2747] py-2.5 font-semibold text-white hover:bg-[#16345C] disabled:opacity-40"
            >
              {salvando ? "Registrando..." : "Confirmar Dispensação"}
            </button>
          </form>

          <div className="lg:col-span-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <h2 className="mb-3 text-sm font-bold text-[#0F2747]">Últimas Dispensações e Saídas</h2>
            {movs.items.filter((m) => m.tipo === "saida").length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">Nenhuma dispensação registrada ainda.</div>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {movs.items
                  .filter((m) => m.tipo === "saida")
                  .slice(0, 12)
                  .map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-2 py-2.5">
                      <div>
                        <strong className="text-[#0F2747]">{m.item_nome}</strong> (Lote {m.lote}) ·{" "}
                        <span className="text-slate-600">{m.paciente_nome}</span>
                        <div className="text-[11px] text-slate-400">{m.motivo} · {m.responsavel}</div>
                      </div>
                      <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-bold text-rose-700">
                        -{m.quantidade}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {aba === "inventario" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          {estoqueFefo.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">Nenhum item no estoque para contagem.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Item / Lote</th>
                  <th className="px-4 py-3 text-center">Saldo Sistema</th>
                  <th className="px-4 py-3 text-center">Reservado (RD)</th>
                  <th className="px-4 py-3 text-center">Qtd. Contada</th>
                  <th className="px-4 py-3 text-right">Ajuste Auditado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {estoqueFefo.map((item) => {
                  const val = contagens[item.id] ?? "";
                  const diff = val !== "" ? Number(val) - Number(item.quantidade || 0) : 0;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0F2747]">{item.nome}</div>
                        <div className="text-[11px] text-slate-400">
                          Lote {item.lote} · Val: {item.validade || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center font-bold">{item.quantidade} {item.unidade}</td>
                      <td className="px-4 py-3 text-center text-amber-700 font-semibold">
                        {item.quantidade_reservada || 0}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="number"
                          min={0}
                          value={val}
                          onChange={(e) => setContagens((prev) => ({ ...prev, [item.id]: e.target.value }))}
                          placeholder={String(item.quantidade)}
                          className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-center font-semibold"
                        />
                        {val !== "" && diff !== 0 && (
                          <div className={`mt-0.5 text-[10px] font-bold ${diff > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                            {diff > 0 ? `+${diff}` : diff}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={val === ""}
                          onClick={() => aplicarAjusteInventario(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0F2747] px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-30"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#D6B776]" />
                          Aplicar ajuste
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {aba === "relatorios" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setTipoRel("lotes")}
                className={`rounded-xl px-3 py-1.5 font-semibold ${
                  tipoRel === "lotes" ? "bg-[#0F2747] text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                Lotes a Vencer (60d · {lotesAlerta.length})
              </button>
              <button
                type="button"
                onClick={() => setTipoRel("rds")}
                className={`rounded-xl px-3 py-1.5 font-semibold ${
                  tipoRel === "rds" ? "bg-[#0F2747] text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                Relatório de RDs ({rds.items.length})
              </button>
              <button
                type="button"
                onClick={() => setTipoRel("movs")}
                className={`rounded-xl px-3 py-1.5 font-semibold ${
                  tipoRel === "movs" ? "bg-[#0F2747] text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                Movimentações ({movs.items.length})
              </button>
            </div>

            {tipoRel === "lotes" && (
              <ExportButtons
                filename="relatorio-farmacia-lotes"
                title="Lotes a Vencer em 60 Dias"
                rows={lotesAlerta}
                cols={[
                  { header: "Item", accessor: (e) => e.nome },
                  { header: "Lote", accessor: (e) => e.lote },
                  { header: "Validade", accessor: (e) => e.validade || "—" },
                  { header: "Saldo Total", accessor: (e) => e.quantidade },
                  { header: "Reservado", accessor: (e) => e.quantidade_reservada || 0 },
                  { header: "Disponível", accessor: (e) => saldoDisponivelEstoque(e) },
                ]}
              />
            )}
            {tipoRel === "rds" && (
              <ExportButtons
                filename="relatorio-farmacia-rds"
                title="Relatório de Reposições Domiciliares (RD)"
                rows={rds.items}
                cols={[
                  { header: "Protocolo", accessor: (r) => r.protocolo },
                  { header: "Paciente", accessor: (r) => r.paciente_nome },
                  { header: "Categoria", accessor: (r) => CATEGORIA_RD_LABEL[r.categoria] },
                  { header: "Status", accessor: (r) => STATUS_REPOSICAO_LABEL[r.status] },
                  { header: "Previsão", accessor: (r) => r.data_prevista || "—" },
                  { header: "Itens", accessor: (r) => (r.itens || []).length },
                ]}
              />
            )}
            {tipoRel === "movs" && (
              <ExportButtons
                filename="relatorio-farmacia-movs"
                title="Histórico de Movimentações da Farmácia"
                rows={movs.items}
                cols={[
                  { header: "Data", accessor: (m) => m.created_at.slice(0, 10) },
                  { header: "Item", accessor: (m) => m.item_nome },
                  { header: "Lote", accessor: (m) => m.lote },
                  { header: "Tipo", accessor: (m) => m.tipo },
                  { header: "Qtd", accessor: (m) => m.quantidade },
                  { header: "Paciente / Motivo", accessor: (m) => `${m.paciente_nome || "—"} · ${m.motivo}` },
                ]}
              />
            )}
          </div>

          <div className="text-xs text-slate-500">
            Use os botões acima para exportar o relatório completo em <strong>PDF</strong> ou <strong>Excel</strong> em tempo real.
          </div>
        </div>
      )}
    </div>
  );
}
