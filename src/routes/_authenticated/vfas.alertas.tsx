import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { useAuthContext } from "@/lib/auth-store";
import { fmtVfasDataHora, useVfasAlerts, vfasDarCienciaAlerta } from "@/lib/vfas-store";

export const Route = createFileRoute("/_authenticated/vfas/alertas")({
  component: VfasAlertasPage,
});

function VfasAlertasPage() {
  const { perfil } = useAuthContext();
  const alerts = useVfasAlerts();
  const [filtro, setFiltro] = useState<"abertos" | "todos">("abertos");

  const filtrados = useMemo(
    () => alerts.items.filter((a) => (filtro === "abertos" ? !a.acknowledged : true)),
    [alerts.items, filtro],
  );

  const darCiencia = async (id: string) => {
    try {
      await vfasDarCienciaAlerta(id, perfil?.nome || "ADM Master");
      toast.success("Ciência registrada em tempo real!");
    } catch (err) {
      toast.error((err as Error).message || "Erro ao registrar ciência.");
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
            <ShieldAlert className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Alertas & Validades · VFAS Control
            </h1>
            <p className="text-xs text-slate-500">
              Estoque baixo/zerado, vencimentos próximos e divergências das 7 enfermarias em tempo real
            </p>
          </div>
        </div>

        <div className="flex gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setFiltro("abertos")}
            className={`rounded-xl px-3.5 py-2 font-bold ${
              filtro === "abertos" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            Em aberto ({alerts.items.filter((a) => !a.acknowledged).length})
          </button>
          <button
            type="button"
            onClick={() => setFiltro("todos")}
            className={`rounded-xl px-3.5 py-2 font-bold ${
              filtro === "todos" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            Todos ({alerts.items.length})
          </button>
        </div>
      </header>

      <div className="space-y-2.5">
        {alerts.loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Carregando alertas…
          </div>
        ) : filtrados.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Nenhum alerta encontrado neste filtro.
          </div>
        ) : (
          filtrados.map((a) => (
            <div
              key={a.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-xs shadow-2xs ${
                a.severity === "critical"
                  ? "border-rose-200 bg-rose-50/50"
                  : a.severity === "warning"
                    ? "border-amber-200 bg-amber-50/40"
                    : "border-slate-200 bg-white"
              }`}
            >
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      a.severity === "critical"
                        ? "bg-rose-600 text-white"
                        : a.severity === "warning"
                          ? "bg-amber-500 text-white"
                          : "bg-blue-600 text-white"
                    }`}
                  >
                    {a.severity === "critical" ? "Crítico" : a.severity === "warning" ? "Atenção" : "Info"}
                  </span>
                  <span className="font-bold text-[#0F2747]">{a.title}</span>
                  <span className="text-[11px] font-semibold text-slate-500">· {a.wardName}</span>
                </div>
                <p className="text-slate-600">{a.message}</p>
                <p className="text-[10.5px] text-slate-400">
                  {fmtVfasDataHora(a.createdAt)}
                  {a.acknowledged && a.acknowledgedBy ? ` · Ciência por ${a.acknowledgedBy}` : ""}
                </p>
              </div>

              {!a.acknowledged ? (
                <button
                  type="button"
                  onClick={() => void darCiencia(a.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2747] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#163661]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#D8B978]" />
                  Dar ciência
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" /> Ciente
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
