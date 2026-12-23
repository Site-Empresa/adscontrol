import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, ClipboardCheck, XCircle } from "lucide-react";
import { useAuthContext } from "@/lib/auth-store";
import {
  fmtVfasDataHora,
  useVfasAllPhysicalAudits,
  useVfasWards,
  VFAS_AUDIT_STATUS_LABEL,
  vfasRevisarAuditoriaFisica,
  type VfasPhysicalAudit,
} from "@/lib/vfas-store";

export const Route = createFileRoute("/_authenticated/vfas/auditoria-fisica")({
  component: VfasAuditoriaFisicaPage,
});

function VfasAuditoriaFisicaPage() {
  const { perfil } = useAuthContext();
  const wards = useVfasWards();
  const wardIds = useMemo(() => wards.items.map((w) => w.id), [wards.items]);
  const audits = useVfasAllPhysicalAudits(wardIds);

  const [filtro, setFiltro] = useState<"pending_review" | "todos">("pending_review");

  const filtrados = useMemo(
    () => audits.items.filter((a) => (filtro === "todos" ? true : a.status === "pending_review")),
    [audits.items, filtro],
  );

  const revisar = async (a: VfasPhysicalAudit, status: "approved_adjusted" | "rejected") => {
    const nota = window.prompt(
      status === "approved_adjusted"
        ? `Observação da aprovação/ajuste para "${a.productName}" (${a.wardName}):`
        : `Motivo da rejeição para "${a.productName}" (${a.wardName}):`,
    );
    if (!nota || !nota.trim()) return;
    try {
      await vfasRevisarAuditoriaFisica({
        wardId: a.wardId,
        auditId: a.id,
        status,
        reviewedBy: perfil?.nome || "ADM Master",
        reviewNotes: nota.trim(),
      });
      toast.success(
        status === "approved_adjusted" ? "Divergência aprovada em tempo real!" : "Divergência rejeitada.",
      );
    } catch (err) {
      toast.error((err as Error).message || "Erro ao revisar divergência.");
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
            <ClipboardCheck className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Auditoria Física & Divergências · VFAS Control
            </h1>
            <p className="text-xs text-slate-500">
              Revise contagens físicas realizadas nas 7 enfermarias e aprove ou rejeite divergências
            </p>
          </div>
        </div>

        <div className="flex gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setFiltro("pending_review")}
            className={`rounded-xl px-3.5 py-2 font-bold ${
              filtro === "pending_review"
                ? "bg-[#0F2747] text-white"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            Pendentes ({audits.items.filter((a) => a.status === "pending_review").length})
          </button>
          <button
            type="button"
            onClick={() => setFiltro("todos")}
            className={`rounded-xl px-3.5 py-2 font-bold ${
              filtro === "todos" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            Todas ({audits.items.length})
          </button>
        </div>
      </header>

      <div className="space-y-3">
        {audits.loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Carregando contagens físicas…
          </div>
        ) : filtrados.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Nenhuma auditoria física encontrada neste filtro.
          </div>
        ) : (
          filtrados.map((a) => (
            <div
              key={`${a.wardId}-${a.id}`}
              className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs text-xs"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-[#0F2747]">{a.productName}</span>
                  <span className="rounded-full bg-[#0F2747]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#0F2747]">
                    {a.wardName}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      a.status === "pending_review"
                        ? "bg-amber-100 text-amber-800"
                        : a.status === "approved_adjusted" || a.status === "matched"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {VFAS_AUDIT_STATUS_LABEL[a.status]}
                  </span>
                </div>

                <p className="font-mono text-slate-700">
                  Sistema: <strong>{a.systemQty} {a.unit}</strong> · Físico:{" "}
                  <strong>{a.physicalQty} {a.unit}</strong> · Diferença:{" "}
                  <strong className={a.difference !== 0 ? "text-rose-600" : "text-emerald-700"}>
                    {a.difference > 0 ? `+${a.difference}` : a.difference}
                  </strong>
                  {a.lotNumber ? ` · Lote ${a.lotNumber}` : ""}
                </p>
                <p className="text-[11px] text-slate-500">
                  Conferido por <strong>{a.technicianName}</strong> em {fmtVfasDataHora(a.createdAt)}
                  {a.justification ? ` · Justificativa: ${a.justification}` : ""}
                </p>
                {a.reviewNotes && (
                  <p className="text-[11px] text-slate-600">
                    <strong>Revisão ({a.reviewedBy}):</strong> {a.reviewNotes}
                  </p>
                )}
              </div>

              {a.status === "pending_review" && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void revisar(a, "approved_adjusted")}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Aprovar / Ajustar
                  </button>
                  <button
                    type="button"
                    onClick={() => void revisar(a, "rejected")}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Rejeitar
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
