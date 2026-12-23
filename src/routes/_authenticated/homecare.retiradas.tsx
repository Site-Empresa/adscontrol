import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, PackageCheck, PackageMinus, X } from "lucide-react";
import {
  useHcCollection,
  DESTINACAO_RETIRADA_LABEL,
  STATUS_RETIRADA_LABEL,
  registrarAuditoria,
  type DestinacaoRetirada,
  type HcEstoqueItem,
  type HcMovEstoque,
  type HcRetirada,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/retiradas")({
  component: RetiradasFarmaciaPage,
});

const fmtData = (d?: string) => (d ? d.split("-").reverse().join("/") : "—");

function RetiradasFarmaciaPage() {
  const retiradas = useHcCollection<HcRetirada>("retiradas");
  const estoque = useHcCollection<HcEstoqueItem>("estoque");
  const movs = useHcCollection<HcMovEstoque>("mov_estoque");

  const [retAtiva, setRetAtiva] = useState<HcRetirada | null>(null);
  const [destinacao, setDestinacao] = useState<DestinacaoRetirada>("reintegrar_estoque");
  const [estoqueId, setEstoqueId] = useState("");
  const [qtdDevolvida, setQtdDevolvida] = useState("1");
  const [loteDev, setLoteDev] = useState("");
  const [valDev, setValDev] = useState("");
  const [conferente, setConferente] = useState("");
  const [obsFarmacia, setObsFarmacia] = useState("");
  const [salvando, setSalvando] = useState(false);

  const aguardandoFarmacia = retiradas.items.filter((r) => r.status === "recolhida");
  const outras = retiradas.items.filter((r) => r.status !== "recolhida");

  const abrirConferencia = (r: HcRetirada) => {
    setRetAtiva(r);
    setDestinacao(r.destinacao || "reintegrar_estoque");
    setEstoqueId("");
    setQtdDevolvida("1");
    setLoteDev(r.lote_devolvido || "");
    setValDev(r.validade_devolvida || "");
    setConferente(r.conferente_farmacia || "");
    setObsFarmacia(r.observacoes || "");
  };

  const concluirDestinacao = async () => {
    if (!retAtiva) return;
    setSalvando(true);
    try {
      const qtd = Math.max(1, Number(qtdDevolvida) || 1);
      if (destinacao === "reintegrar_estoque" && estoqueId) {
        const est = estoque.items.find((e) => e.id === estoqueId);
        if (est) {
          await estoque.salvar({
            ...est,
            quantidade: Number(est.quantidade || 0) + qtd,
          });
          await movs.salvar({
            estoque_id: est.id,
            item_nome: est.nome,
            lote: loteDev.trim() || est.lote,
            tipo: "devolucao",
            quantidade: qtd,
            motivo: `Reintegração de Retirada ${retAtiva.protocolo}`,
            paciente_nome: retAtiva.paciente_nome,
            responsavel: conferente.trim() || "Farmácia",
          });
        }
      } else if (destinacao === "quarentena" && estoqueId) {
        const est = estoque.items.find((e) => e.id === estoqueId);
        if (est) {
          await movs.salvar({
            estoque_id: est.id,
            item_nome: est.nome,
            lote: loteDev.trim() || est.lote,
            tipo: "quarentena",
            quantidade: qtd,
            motivo: `Retirada ${retAtiva.protocolo} enviada à quarentena`,
            paciente_nome: retAtiva.paciente_nome,
            responsavel: conferente.trim() || "Farmácia",
          });
        }
      }

      await retiradas.salvar({
        ...retAtiva,
        status: "destinada",
        destinacao,
        lote_devolvido: loteDev.trim(),
        validade_devolvida: valDev,
        quantidade_devolvida: qtd,
        estoque_id_reintegrado: estoqueId,
        conferente_farmacia: conferente.trim() || "Farmácia",
        reintegrado_em: new Date().toISOString(),
        observacoes: obsFarmacia.trim(),
      });

      await registrarAuditoria({
        setor: "Farmácia",
        modulo: "Retirada e Destinação (Farmácia)",
        acao: `Destinação concluída: ${DESTINACAO_RETIRADA_LABEL[destinacao]}`,
        protocolo: retAtiva.protocolo,
        detalhe: `Paciente: ${retAtiva.paciente_nome} · Qtd: ${qtd} · Conferente: ${conferente.trim() || "Farmácia"}`,
      });

      toast.success("Destinação farmacêutica registrada!");
      setRetAtiva(null);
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
              Retirada e Destinação · Farmácia
            </h1>
            <p className="text-xs text-slate-500">
              Conferência de lote/validade dos itens recolhidos pelo Administrativo e destinação (reintegração ao estoque, quarentena ou descarte)
            </p>
          </div>
        </div>
      </header>

      {/* Fila aguardando conferência farmacêutica */}
      <section className="rounded-2xl border border-[#C8A96A]/50 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0F2747]">
            Aguardando Conferência da Farmácia ({aguardandoFarmacia.length})
          </h2>
        </div>

        {aguardandoFarmacia.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
            Nenhuma retirada recolhida aguardando destinação farmacêutica no momento.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {aguardandoFarmacia.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#0F2747]">{r.protocolo}</span>
                    <span className="rounded-full bg-[#FAF3E0] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#7A5E24]">
                      Recolhida na base
                    </span>
                  </div>
                  <div className="mt-1 font-semibold text-[#0F2747]">{r.paciente_nome}</div>
                  <div className="text-slate-600">{r.itens_resumo}</div>
                </div>
                <button
                  type="button"
                  onClick={() => abrirConferencia(r)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2747] px-3.5 py-2 font-semibold text-white hover:bg-[#16345C]"
                >
                  <PackageCheck className="h-3.5 w-3.5 text-[#D6B776]" />
                  Conferir e Definir Destinação
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Histórico e demais retiradas */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-2">
        <h2 className="text-sm font-bold text-[#0F2747]">Histórico e Em Andamento ({outras.length})</h2>
        {outras.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">Sem registros no histórico.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {outras.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-mono font-bold text-[#0F2747]">{r.protocolo}</span> ·{" "}
                  <strong>{r.paciente_nome}</strong> — {r.itens_resumo}
                  <div className="text-[11px] text-slate-400">
                    {DESTINACAO_RETIRADA_LABEL[r.destinacao]} · Previsão: {fmtData(r.data_prevista)}
                    {r.conferente_farmacia ? ` · Conferente: ${r.conferente_farmacia}` : ""}
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-700">
                  {STATUS_RETIRADA_LABEL[r.status]}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal de Conferência e Destinação Farmacêutica */}
      {retAtiva && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-[#0F2747] px-5 py-4 text-white">
              <div>
                <h2 className="text-sm font-bold">Destinação Farmacêutica · {retAtiva.protocolo}</h2>
                <p className="text-[11px] text-white/70">{retAtiva.paciente_nome} — {retAtiva.itens_resumo}</p>
              </div>
              <button type="button" onClick={() => setRetAtiva(null)} className="rounded-lg p-1 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-5 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700">Destinação Final *</span>
                <select
                  value={destinacao}
                  onChange={(e) => setDestinacao(e.target.value as DestinacaoRetirada)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  {(Object.keys(DESTINACAO_RETIRADA_LABEL) as DestinacaoRetirada[]).map((k) => (
                    <option key={k} value={k}>
                      {DESTINACAO_RETIRADA_LABEL[k]}
                    </option>
                  ))}
                </select>
              </label>

              {destinacao !== "descarte" && (
                <label className="block">
                  <span className="font-semibold text-slate-700">
                    Vincular ao item do estoque (para reintegração/registro)
                  </span>
                  <select
                    value={estoqueId}
                    onChange={(e) => {
                      setEstoqueId(e.target.value);
                      const est = estoque.items.find((x) => x.id === e.target.value);
                      if (est) {
                        setLoteDev(est.lote);
                        setValDev(est.validade);
                      }
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  >
                    <option value="">Selecionar item do estoque (opcional)...</option>
                    {estoque.items.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nome} · Lote {e.lote} · Saldo {e.quantidade}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="font-semibold text-slate-700">Qtd. devolvida</span>
                  <input
                    type="number"
                    min={1}
                    value={qtdDevolvida}
                    onChange={(e) => setQtdDevolvida(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Lote</span>
                  <input
                    value={loteDev}
                    onChange={(e) => setLoteDev(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Validade</span>
                  <input
                    type="date"
                    value={valDev}
                    onChange={(e) => setValDev(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-semibold text-slate-700">Farmacêutico Conferente *</span>
                <input
                  value={conferente}
                  onChange={(e) => setConferente(e.target.value)}
                  placeholder="Nome do responsável"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700">Parecer / Observações</span>
                <textarea
                  rows={2}
                  value={obsFarmacia}
                  onChange={(e) => setObsFarmacia(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRetAtiva(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={salvando || !conferente.trim()}
                  onClick={concluirDestinacao}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {salvando ? "Registrando..." : "Concluir Destinação"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
