import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { PackageMinus, Plus, Trash2, Truck } from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { hoje } from "@/components/financeiro/fin-shared-utils";
import {
  useHcCollection,
  DESTINACAO_RETIRADA_LABEL,
  STATUS_RETIRADA_LABEL,
  registrarAuditoria,
  type DestinacaoRetirada,
  type HcPaciente,
  type HcRetirada,
  type StatusRetirada,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/retiradas-adm")({
  component: RetiradasAdmPage,
});

const PROX_ADM: Partial<Record<StatusRetirada, { next: StatusRetirada; label: string }>> = {
  solicitada: { next: "em_rota", label: "Enviar p/ coleta" },
  em_rota: { next: "recolhida", label: "Confirmar recolhimento na base (enviar p/ Farmácia)" },
};
const fmtData = (d?: string) => (d ? d.split("-").reverse().join("/") : "—");

function RetiradasAdmPage() {
  const retiradas = useHcCollection<HcRetirada>("retiradas");
  const pacientes = useHcCollection<HcPaciente>("pacientes");
  const [aberto, setAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [f, setF] = useState<Omit<HcRetirada, "id" | "created_at" | "updated_at">>({
    protocolo: "",
    paciente_id: "",
    paciente_nome: "",
    itens_resumo: "",
    motivo: "Alta assistencial",
    status: "solicitada",
    destinacao: "reintegrar_estoque",
    data_prevista: hoje(),
    responsavel: "",
    observacoes: "",
  });

  const aoSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.paciente_nome.trim() || !f.itens_resumo.trim()) {
      toast.error("Informe o paciente e os itens a retirar.");
      return;
    }
    setSalvando(true);
    try {
      await retiradas.salvar({ ...f, paciente_nome: f.paciente_nome.trim() });
      await registrarAuditoria({
        setor: "Administrativo",
        modulo: "Retirada e Destinação (ADM)",
        acao: "Ordem de retirada aberta",
        protocolo: f.protocolo,
        detalhe: `Paciente: ${f.paciente_nome.trim()} · ${f.itens_resumo}`,
      });
      toast.success("Ordem de retirada criada em tempo real.");
      setAberto(false);
    } catch {
      toast.error("Erro ao criar ordem de retirada.");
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
            <PackageMinus className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Retirada e Destinação · Administrativo
            </h1>
            <p className="text-xs text-slate-500">
              Abertura e coleta domiciliar — ao recolher na base, a ordem segue automaticamente para conferência e destinação na Farmácia
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const prim = pacientes.items[0];
            setF({
              protocolo: `RET-${new Date().getFullYear()}-${String(retiradas.items.length + 1).padStart(4, "0")}`,
              paciente_id: prim?.id ?? "",
              paciente_nome: prim?.nome ?? "",
              itens_resumo: "",
              motivo: "Alta assistencial",
              status: "solicitada",
              destinacao: "reintegrar_estoque",
              data_prevista: hoje(),
              responsavel: "",
              observacoes: "",
            });
            setAberto(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Solicitar retirada
        </button>
      </header>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        {retiradas.loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando retiradas…</p>
        ) : retiradas.items.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Nenhuma ordem de retirada registrada.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {retiradas.items.map((r) => {
              const prox = PROX_ADM[r.status];
              return (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#0F2747]">{r.protocolo}</span>
                      <span className="rounded-full bg-[#FAF3E0] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#7A5E24]">
                        {STATUS_RETIRADA_LABEL[r.status]}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] text-slate-600">
                        {DESTINACAO_RETIRADA_LABEL[r.destinacao]}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0F2747]">{r.paciente_nome}</div>
                    <div className="text-slate-600">{r.itens_resumo}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      Motivo: {r.motivo} · Previsão: {fmtData(r.data_prevista)}
                      {r.conferente_farmacia ? ` · Destinada por ${r.conferente_farmacia}` : ""}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {prox && (
                      <button
                        type="button"
                        onClick={async () => {
                          await retiradas.salvar({ ...r, status: prox.next });
                          await registrarAuditoria({
                            setor: "Administrativo",
                            modulo: "Retirada e Destinação (ADM)",
                            acao: `Status atualizado para ${STATUS_RETIRADA_LABEL[prox.next]}`,
                            protocolo: r.protocolo,
                            detalhe: `Paciente: ${r.paciente_nome}`,
                          });
                          toast.success(`Ordem ${r.protocolo} atualizada!`);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0F2747] px-3 py-1.5 font-semibold text-white hover:bg-[#16345C]"
                      >
                        <Truck className="h-3.5 w-3.5 text-[#D6B776]" />
                        {prox.label}
                      </button>
                    )}
                    {r.status !== "destinada" && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Remover ordem ${r.protocolo}?`)) void retiradas.remover(r.id);
                        }}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={aberto} onClose={() => setAberto(false)} title="Nova Ordem de Retirada (Administrativo)">
        <form onSubmit={aoSalvar} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Protocolo">
              <Input value={f.protocolo} onChange={(e) => setF({ ...f, protocolo: e.target.value })} required />
            </Field>
            <Field label="Previsão de coleta">
              <Input type="date" value={f.data_prevista} onChange={(e) => setF({ ...f, data_prevista: e.target.value })} />
            </Field>
          </div>

          <Field label="Paciente *">
            <Select
              value={f.paciente_id}
              onChange={(e) => {
                const pac = pacientes.items.find((p) => p.id === e.target.value);
                setF({ ...f, paciente_id: e.target.value, paciente_nome: pac?.nome ?? "" });
              }}
            >
              <option value="">Selecionar paciente...</option>
              {pacientes.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Itens / Equipamentos a retirar *">
            <Input
              value={f.itens_resumo}
              onChange={(e) => setF({ ...f, itens_resumo: e.target.value })}
              placeholder="Ex: 2 frascos dieta + 1 bomba de infusão"
              required
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Motivo">
              <Input value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} />
            </Field>
            <Field label="Destinação prevista">
              <Select
                value={f.destinacao}
                onChange={(e) => setF({ ...f, destinacao: e.target.value as DestinacaoRetirada })}
              >
                {(Object.keys(DESTINACAO_RETIRADA_LABEL) as DestinacaoRetirada[]).map((k) => (
                  <option key={k} value={k}>
                    {DESTINACAO_RETIRADA_LABEL[k]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Responsável pela coleta">
            <Input value={f.responsavel} onChange={(e) => setF({ ...f, responsavel: e.target.value })} />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando}>
              {salvando ? "Salvando..." : "Abrir Ordem de Retirada"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
