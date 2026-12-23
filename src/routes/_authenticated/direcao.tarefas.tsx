import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, ListTodo, Plus, Search, Trash2 } from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { hoje } from "@/components/financeiro/fin-shared-utils";
import { useRealtimeCollection, type DirTarefa } from "@/lib/corp-store";

export const Route = createFileRoute("/_authenticated/direcao/tarefas")({
  component: DirecaoTarefasPage,
});

const fmtData = (d?: string) => (d ? d.split("-").reverse().join("/") : "—");

function DirecaoTarefasPage() {
  const { items, loading, salvar, remover } = useRealtimeCollection<DirTarefa>("dir_tarefas");
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [f, setF] = useState<Omit<DirTarefa, "id" | "created_at" | "updated_at">>({
    titulo: "",
    setor: "Direção Geral",
    responsavel: "",
    prazo: hoje(),
    prioridade: "media",
    status: "pendente",
    observacoes: "",
  });

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return items.filter((t) =>
      !q ? true : `${t.titulo} ${t.setor} ${t.responsavel}`.toLowerCase().includes(q),
    );
  }, [items, busca]);

  const aoSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.titulo.trim()) {
      toast.error("Informe o título da tarefa.");
      return;
    }
    setSalvando(true);
    try {
      await salvar({ ...f, titulo: f.titulo.trim() });
      toast.success("Tarefa criada em tempo real.");
      setAberto(false);
    } catch {
      toast.error("Erro ao salvar tarefa.");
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
            <ListTodo className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Tarefas e Pendências · Direção
            </h1>
            <p className="text-xs text-slate-500">Demandas estratégicas entre setores em tempo real</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setF({
              titulo: "",
              setor: "Direção Geral",
              responsavel: "",
              prazo: hoje(),
              prioridade: "media",
              status: "pendente",
              observacoes: "",
            });
            setAberto(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Nova tarefa
        </button>
      </header>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar tarefa, setor ou responsável…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A] focus:bg-white"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        {loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando tarefas…</p>
        ) : filtrados.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Nenhuma tarefa registrada. Clique em <strong>+ Nova tarefa</strong>.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtrados.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-slate-50/60"
              >
                <div className="min-w-0">
                  <div className={`font-semibold ${t.status === "concluida" ? "line-through text-slate-400" : "text-[#0F2747]"}`}>
                    {t.titulo}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {t.setor} {t.responsavel ? `· Resp.: ${t.responsavel}` : ""} · Prazo: {fmtData(t.prazo)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                      t.status === "concluida"
                        ? "bg-emerald-50 text-emerald-700"
                        : t.prioridade === "alta"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-[#FAF3E0] text-[#7A5E24]"
                    }`}
                  >
                    {t.status === "concluida" ? "Concluída" : t.prioridade === "alta" ? "Alta prioridade" : "Pendente"}
                  </span>
                  {t.status !== "concluida" && (
                    <button
                      type="button"
                      onClick={() => void salvar({ ...t, status: "concluida" })}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Concluir
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Remover "${t.titulo}"?`)) void remover(t.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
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
        title="Nova tarefa da Direção"
        size="lg"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-dir-tar" loading={salvando} disabled={salvando}>
              Salvar tarefa
            </Button>
          </>
        }
      >
        <form id="form-dir-tar" onSubmit={(e) => void aoSalvar(e)} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Título da tarefa" required>
              <Input value={f.titulo} onChange={(e) => setF((s) => ({ ...s, titulo: e.target.value }))} />
            </Field>
          </div>
          <Field label="Setor">
            <Select value={f.setor} onChange={(e) => setF((s) => ({ ...s, setor: e.target.value }))}>
              <option value="Direção Geral">Direção Geral</option>
              <option value="Financeiro">Financeiro</option>
              <option value="Home Care · Administrativo">Home Care · Administrativo</option>
              <option value="Home Care · Farmácia">Home Care · Farmácia</option>
              <option value="Cursos e Capacitações">Cursos e Capacitações</option>
            </Select>
          </Field>
          <Field label="Prioridade">
            <Select value={f.prioridade} onChange={(e) => setF((s) => ({ ...s, prioridade: e.target.value as DirTarefa["prioridade"] }))}>
              <option value="alta">Alta</option>
              <option value="media">Média</option>
              <option value="normal">Normal</option>
            </Select>
          </Field>
          <Field label="Responsável">
            <Input value={f.responsavel} onChange={(e) => setF((s) => ({ ...s, responsavel: e.target.value }))} />
          </Field>
          <Field label="Prazo">
            <Input type="date" value={f.prazo} onChange={(e) => setF((s) => ({ ...s, prazo: e.target.value }))} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
