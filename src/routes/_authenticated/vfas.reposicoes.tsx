import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, PackageCheck, Truck, XCircle } from "lucide-react";
import { Button, Field, Input, Modal } from "@/components/ui-kit";
import { useAuthContext } from "@/lib/auth-store";
import {
  fmtVfasDataHora,
  useVfasReplenishments,
  vfasConfirmarEntregaReposicao,
  vfasRevisarReposicao,
  VFAS_REQ_STATUS_LABEL,
  type VfasReplenishmentRequest,
} from "@/lib/vfas-store";

export const Route = createFileRoute("/_authenticated/vfas/reposicoes")({
  component: VfasReposicoesPage,
});

function VfasReposicoesPage() {
  const { user, perfil } = useAuthContext();
  const reqs = useVfasReplenishments();

  const [statusFiltro, setStatusFiltro] = useState<"todos" | VfasReplenishmentRequest["status"]>("pendente");
  const [entregaModal, setEntregaModal] = useState<VfasReplenishmentRequest | null>(null);
  const [entQtd, setEntQtd] = useState(1);
  const [entLote, setEntLote] = useState("");
  const [entValidade, setEntValidade] = useState("");
  const [salvando, setSalvando] = useState(false);

  const filtrados = useMemo(() => {
    return reqs.items.filter((r) => {
      if (statusFiltro === "todos") return true;
      return r.status === statusFiltro;
    });
  }, [reqs.items, statusFiltro]);

  const aprovar = async (r: VfasReplenishmentRequest, parcial: boolean) => {
    if (!user?.uid) return;
    let qtd = r.requestedQty;
    if (parcial) {
      const resp = window.prompt(
        `Quantidade parcial a aprovar para "${r.productName}" (solicitado: ${r.requestedQty} ${r.unit}):`,
        String(r.requestedQty),
      );
      if (resp === null) return;
      qtd = Number(resp);
      if (!Number.isFinite(qtd) || qtd <= 0) {
        toast.error("Informe uma quantidade válida maior que zero.");
        return;
      }
    }
    try {
      await vfasRevisarReposicao({
        requestId: r.id,
        status: parcial ? "parcial" : "aprovada",
        approvedQty: qtd,
        adminNotes: parcial ? `Aprovado parcialmente (${qtd} ${r.unit}) pelo ADS CONTROL` : "Aprovado pelo ADS CONTROL",
        admUid: user.uid,
      });
      toast.success(`Solicitação ${parcial ? "aprovada parcialmente" : "aprovada"} em tempo real!`);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao aprovar solicitação.");
    }
  };

  const recusar = async (r: VfasReplenishmentRequest) => {
    if (!user?.uid) return;
    const motivo = window.prompt(`Motivo da recusa para "${r.productName}" (${r.wardName}):`);
    if (!motivo || !motivo.trim()) return;
    try {
      await vfasRevisarReposicao({
        requestId: r.id,
        status: "recusada",
        approvedQty: 0,
        adminNotes: motivo.trim(),
        admUid: user.uid,
      });
      toast.info("Solicitação recusada em tempo real.");
    } catch (err) {
      toast.error((err as Error).message || "Erro ao recusar solicitação.");
    }
  };

  const abrirEntrega = (r: VfasReplenishmentRequest) => {
    setEntregaModal(r);
    setEntQtd(r.approvedQty || r.requestedQty);
    setEntLote("");
    setEntValidade("");
  };

  const confirmarEntrega = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entregaModal) return;
    if (!entLote.trim() || entQtd <= 0) {
      toast.error("Informe a quantidade entregue e o número do lote.");
      return;
    }
    setSalvando(true);
    try {
      await vfasConfirmarEntregaReposicao({
        requestId: entregaModal.id,
        deliveredQty: entQtd,
        deliveredLotNumber: entLote,
        deliveredExpiryDate: entValidade,
        deliveredByName: perfil?.nome || "ADM Master",
      });
      toast.success("Entrega confirmada! A enfermaria já vê atualizado no VFAS Control.");
      setEntregaModal(null);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao confirmar entrega.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <Truck className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Solicitações de Reposição · VFAS Control
            </h1>
            <p className="text-xs text-slate-500">
              Aprove, recuse ou confirme entregas — as técnicas veem sua resposta instantaneamente no VFAS
            </p>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs text-xs">
        {(["pendente", "aprovada", "parcial", "entregue", "recusada", "todos"] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFiltro(st)}
            className={`rounded-xl px-3 py-1.5 font-semibold transition ${
              statusFiltro === st
                ? "bg-[#0F2747] text-white"
                : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-[#C8A96A]"
            }`}
          >
            {st === "todos" ? `Todos (${reqs.items.length})` : VFAS_REQ_STATUS_LABEL[st]}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {reqs.loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Carregando solicitações…
          </div>
        ) : filtrados.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Nenhuma solicitação neste status.
          </div>
        ) : (
          filtrados.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs text-xs"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-[#0F2747]">{r.productName}</span>
                  <span className="rounded-full bg-[#0F2747]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#0F2747]">
                    {r.wardName}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      r.priority === "urgente"
                        ? "bg-rose-100 text-rose-700"
                        : r.priority === "alta"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Prioridade: {r.priority}
                  </span>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700">
                    {VFAS_REQ_STATUS_LABEL[r.status]}
                  </span>
                </div>

                <p className="text-slate-600">
                  Solicitado: <strong className="text-[#0F2747]">{r.requestedQty} {r.unit}</strong>
                  {r.approvedQty !== null && (
                    <> · Aprovado: <strong className="text-emerald-700">{r.approvedQty} {r.unit}</strong></>
                  )}
                  {r.deliveredQty !== null && (
                    <> · Entregue: <strong className="text-emerald-800">{r.deliveredQty} {r.unit}</strong> (Lote {r.deliveredLotNumber})</>
                  )}
                </p>
                <p className="text-[11px] text-slate-500">
                  Por <strong>{r.requestedByName}</strong> em {fmtVfasDataHora(r.createdAt)} · Motivo: {r.reason}
                </p>
                {r.adminNotes && (
                  <p className="text-[11px] text-slate-600">
                    <strong>Nota ADM:</strong> {r.adminNotes}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(r.status === "pendente" || r.status === "em_analise") && (
                  <>
                    <button
                      type="button"
                      onClick={() => void aprovar(r, false)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Aprovar
                    </button>
                    <button
                      type="button"
                      onClick={() => void aprovar(r, true)}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      Parcial
                    </button>
                    <button
                      type="button"
                      onClick={() => void recusar(r)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Recusar
                    </button>
                  </>
                )}
                {(r.status === "aprovada" || r.status === "parcial") && (
                  <button
                    type="button"
                    onClick={() => abrirEntrega(r)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2747] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#163661]"
                  >
                    <PackageCheck className="h-3.5 w-3.5 text-[#D8B978]" />
                    Confirmar Entrega
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <Modal
        open={Boolean(entregaModal)}
        onClose={() => setEntregaModal(null)}
        closeOnBackdrop={false}
        title="Confirmar entrega de reposição"
        description={entregaModal ? `${entregaModal.productName} · ${entregaModal.wardName}` : undefined}
        size="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setEntregaModal(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-vfas-entrega" loading={salvando} disabled={salvando}>
              Confirmar entrega
            </Button>
          </>
        }
      >
        <form id="form-vfas-entrega" onSubmit={(e) => void confirmarEntrega(e)} className="space-y-3">
          <Field label="Quantidade entregue *" required>
            <Input
              type="number"
              min={0.01}
              step="any"
              value={entQtd}
              onChange={(e) => setEntQtd(Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Número do Lote *" required>
            <Input
              value={entLote}
              onChange={(e) => setEntLote(e.target.value)}
              placeholder="Ex: LOTE-2026-A"
            />
          </Field>
          <Field label="Validade (opcional)">
            <Input
              type="date"
              value={entValidade}
              onChange={(e) => setEntValidade(e.target.value)}
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
