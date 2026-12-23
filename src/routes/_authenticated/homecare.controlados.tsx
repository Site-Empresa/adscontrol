import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AlertOctagon, Plus, Search, ShieldAlert, Trash2 } from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { useRealtimeCollection, type HcControlado } from "@/lib/corp-store";

export const Route = createFileRoute("/_authenticated/homecare/controlados")({
  component: ControladosPage,
});

const fmtData = (d?: string) => (d ? d.split("-").reverse().join("/") : "—");

function ControladosPage() {
  const { items, loading, salvar, remover } = useRealtimeCollection<HcControlado>("hc_controlados");
  const [busca, setBusca] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState<"todos" | "controlado" | "recall">("todos");
  const [aberto, setAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [f, setF] = useState<Omit<HcControlado, "id" | "created_at" | "updated_at">>({
    medicamento: "",
    lote: "",
    validade: "",
    quantidade: 1,
    tipo: "controlado",
    status: "ativo",
    paciente_nome: "",
    observacoes: "",
  });

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return items.filter((i) => {
      if (tipoFiltro !== "todos" && i.tipo !== tipoFiltro) return false;
      if (!q) return true;
      return `${i.medicamento} ${i.lote} ${i.paciente_nome}`.toLowerCase().includes(q);
    });
  }, [items, busca, tipoFiltro]);

  const aoSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.medicamento.trim() || !f.lote.trim()) {
      toast.error("Informe o medicamento e o lote.");
      return;
    }
    setSalvando(true);
    try {
      await salvar({ ...f, medicamento: f.medicamento.trim(), lote: f.lote.trim() });
      toast.success("Registro salvo em tempo real.");
      setAberto(false);
    } catch {
      toast.error("Erro ao salvar registro.");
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
            <ShieldAlert className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Controlados & Recall · Farmácia
            </h1>
            <p className="text-xs text-slate-500">
              Rastreio de psicotrópicos (Portaria 344) e alertas de recall de lotes em tempo real
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setF({
              medicamento: "",
              lote: "",
              validade: "",
              quantidade: 1,
              tipo: "controlado",
              status: "ativo",
              paciente_nome: "",
              observacoes: "",
            });
            setAberto(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Novo registro
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por medicamento, lote ou paciente…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A] focus:bg-white"
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          {(
            [
              ["todos", "Todos"],
              ["controlado", "Controlados"],
              ["recall", "Recall"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTipoFiltro(k)}
              className={`rounded-full px-3 py-1 font-medium transition ${
                tipoFiltro === k
                  ? "bg-[#0F2747] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-[#C8A96A]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        {loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando…</p>
        ) : filtrados.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Nenhum medicamento controlado ou recall registrado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Medicamento / Tipo</th>
                  <th className="px-4 py-3">Lote / Validade</th>
                  <th className="px-4 py-3">Paciente</th>
                  <th className="px-4 py-3">Qtd / Status</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((i) => (
                  <tr key={i.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 font-semibold text-[#0F2747]">
                        {i.tipo === "recall" && <AlertOctagon className="h-3.5 w-3.5 text-rose-600" />}
                        {i.medicamento}
                      </div>
                      <span
                        className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          i.tipo === "recall" ? "bg-rose-50 text-rose-700" : "bg-[#FAF3E0] text-[#7A5E24]"
                        }`}
                      >
                        {i.tipo === "recall" ? "Recall" : "Controlado"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-[#0F2747]">{i.lote}</div>
                      <div className="text-[11px] text-slate-500">Val.: {fmtData(i.validade)}</div>
                    </td>
                    <td className="px-4 py-3 text-[#0F2747]">{i.paciente_nome || "Estoque Farmácia"}</td>
                    <td className="px-4 py-3">
                      <span className="font-bold tabular-nums text-[#0F2747]">{i.quantidade}</span> ·{" "}
                      <span className="capitalize text-slate-600">{i.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Remover "${i.medicamento}"?`)) void remover(i.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={aberto}
        onClose={() => setAberto(false)}
        title="Registrar Controlado ou Recall"
        size="lg"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-hc-ctrl" loading={salvando} disabled={salvando}>
              Salvar
            </Button>
          </>
        }
      >
        <form id="form-hc-ctrl" onSubmit={(e) => void aoSalvar(e)} className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo">
            <Select value={f.tipo} onChange={(e) => setF((s) => ({ ...s, tipo: e.target.value as "controlado" | "recall" }))}>
              <option value="controlado">Medicamento Controlado (SNCR)</option>
              <option value="recall">Recall de Lote</option>
            </Select>
          </Field>
          <Field label="Status">
            <Select value={f.status} onChange={(e) => setF((s) => ({ ...s, status: e.target.value as HcControlado["status"] }))}>
              <option value="ativo">Ativo</option>
              <option value="quarentena">Em quarentena</option>
              <option value="recolhido">Recolhido</option>
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Medicamento / Produto" required>
              <Input value={f.medicamento} onChange={(e) => setF((s) => ({ ...s, medicamento: e.target.value }))} />
            </Field>
          </div>
          <Field label="Lote" required>
            <Input value={f.lote} onChange={(e) => setF((s) => ({ ...s, lote: e.target.value }))} />
          </Field>
          <Field label="Validade">
            <Input type="date" value={f.validade} onChange={(e) => setF((s) => ({ ...s, validade: e.target.value }))} />
          </Field>
          <Field label="Quantidade">
            <Input type="number" min={0} value={f.quantidade} onChange={(e) => setF((s) => ({ ...s, quantidade: Number(e.target.value) }))} />
          </Field>
          <Field label="Paciente vinculado (opcional)">
            <Input value={f.paciente_nome} onChange={(e) => setF((s) => ({ ...s, paciente_nome: e.target.value }))} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Observações">
              <Input value={f.observacoes} onChange={(e) => setF((s) => ({ ...s, observacoes: e.target.value }))} />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}
