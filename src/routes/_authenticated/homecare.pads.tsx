import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { ClipboardList, ExternalLink, Pencil, Plus, Receipt, Search, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEmpresaAtiva } from "@/lib/corp-access";
import { PadFormModal } from "@/components/homecare/pad-form-modal";
import { hoje, moeda } from "@/components/financeiro/fin-shared-utils";
import {
  useHcCollection,
  COMPLEXIDADE_LABEL,
  STATUS_PAD_LABEL,
  type HcPaciente,
  type HcPad,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/pads")({
  component: PadsPage,
});

const fmtData = (d?: string) => (d ? d.split("-").reverse().join("/") : "—");

function PadsPage() {
  const pads = useHcCollection<HcPad>("pads");
  const pacientes = useHcCollection<HcPaciente>("pacientes");
  const { empresa } = useEmpresaAtiva();

  const faturarNoFinanceiro = async (p: HcPad) => {
    if (!empresa) return;
    if (!p.valor_mensal || p.valor_mensal <= 0) {
      toast.warning("Informe um valor mensal no PAD antes de lançar no Financeiro.");
      return;
    }
    const venc = hoje();
    const { error } = await supabase
      .from("fin_lancamentos")
      .insert({
        empresa_id: empresa.id,
        tipo: "receber",
        descricao: `PAD ${p.numero || ""} · ${p.paciente_nome}${p.convenio ? ` (${p.convenio})` : ""}`.trim(),
        valor: Number(p.valor_mensal),
        status: "aberto",
        data_vencimento: venc,
        data_emissao: venc,
        data_competencia: venc,
        documento_numero: p.numero || null,
        parcela_numero: 1,
        parcela_total: 1,
        recorrencia: "nenhuma",
        observacao: `Gerado automaticamente pelo módulo Home Care · ${COMPLEXIDADE_LABEL[p.complexidade]}`,
      })
      .select("id")
      .single();
    if (error) {
      toast.error("Não foi possível gerar o lançamento no Financeiro.");
      return;
    }
    toast.success(`Recebimento de ${moeda(p.valor_mensal)} enviado para Contas a Receber em tempo real!`);
  };

  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("todos");
  const [aberto, setAberto] = useState(false);
  const [padEditando, setPadEditando] = useState<HcPad | null>(null);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return pads.items.filter((p) => {
      if (statusFiltro !== "todos" && p.status !== statusFiltro) return false;
      if (!q) return true;
      return `${p.paciente_nome} ${p.numero} ${p.convenio} ${p.servicos}`.toLowerCase().includes(q);
    });
  }, [pads.items, busca, statusFiltro]);

  const abrirNovo = () => {
    setPadEditando(null);
    setAberto(true);
  };

  const abrirEdicao = (p: HcPad) => {
    setPadEditando(p);
    setAberto(true);
  };

  const aoExcluir = async (p: HcPad) => {
    if (!window.confirm(`Remover o PAD "${p.numero || p.paciente_nome}"?`)) return;
    try {
      await pads.remover(p.id);
      toast.info("PAD removido.");
    } catch (err) {
      toast.error((err as Error).message || "Erro ao remover PAD.");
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
            <ClipboardList className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Planos Assistenciais (PAD)
            </h1>
            <p className="text-xs text-slate-500">
              Vigência, complexidade e contratos domiciliares em tempo real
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
          Novo PAD
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por paciente, nº do PAD, convênio ou serviços…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A] focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(["todos", "ativo", "em_reavaliacao", "suspenso", "encerrado"] as const).map((st) => (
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
              {st === "todos" ? "Todos" : STATUS_PAD_LABEL[st]}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        {pads.loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando PADs…</p>
        ) : filtrados.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Nenhum PAD cadastrado. Clique em <strong>+ Novo PAD</strong> para criar o primeiro.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">PAD / Paciente</th>
                  <th className="px-4 py-3">Complexidade</th>
                  <th className="px-4 py-3">Início / Renovação</th>
                  <th className="px-4 py-3">Valor Mensal</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0F2747]">{p.paciente_nome}</div>
                      <div className="text-[11px] text-slate-500">
                        {p.numero || "Sem nº"} · {p.convenio || "Particular"}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#0F2747]">{COMPLEXIDADE_LABEL[p.complexidade]}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {fmtData(p.data_inicio)} → {fmtData(p.data_renovacao)}
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums text-[#0F2747]">
                      {moeda(Number(p.valor_mensal || 0))}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                          p.status === "ativo"
                            ? "bg-emerald-50 text-emerald-700"
                            : p.status === "em_reavaliacao"
                              ? "bg-[#FAF3E0] text-[#7A5E24]"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {STATUS_PAD_LABEL[p.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {p.anexo_url && (
                          <a
                            href={p.anexo_url}
                            target="_blank"
                            rel="noreferrer"
                            title={p.anexo_nome || "Abrir PDF do PAD"}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <ExternalLink className="h-3 w-3" />
                            PDF
                          </a>
                        )}
                        {p.status === "ativo" && Number(p.valor_mensal) > 0 && (
                          <button
                            type="button"
                            onClick={() => void faturarNoFinanceiro(p)}
                            title="Gerar conta a receber no módulo Financeiro"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0F2747] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#16345C]"
                          >
                            <Receipt className="h-3 w-3 text-[#D6B776]" />
                            Faturar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => abrirEdicao(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-[#0F2747] hover:bg-slate-50"
                        >
                          <Pencil className="h-3 w-3" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => void aoExcluir(p)}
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

      <PadFormModal
        open={aberto}
        onClose={() => setAberto(false)}
        pacientes={pacientes.items}
        padInicial={padEditando}
        totalPads={pads.items.length}
        onSalvar={async (payload) => {
          await pads.salvar(payload);
        }}
      />
    </div>
  );
}
