import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AlertTriangle, Pencil, Plus, Search, Stethoscope, Trash2 } from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { hoje } from "@/components/financeiro/fin-shared-utils";
import {
  useHcCollection,
  STATUS_EQUIPAMENTO_LABEL,
  type HcEquipamento,
  type HcPaciente,
  type StatusEquipamento,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/equipamentos")({
  component: EquipamentosPage,
});

const CATEGORIAS_EQ = [
  "Concentrador de O2",
  "Ventilador / Respirador",
  "Cama Hospitalar",
  "Bomba de Infusão",
  "Monitor Multiparâmetro",
  "Oxímetro / Aspirador",
  "Patrimônio / Outro",
];

const fmtData = (d?: string) => (d ? d.split("-").reverse().join("/") : "—");

function EquipamentosPage() {
  const equipamentos = useHcCollection<HcEquipamento>("equipamentos");
  const pacientes = useHcCollection<HcPaciente>("pacientes");

  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("todos");
  const [aberto, setAberto] = useState(false);
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [createdAt, setCreatedAt] = useState<string | undefined>(undefined);
  const [salvando, setSalvando] = useState(false);

  const [f, setF] = useState<Omit<HcEquipamento, "id" | "created_at" | "updated_at">>({
    patrimonio: "",
    nome: "",
    categoria: CATEGORIAS_EQ[0],
    marca_modelo: "",
    numero_serie: "",
    status: "disponivel",
    paciente_id: "",
    paciente_nome: "",
    ultima_calibracao: "",
    proxima_calibracao: "",
    observacoes: "",
  });

  const h = hoje();
  const calibracaoVencida = (eq: HcEquipamento) =>
    !!eq.proxima_calibracao && eq.proxima_calibracao < h && eq.status !== "baixado";

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return equipamentos.items.filter((e) => {
      if (statusFiltro !== "todos" && e.status !== statusFiltro) return false;
      if (!q) return true;
      return `${e.patrimonio} ${e.nome} ${e.marca_modelo} ${e.numero_serie} ${e.paciente_nome}`
        .toLowerCase()
        .includes(q);
    });
  }, [equipamentos.items, busca, statusFiltro]);

  const abrirNovo = () => {
    setEditId(undefined);
    setCreatedAt(undefined);
    setF({
      patrimonio: `EQ-${String(equipamentos.items.length + 1).padStart(4, "0")}`,
      nome: "",
      categoria: CATEGORIAS_EQ[0],
      marca_modelo: "",
      numero_serie: "",
      status: "disponivel",
      paciente_id: "",
      paciente_nome: "",
      ultima_calibracao: "",
      proxima_calibracao: "",
      observacoes: "",
    });
    setAberto(true);
  };

  const abrirEdicao = (e: HcEquipamento) => {
    setEditId(e.id);
    setCreatedAt(e.created_at);
    setF({
      patrimonio: e.patrimonio,
      nome: e.nome,
      categoria: e.categoria,
      marca_modelo: e.marca_modelo,
      numero_serie: e.numero_serie,
      status: e.status,
      paciente_id: e.paciente_id,
      paciente_nome: e.paciente_nome,
      ultima_calibracao: e.ultima_calibracao,
      proxima_calibracao: e.proxima_calibracao,
      observacoes: e.observacoes,
    });
    setAberto(true);
  };

  const selecionarPaciente = (id: string) => {
    const pac = pacientes.items.find((x) => x.id === id);
    setF((s) => ({
      ...s,
      paciente_id: id,
      paciente_nome: pac?.nome ?? "",
      status: id ? "em_domicilio" : s.status === "em_domicilio" ? "disponivel" : s.status,
    }));
  };

  const aoSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.nome.trim()) {
      toast.error("Informe o nome do equipamento.");
      return;
    }
    setSalvando(true);
    try {
      await equipamentos.salvar({ ...f, nome: f.nome.trim(), id: editId, created_at: createdAt });
      toast.success(editId ? "Equipamento atualizado em tempo real." : "Equipamento cadastrado em tempo real.");
      setAberto(false);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao salvar equipamento.");
    } finally {
      setSalvando(false);
    }
  };

  const aoExcluir = async (eq: HcEquipamento) => {
    if (!window.confirm(`Remover o equipamento "${eq.nome}" (${eq.patrimonio})?`)) return;
    try {
      await equipamentos.remover(eq.id);
      toast.info("Equipamento removido.");
    } catch (err) {
      toast.error((err as Error).message || "Erro ao remover equipamento.");
    }
  };

  const totalVencidosCalib = equipamentos.items.filter(calibracaoVencida).length;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <Stethoscope className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Equipamentos Hospitalares & Patrimônio
            </h1>
            <p className="text-xs text-slate-500">
              Controle de patrimônio, alocação em domicílio e calibrações em tempo real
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
          Novo equipamento
        </button>
      </header>

      {totalVencidosCalib > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-2.5 text-xs font-medium text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          {totalVencidosCalib} equipamento(s) com calibração vencida.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por patrimônio, nome, série ou paciente…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A] focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(["todos", "disponivel", "em_domicilio", "manutencao", "baixado"] as const).map((st) => (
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
              {st === "todos" ? "Todos" : STATUS_EQUIPAMENTO_LABEL[st]}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        {equipamentos.loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando equipamentos…</p>
        ) : filtrados.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Nenhum equipamento cadastrado. Clique em <strong>+ Novo equipamento</strong> para iniciar.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Patrimônio / Equipamento</th>
                  <th className="px-4 py-3">Marca / Série</th>
                  <th className="px-4 py-3">Paciente / Local</th>
                  <th className="px-4 py-3">Próx. Calibração</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((eq) => {
                  const venc = calibracaoVencida(eq);
                  return (
                    <tr key={eq.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0F2747]">{eq.nome}</div>
                        <div className="text-[11px] text-slate-500">
                          <span className="font-mono">{eq.patrimonio || "S/N"}</span> · {eq.categoria}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-[#0F2747]">{eq.marca_modelo || "—"}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {eq.numero_serie ? `Série: ${eq.numero_serie}` : "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#0F2747]">
                        {eq.paciente_nome || <span className="text-slate-400">Base / Estoque</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={venc ? "font-semibold text-rose-600" : "text-slate-600"}>
                          {fmtData(eq.proxima_calibracao)}
                          {venc ? " (Vencida)" : ""}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                            eq.status === "disponivel"
                              ? "bg-emerald-50 text-emerald-700"
                              : eq.status === "em_domicilio"
                                ? "bg-blue-50 text-blue-700"
                                : eq.status === "manutencao"
                                  ? "bg-amber-50 text-amber-800"
                                  : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {STATUS_EQUIPAMENTO_LABEL[eq.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirEdicao(eq)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-[#0F2747] hover:bg-slate-50"
                          >
                            <Pencil className="h-3 w-3" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => void aoExcluir(eq)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={aberto}
        onClose={() => setAberto(false)}
        title={editId ? "Editar equipamento" : "Novo equipamento hospitalar"}
        description="Sincronizado em tempo real na nuvem"
        size="lg"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-hc-eq" loading={salvando} disabled={salvando}>
              Salvar equipamento
            </Button>
          </>
        }
      >
        <form id="form-hc-eq" onSubmit={(e) => void aoSalvar(e)} className="grid gap-4 sm:grid-cols-2">
          <Field label="Código / Patrimônio">
            <Input value={f.patrimonio} onChange={(e) => setF((s) => ({ ...s, patrimonio: e.target.value }))} />
          </Field>
          <Field label="Categoria">
            <Select value={f.categoria} onChange={(e) => setF((s) => ({ ...s, categoria: e.target.value }))}>
              {CATEGORIAS_EQ.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Nome do equipamento" required>
              <Input value={f.nome} placeholder="Ex.: Concentrador de Oxigênio EverFlo 5L" onChange={(e) => setF((s) => ({ ...s, nome: e.target.value }))} />
            </Field>
          </div>
          <Field label="Marca / Modelo">
            <Input value={f.marca_modelo} onChange={(e) => setF((s) => ({ ...s, marca_modelo: e.target.value }))} />
          </Field>
          <Field label="Número de série">
            <Input value={f.numero_serie} onChange={(e) => setF((s) => ({ ...s, numero_serie: e.target.value }))} />
          </Field>
          <Field label="Status">
            <Select value={f.status} onChange={(e) => setF((s) => ({ ...s, status: e.target.value as StatusEquipamento }))}>
              {(Object.keys(STATUS_EQUIPAMENTO_LABEL) as StatusEquipamento[]).map((k) => (
                <option key={k} value={k}>
                  {STATUS_EQUIPAMENTO_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Alocado no paciente (opcional)">
            <Select value={f.paciente_id} onChange={(e) => selecionarPaciente(e.target.value)}>
              <option value="">Na base / Estoque</option>
              {pacientes.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Última calibração">
            <Input type="date" value={f.ultima_calibracao} onChange={(e) => setF((s) => ({ ...s, ultima_calibracao: e.target.value }))} />
          </Field>
          <Field label="Próxima calibração">
            <Input type="date" value={f.proxima_calibracao} onChange={(e) => setF((s) => ({ ...s, proxima_calibracao: e.target.value }))} />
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
