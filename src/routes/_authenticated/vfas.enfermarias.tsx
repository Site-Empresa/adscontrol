import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowRightLeft, Boxes, CheckCircle2, Clock, MinusCircle, PlusCircle, Search } from "lucide-react";
import { ExportButtons } from "@/components/export-buttons";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { useAuthContext } from "@/lib/auth-store";
import {
  diasParaVencer,
  fmtVfasData,
  useVfasWardLots,
  useVfasWardProducts,
  useVfasWards,
  vfasLancarEntradaLote,
  vfasLancarSaidaAdm,
  vfasTransferirEntreEnfermarias,
  type VfasWardProduct,
} from "@/lib/vfas-store";

export const Route = createFileRoute("/_authenticated/vfas/enfermarias")({
  component: VfasEnfermariasPage,
});

function VfasEnfermariasPage() {
  const { user, perfil } = useAuthContext();
  const wards = useVfasWards();
  const [wardId, setWardId] = useState<string | null>(null);
  const [aba, setAba] = useState<"produtos" | "lotes">("produtos");
  const [busca, setBusca] = useState("");
  const [soBaixo, setSoBaixo] = useState(false);

  // Modais de operação ADM
  const [modalEntrada, setModalEntrada] = useState<VfasWardProduct | null>(null);
  const [entLote, setEntLote] = useState("");
  const [entVal, setEntVal] = useState("");
  const [entQtd, setEntQtd] = useState(1);
  const [entObs, setEntObs] = useState("");

  const [modalSaida, setModalSaida] = useState<VfasWardProduct | null>(null);
  const [saiLotId, setSaiLotId] = useState("");
  const [saiTipo, setSaiTipo] = useState<"ajuste" | "descarte" | "perda">("ajuste");
  const [saiQtd, setSaiQtd] = useState(1);
  const [saiObs, setSaiObs] = useState("");

  const [modalTransf, setModalTransf] = useState<VfasWardProduct | null>(null);
  const [trLotId, setTrLotId] = useState("");
  const [trDestWardId, setTrDestWardId] = useState("");
  const [trQtd, setTrQtd] = useState(1);
  const [trObs, setTrObs] = useState("");

  const [salvandoOp, setSalvandoOp] = useState(false);

  useEffect(() => {
    if (!wardId && wards.items.length > 0) {
      setWardId(wards.items[0].id);
    }
  }, [wardId, wards.items]);

  const wardAtiva = wards.items.find((w) => w.id === wardId) || null;
  const products = useVfasWardProducts(wardId);
  const lots = useVfasWardLots(wardId);

  const lotesDoProduto = (catalogProductId: string) =>
    lots.items.filter((l) => l.catalogProductId === catalogProductId && l.status === "active" && l.totalQty > 0);

  const produtosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return products.items.filter((p) => {
      if (p.archivedFromActiveList) return false;
      if (soBaixo && p.totalQty > p.minStock) return false;
      if (!q) return true;
      return `${p.productName} ${p.internalCode || ""} ${p.categoryName || ""}`.toLowerCase().includes(q);
    });
  }, [products.items, busca, soBaixo]);

  const lotesFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return lots.items.filter((l) => {
      if (l.status !== "active" && l.totalQty <= 0) return false;
      if (!q) return true;
      return `${l.productName} ${l.lotNumber} ${l.expiryDate}`.toLowerCase().includes(q);
    });
  }, [lots.items, busca]);

  const abrirEntrada = (p: VfasWardProduct) => {
    setModalEntrada(p);
    setEntLote("");
    setEntVal("");
    setEntQtd(1);
    setEntObs("");
  };

  const abrirSaida = (p: VfasWardProduct) => {
    const lts = lotesDoProduto(p.catalogProductId);
    if (lts.length === 0) {
      toast.warning("Nenhum lote ativo com saldo disponível para este produto.");
      return;
    }
    setModalSaida(p);
    setSaiLotId(lts[0].id);
    setSaiTipo("ajuste");
    setSaiQtd(1);
    setSaiObs("");
  };

  const abrirTransf = (p: VfasWardProduct) => {
    const lts = lotesDoProduto(p.catalogProductId).filter((l) => l.closedQty > 0);
    if (lts.length === 0) {
      toast.warning("Nenhum lote com saldo fechado disponível para transferência.");
      return;
    }
    const outra = wards.items.find((w) => w.id !== wardId);
    setModalTransf(p);
    setTrLotId(lts[0].id);
    setTrDestWardId(outra?.id || "");
    setTrQtd(1);
    setTrObs("");
  };

  const confirmarEntrada = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wardAtiva || !modalEntrada || !user?.uid) return;
    setSalvandoOp(true);
    try {
      await vfasLancarEntradaLote({
        ward: wardAtiva,
        product: modalEntrada,
        lotNumber: entLote,
        expiryDate: entVal,
        quantity: entQtd,
        observation: entObs,
        admUid: user.uid,
        admName: perfil?.nome || "ADM Master",
      });
      toast.success(`Entrada de ${entQtd} ${modalEntrada.unit} registrada em tempo real!`);
      setModalEntrada(null);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao lançar entrada.");
    } finally {
      setSalvandoOp(false);
    }
  };

  const confirmarSaida = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wardAtiva || !modalSaida || !user?.uid) return;
    const lot = lots.items.find((l) => l.id === saiLotId);
    if (!lot) return;
    setSalvandoOp(true);
    try {
      await vfasLancarSaidaAdm({
        ward: wardAtiva,
        product: modalSaida,
        lot,
        type: saiTipo,
        quantity: saiQtd,
        observation: saiObs,
        admUid: user.uid,
        admName: perfil?.nome || "ADM Master",
      });
      toast.success("Movimentação registrada e sincronizada em tempo real!");
      setModalSaida(null);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao registrar movimentação.");
    } finally {
      setSalvandoOp(false);
    }
  };

  const confirmarTransf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wardAtiva || !modalTransf || !user?.uid) return;
    const lot = lots.items.find((l) => l.id === trLotId);
    const destWard = wards.items.find((w) => w.id === trDestWardId);
    if (!lot || !destWard) {
      toast.error("Selecione o lote e a enfermaria de destino.");
      return;
    }
    setSalvandoOp(true);
    try {
      await vfasTransferirEntreEnfermarias({
        sourceWard: wardAtiva,
        destWard,
        product: modalTransf,
        lot,
        quantity: trQtd,
        observation: trObs,
        admUid: user.uid,
        admName: perfil?.nome || "ADM Master",
      });
      toast.success(`Transferência de ${trQtd} ${modalTransf.unit} para ${destWard.name} concluída!`);
      setModalTransf(null);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao transferir estoque.");
    } finally {
      setSalvandoOp(false);
    }
  };

  const exportRows = useMemo(
    () =>
      produtosFiltrados.map((p) => ({
        produto: p.productName,
        categoria: p.categoryName || "—",
        fechado: p.closedQty,
        aberto: p.openedQty,
        total: p.totalQty,
        minimo: p.minStock,
        unidade: p.unit,
      })),
    [produtosFiltrados],
  );

  const exportCols = useMemo(
    () => [
      { header: "Produto", accessor: (r: (typeof exportRows)[number]) => r.produto },
      { header: "Categoria", accessor: (r: (typeof exportRows)[number]) => r.categoria },
      { header: "Fechado", accessor: (r: (typeof exportRows)[number]) => r.fechado },
      { header: "Aberto", accessor: (r: (typeof exportRows)[number]) => r.aberto },
      { header: "Total", accessor: (r: (typeof exportRows)[number]) => `${r.total} ${r.unidade}` },
      { header: "Mínimo", accessor: (r: (typeof exportRows)[number]) => r.minimo },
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
            <Boxes className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Enfermarias & Estoque · VFAS Control
            </h1>
            <p className="text-xs text-slate-500">
              Saldos ao vivo, entrada de lotes, ajustes, descartes e transferências entre enfermarias
            </p>
          </div>
        </div>

        {wardAtiva && (
          <ExportButtons
            rows={exportRows}
            cols={exportCols}
            filename={`vfas-estoque-${wardAtiva.id}`}
            title={`Estoque VFAS — ${wardAtiva.name}`}
          />
        )}
      </header>

      {/* Seletor de Enfermarias */}
      <div className="flex flex-wrap gap-2">
        {wards.items.map((w) => {
          const ativa = w.id === wardId;
          const plantao = Boolean(w.activeShiftId);
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => setWardId(w.id)}
              className={`rounded-xl border px-3.5 py-2 text-left text-xs transition ${
                ativa
                  ? "border-[#0F2747] bg-[#0F2747] text-white shadow-sm"
                  : "border-slate-200 bg-white text-[#0F2747] hover:border-[#C8A96A]"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[10px] font-bold opacity-75">{w.code || w.id}</span>
                <span
                  className={`h-2 w-2 rounded-full ${plantao ? "bg-emerald-400" : "bg-slate-400"}`}
                  title={plantao ? "Plantão aberto" : "Sem plantão"}
                />
              </div>
              <p className="font-bold">{w.name}</p>
            </button>
          );
        })}
      </div>

      {/* Banner do Plantão */}
      {wardAtiva && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5 text-white shadow-sm"
          style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 70%, #153560 100%)" }}
        >
          <div>
            <p className="text-sm font-extrabold">{wardAtiva.name}</p>
            <p className="text-[11px] text-white/75">
              {wardAtiva.activeShiftSummary
                ? `Plantão aberto: ${wardAtiva.activeShiftSummary.shiftName} · Responsável: ${wardAtiva.activeShiftSummary.openedByTechName}`
                : "Nenhum plantão aberto no momento"}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${
              wardAtiva.activeShiftId
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                : "bg-white/10 text-white/75"
            }`}
          >
            {wardAtiva.activeShiftId ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" /> Em plantão
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5" /> Aguardando plantão
              </>
            )}
          </span>
        </div>
      )}

      {/* Filtros + Abas */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAba("produtos")}
            className={`rounded-xl px-3.5 py-2 font-bold ${
              aba === "produtos" ? "bg-[#0F2747] text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Produtos ({produtosFiltrados.length})
          </button>
          <button
            type="button"
            onClick={() => setAba("lotes")}
            className={`rounded-xl px-3.5 py-2 font-bold ${
              aba === "lotes" ? "bg-[#0F2747] text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Lotes & Validades ({lotesFiltrados.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {aba === "produtos" && (
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={soBaixo}
                onChange={(e) => setSoBaixo(e.target.checked)}
                className="rounded"
              />
              Apenas estoque baixo/zerado
            </label>
          )}
          <div className="relative w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar produto, categoria ou lote…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[#C8A96A] focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Tabela */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        {aba === "produtos" ? (
          products.loading ? (
            <p className="p-8 text-center text-xs text-slate-400">Carregando estoque da enfermaria…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Produto</th>
                    <th className="px-3 py-3 text-right">Fechado</th>
                    <th className="px-3 py-3 text-right">Aberto</th>
                    <th className="px-3 py-3 text-right">Total</th>
                    <th className="px-3 py-3 text-right">Mín.</th>
                    <th className="px-4 py-3 text-right">Operações ADM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {produtosFiltrados.map((p) => {
                    const zerado = p.totalQty <= 0;
                    const baixo = !zerado && p.totalQty <= p.minStock;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <p className="font-semibold text-[#0F2747]">{p.productName}</p>
                          <p className="text-[10.5px] text-slate-400">
                            {p.categoryName || "—"}
                            {p.internalCode ? ` · ${p.internalCode}` : ""}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">{p.closedQty}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{p.openedQty}</td>
                        <td className="px-3 py-2.5 text-right">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-extrabold ${
                              zerado
                                ? "bg-rose-100 text-rose-700"
                                : baixo
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {p.totalQty} {p.unit}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-500">{p.minStock}</td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => abrirEntrada(p)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[10.5px] font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              <PlusCircle className="h-3 w-3" />
                              Entrada
                            </button>
                            <button
                              type="button"
                              onClick={() => abrirSaida(p)}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-1 text-[10.5px] font-bold text-amber-800 hover:bg-amber-100"
                            >
                              <MinusCircle className="h-3 w-3" />
                              Ajuste
                            </button>
                            <button
                              type="button"
                              onClick={() => abrirTransf(p)}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 border border-slate-200 px-2 py-1 text-[10.5px] font-bold text-[#0F2747] hover:border-[#C8A96A]"
                            >
                              <ArrowRightLeft className="h-3 w-3" />
                              Transferir
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {produtosFiltrados.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        Nenhum produto encontrado nesta enfermaria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )
        ) : lots.loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando lotes…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Produto</th>
                  <th className="px-3 py-3">Lote</th>
                  <th className="px-3 py-3">Validade</th>
                  <th className="px-3 py-3 text-right">Fechado</th>
                  <th className="px-3 py-3 text-right">Aberto</th>
                  <th className="px-4 py-3 text-right">Saldo Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lotesFiltrados.map((l) => {
                  const dias = diasParaVencer(l.expiryDate);
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-semibold text-[#0F2747]">{l.productName}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-600">{l.lotNumber}</td>
                      <td className="px-3 py-2.5 font-mono">
                        <span
                          className={
                            dias !== null && dias <= 0
                              ? "font-bold text-rose-600"
                              : dias !== null && dias <= 30
                                ? "font-bold text-amber-700"
                                : "text-slate-600"
                          }
                        >
                          {fmtVfasData(l.expiryDate)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono">{l.closedQty}</td>
                      <td className="px-3 py-2.5 text-right font-mono">{l.openedQty}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-[#0F2747]">
                        {l.totalQty} {l.unit}
                      </td>
                    </tr>
                  );
                })}
                {lotesFiltrados.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Nenhum lote ativo encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Entrada de Lote */}
      <Modal
        open={Boolean(modalEntrada)}
        onClose={() => setModalEntrada(null)}
        closeOnBackdrop={false}
        title="Lançar Entrada de Lote"
        description={modalEntrada && wardAtiva ? `${modalEntrada.productName} · ${wardAtiva.name}` : undefined}
        size="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setModalEntrada(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-vfas-entrada" loading={salvandoOp} disabled={salvandoOp}>
              Confirmar entrada
            </Button>
          </>
        }
      >
        <form id="form-vfas-entrada" onSubmit={(e) => void confirmarEntrada(e)} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Quantidade *" required>
              <Input type="number" min={0.01} step="any" value={entQtd} onChange={(e) => setEntQtd(Number(e.target.value) || 0)} />
            </Field>
            <Field label="Número do Lote">
              <Input value={entLote} onChange={(e) => setEntLote(e.target.value)} placeholder="Ex: LOTE-2026-01" />
            </Field>
          </div>
          <Field label="Data de Validade (opcional)">
            <Input type="date" value={entVal} onChange={(e) => setEntVal(e.target.value)} />
          </Field>
          <Field label="Observação">
            <Input value={entObs} onChange={(e) => setEntObs(e.target.value)} placeholder="Ex: Reposição central, NF..." />
          </Field>
        </form>
      </Modal>

      {/* Modal Ajuste / Descarte / Perda */}
      <Modal
        open={Boolean(modalSaida)}
        onClose={() => setModalSaida(null)}
        closeOnBackdrop={false}
        title="Ajuste / Descarte / Perda"
        description={modalSaida && wardAtiva ? `${modalSaida.productName} · ${wardAtiva.name}` : undefined}
        size="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setModalSaida(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-vfas-saida" loading={salvandoOp} disabled={salvandoOp}>
              Confirmar movimentação
            </Button>
          </>
        }
      >
        <form id="form-vfas-saida" onSubmit={(e) => void confirmarSaida(e)} className="space-y-3">
          <Field label="Lote *">
            <Select value={saiLotId} onChange={(e) => setSaiLotId(e.target.value)}>
              {(modalSaida ? lotesDoProduto(modalSaida.catalogProductId) : []).map((l) => (
                <option key={l.id} value={l.id}>
                  Lote {l.lotNumber} · Val. {fmtVfasData(l.expiryDate)} (Saldo: {l.totalQty} {l.unit})
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tipo *">
              <Select value={saiTipo} onChange={(e) => setSaiTipo(e.target.value as typeof saiTipo)}>
                <option value="ajuste">Ajuste de Estoque</option>
                <option value="descarte">Descarte (Vencido / Avariado)</option>
                <option value="perda">Perda / Quebra</option>
              </Select>
            </Field>
            <Field label="Quantidade *" required>
              <Input type="number" min={0.01} step="any" value={saiQtd} onChange={(e) => setSaiQtd(Number(e.target.value) || 0)} />
            </Field>
          </div>
          <Field label="Justificativa obrigatória *" required>
            <Input value={saiObs} onChange={(e) => setSaiObs(e.target.value)} placeholder="Informe o motivo..." />
          </Field>
        </form>
      </Modal>

      {/* Modal Transferência entre Enfermarias */}
      <Modal
        open={Boolean(modalTransf)}
        onClose={() => setModalTransf(null)}
        closeOnBackdrop={false}
        title="Transferir entre Enfermarias"
        description={modalTransf && wardAtiva ? `Origem: ${wardAtiva.name} · ${modalTransf.productName}` : undefined}
        size="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setModalTransf(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-vfas-transf" loading={salvandoOp} disabled={salvandoOp}>
              Confirmar transferência
            </Button>
          </>
        }
      >
        <form id="form-vfas-transf" onSubmit={(e) => void confirmarTransf(e)} className="space-y-3">
          <Field label="Lote (saldo fechado) *">
            <Select value={trLotId} onChange={(e) => setTrLotId(e.target.value)}>
              {(modalTransf ? lotesDoProduto(modalTransf.catalogProductId).filter((l) => l.closedQty > 0) : []).map((l) => (
                <option key={l.id} value={l.id}>
                  Lote {l.lotNumber} · Val. {fmtVfasData(l.expiryDate)} (Fechado: {l.closedQty} {l.unit})
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Enfermaria de Destino *">
              <Select value={trDestWardId} onChange={(e) => setTrDestWardId(e.target.value)}>
                {wards.items
                  .filter((w) => w.id !== wardId)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Quantidade *" required>
              <Input type="number" min={0.01} step="any" value={trQtd} onChange={(e) => setTrQtd(Number(e.target.value) || 0)} />
            </Field>
          </div>
          <Field label="Observação">
            <Input value={trObs} onChange={(e) => setTrObs(e.target.value)} placeholder="Motivo da transferência..." />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
