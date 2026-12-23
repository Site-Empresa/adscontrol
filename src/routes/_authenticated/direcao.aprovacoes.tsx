import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Check, CheckSquare, Plus, Trash2, X } from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { CampoMoeda } from "@/components/financeiro/campo-moeda";
import { moeda } from "@/components/financeiro/fin-shared-utils";
import { useRealtimeCollection, type DirAprovacao } from "@/lib/corp-store";

export const Route = createFileRoute("/_authenticated/direcao/aprovacoes")({
  component: DirecaoAprovacoesPage,
});

function DirecaoAprovacoesPage() {
  const { items, loading, salvar, remover } = useRealtimeCollection<DirAprovacao>("dir_aprovacoes");
  const [aberto, setAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [f, setF] = useState<Omit<DirAprovacao, "id" | "created_at" | "updated_at">>({
    titulo: "",
    origem: "Financeiro",
    solicitante: "",
    valor: 0,
    status: "pendente",
    motivo: "",
  });

  const aoSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.titulo.trim()) {
      toast.error("Informe o título da solicitação.");
      return;
    }
    setSalvando(true);
    try {
      await salvar({ ...f, titulo: f.titulo.trim() });
      toast.success("Solicitação enviada para aprovação em tempo real.");
      setAberto(false);
    } catch {
      toast.error("Erro ao criar aprovação.");
    } finally {
      setSalvando(false);
    }
  };

  const decidir = async (a: DirAprovacao, status: "aprovada" | "reprovada") => {
    try {
      await salvar({ ...a, status });
      toast.success(status === "aprovada" ? "Solicitação aprovada!" : "Solicitação reprovada.");
    } catch {
      toast.error("Erro ao registrar decisão.");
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
            <CheckSquare className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Aprovações · Direção Geral
            </h1>
            <p className="text-xs text-slate-500">
              Alçadas de compras, despesas e liberações executivas em tempo real
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setF({ titulo: "", origem: "Financeiro", solicitante: "", valor: 0, status: "pendente", motivo: "" });
            setAberto(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Nova solicitação
        </button>
      </header>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        {loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando aprovações…</p>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Nenhuma solicitação de aprovação registrada.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-xs hover:bg-slate-50/60"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#0F2747]">{a.titulo}</div>
                  <div className="text-[11px] text-slate-500">
                    {a.origem} {a.solicitante ? `· Solicitante: ${a.solicitante}` : ""} ·{" "}
                    <strong className="tabular-nums text-[#0F2747]">{moeda(Number(a.valor || 0))}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                      a.status === "aprovada"
                        ? "bg-emerald-50 text-emerald-700"
                        : a.status === "reprovada"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-[#FAF3E0] text-[#7A5E24]"
                    }`}
                  >
                    {a.status === "aprovada" ? "Aprovada" : a.status === "reprovada" ? "Reprovada" : "Pendente"}
                  </span>
                  {a.status === "pendente" && (
                    <>
                      <button
                        type="button"
                        onClick={() => void decidir(a, "aprovada")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3 w-3" />
                        Aprovar
                      </button>
                      <button
                        type="button"
                        onClick={() => void decidir(a, "reprovada")}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <X className="h-3 w-3" />
                        Reprovar
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Remover "${a.titulo}"?`)) void remover(a.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={aberto}
        onClose={() => setAberto(false)}
        title="Nova solicitação de aprovação"
        size="lg"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-dir-apr" loading={salvando} disabled={salvando}>
              Enviar para aprovação
            </Button>
          </>
        }
      >
        <form id="form-dir-apr" onSubmit={(e) => void aoSalvar(e)} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Título / Assunto" required>
              <Input value={f.titulo} onChange={(e) => setF((s) => ({ ...s, titulo: e.target.value }))} />
            </Field>
          </div>
          <Field label="Setor de origem">
            <Select value={f.origem} onChange={(e) => setF((s) => ({ ...s, origem: e.target.value }))}>
              <option value="Financeiro">Financeiro</option>
              <option value="Home Care · Administrativo">Home Care · Administrativo</option>
              <option value="Home Care · Farmácia">Home Care · Farmácia</option>
              <option value="Cursos e Capacitações">Cursos e Capacitações</option>
            </Select>
          </Field>
          <Field label="Solicitante">
            <Input value={f.solicitante} onChange={(e) => setF((s) => ({ ...s, solicitante: e.target.value }))} />
          </Field>
          <Field label="Valor estimado (R$)">
            <CampoMoeda aria-label="Valor estimado" valor={f.valor} onValor={(v) => setF((s) => ({ ...s, valor: v ?? 0 }))} />
          </Field>
          <Field label="Observações">
            <Input value={f.motivo} onChange={(e) => setF((s) => ({ ...s, motivo: e.target.value }))} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
