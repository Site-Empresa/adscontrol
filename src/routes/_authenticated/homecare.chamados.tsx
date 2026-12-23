import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, Pencil, Plus, Search, Siren, Trash2 } from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import {
  useHcCollection,
  PRIORIDADE_CHAMADO_LABEL,
  STATUS_CHAMADO_LABEL,
  TIPO_CHAMADO_LABEL,
  type HcChamado,
  type HcPaciente,
  type PrioridadeChamado,
  type StatusChamado,
  type TipoChamado,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/chamados")({
  component: ChamadosPage,
});

function ChamadosPage() {
  const chamados = useHcCollection<HcChamado>("chamados");
  const pacientes = useHcCollection<HcPaciente>("pacientes");

  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("todos");
  const [aberto, setAberto] = useState(false);
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [createdAt, setCreatedAt] = useState<string | undefined>(undefined);
  const [salvando, setSalvando] = useState(false);

  const [f, setF] = useState<Omit<HcChamado, "id" | "created_at" | "updated_at">>({
    protocolo: "",
    tipo: "domiciliar",
    prioridade: "normal",
    paciente_id: "",
    paciente_nome: "",
    titulo: "",
    descricao: "",
    status: "aberto",
    responsavel: "",
    tratativa: "",
  });

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return chamados.items.filter((c) => {
      if (statusFiltro !== "todos" && c.status !== statusFiltro) return false;
      if (!q) return true;
      return `${c.protocolo} ${c.titulo} ${c.paciente_nome} ${c.responsavel} ${c.descricao}`
        .toLowerCase()
        .includes(q);
    });
  }, [chamados.items, busca, statusFiltro]);

  const abrirNovo = () => {
    setEditId(undefined);
    setCreatedAt(undefined);
    setF({
      protocolo: `CH-${new Date().getFullYear()}-${String(chamados.items.length + 1).padStart(4, "0")}`,
      tipo: "domiciliar",
      prioridade: "normal",
      paciente_id: "",
      paciente_nome: "",
      titulo: "",
      descricao: "",
      status: "aberto",
      responsavel: "",
      tratativa: "",
    });
    setAberto(true);
  };

  const abrirEdicao = (c: HcChamado) => {
    setEditId(c.id);
    setCreatedAt(c.created_at);
    setF({
      protocolo: c.protocolo,
      tipo: c.tipo,
      prioridade: c.prioridade,
      paciente_id: c.paciente_id,
      paciente_nome: c.paciente_nome,
      titulo: c.titulo,
      descricao: c.descricao,
      status: c.status,
      responsavel: c.responsavel,
      tratativa: c.tratativa,
    });
    setAberto(true);
  };

  const aoSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.titulo.trim()) {
      toast.error("Informe o título do chamado.");
      return;
    }
    setSalvando(true);
    try {
      await chamados.salvar({ ...f, titulo: f.titulo.trim(), id: editId, created_at: createdAt });
      toast.success(editId ? "Chamado atualizado em tempo real." : "Chamado aberto em tempo real.");
      setAberto(false);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao salvar chamado.");
    } finally {
      setSalvando(false);
    }
  };

  const concluirChamado = async (c: HcChamado) => {
    try {
      await chamados.salvar({ ...c, status: "resolvido" });
      toast.success(`Chamado ${c.protocolo} marcado como resolvido.`);
    } catch {
      toast.error("Erro ao atualizar chamado.");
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
            <Siren className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Chamados Domiciliares & Administrativos
            </h1>
            <p className="text-xs text-slate-500">
              Ocorrências, emergências e tratativas assistenciais em tempo real
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={abrirNovo}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Abrir chamado
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por protocolo, título, paciente ou responsável…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A] focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(["todos", "aberto", "em_andamento", "resolvido", "cancelado"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFiltro(st)}
              className={`rounded-full px-3 py-1 font-medium transition ${
                statusFiltro === st
                  ? "bg-[#0F2747] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-[#C8A96A]"
              }`}
            >
              {st === "todos" ? "Todos" : STATUS_CHAMADO_LABEL[st]}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        {chamados.loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando chamados…</p>
        ) : filtrados.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Nenhum chamado encontrado. Clique em <strong>+ Abrir chamado</strong> para registrar.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Protocolo / Título</th>
                  <th className="px-4 py-3">Tipo / Prioridade</th>
                  <th className="px-4 py-3">Paciente</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0F2747]">{c.titulo}</div>
                      <div className="text-[11px] text-slate-500">
                        <span className="font-mono">{c.protocolo}</span>
                        {c.responsavel ? ` · Resp.: ${c.responsavel}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10.5px] font-medium text-slate-700">
                          {TIPO_CHAMADO_LABEL[c.tipo]}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                            c.prioridade === "emergencia"
                              ? "bg-rose-50 text-rose-700"
                              : c.prioridade === "alta"
                                ? "bg-amber-50 text-amber-800"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {PRIORIDADE_CHAMADO_LABEL[c.prioridade]}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#0F2747]">{c.paciente_nome || "—"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                          c.status === "resolvido"
                            ? "bg-emerald-50 text-emerald-700"
                            : c.status === "aberto"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-[#FAF3E0] text-[#7A5E24]"
                        }`}
                      >
                        {STATUS_CHAMADO_LABEL[c.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {c.status !== "resolvido" && c.status !== "cancelado" && (
                          <button
                            type="button"
                            onClick={() => void concluirChamado(c)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Resolver
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => abrirEdicao(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-[#0F2747] hover:bg-slate-50"
                        >
                          <Pencil className="h-3 w-3" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Remover chamado ${c.protocolo}?`)) void chamados.remover(c.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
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
        title={editId ? "Editar chamado" : "Abrir novo chamado"}
        size="lg"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-hc-ch" loading={salvando} disabled={salvando}>
              Salvar chamado
            </Button>
          </>
        }
      >
        <form id="form-hc-ch" onSubmit={(e) => void aoSalvar(e)} className="grid gap-4 sm:grid-cols-2">
          <Field label="Protocolo">
            <Input value={f.protocolo} onChange={(e) => setF((s) => ({ ...s, protocolo: e.target.value }))} />
          </Field>
          <Field label="Tipo">
            <Select value={f.tipo} onChange={(e) => setF((s) => ({ ...s, tipo: e.target.value as TipoChamado }))}>
              {(Object.keys(TIPO_CHAMADO_LABEL) as TipoChamado[]).map((k) => (
                <option key={k} value={k}>
                  {TIPO_CHAMADO_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Prioridade">
            <Select value={f.prioridade} onChange={(e) => setF((s) => ({ ...s, prioridade: e.target.value as PrioridadeChamado }))}>
              {(Object.keys(PRIORIDADE_CHAMADO_LABEL) as PrioridadeChamado[]).map((k) => (
                <option key={k} value={k}>
                  {PRIORIDADE_CHAMADO_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={f.status} onChange={(e) => setF((s) => ({ ...s, status: e.target.value as StatusChamado }))}>
              {(Object.keys(STATUS_CHAMADO_LABEL) as StatusChamado[]).map((k) => (
                <option key={k} value={k}>
                  {STATUS_CHAMADO_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Título da ocorrência" required>
              <Input value={f.titulo} placeholder="Ex.: Troca emergencial de concentrador O2" onChange={(e) => setF((s) => ({ ...s, titulo: e.target.value }))} />
            </Field>
          </div>
          <Field label="Paciente (opcional)">
            <Select
              value={f.paciente_id}
              onChange={(e) => {
                const p = pacientes.items.find((x) => x.id === e.target.value);
                setF((s) => ({ ...s, paciente_id: e.target.value, paciente_nome: p?.nome ?? "" }));
              }}
            >
              <option value="">Sem vínculo com paciente</option>
              {pacientes.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Responsável">
            <Input value={f.responsavel} onChange={(e) => setF((s) => ({ ...s, responsavel: e.target.value }))} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descrição">
              <Input value={f.descricao} onChange={(e) => setF((s) => ({ ...s, descricao: e.target.value }))} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Tratativa / Resolução">
              <Input value={f.tratativa} onChange={(e) => setF((s) => ({ ...s, tratativa: e.target.value }))} />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}
