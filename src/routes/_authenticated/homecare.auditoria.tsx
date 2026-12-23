import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { ClipboardCheck, Plus, Search, Settings, ShieldCheck } from "lucide-react";
import { ExportButtons } from "@/components/export-buttons";
import {
  registrarAuditoria,
  useHcCollection,
  type HcAuditoriaLog,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/auditoria")({
  component: GestaoAuditoriaQualidadePage,
});

type HcQualidadeRnc = {
  id: string;
  codigo: string;
  setor: string;
  titulo: string;
  gravidade: "baixa" | "media" | "alta" | "critica";
  status: "aberta" | "em_tratativa" | "encerrada";
  plano_acao: string;
  responsavel: string;
  created_at: string;
  updated_at: string;
};

type HcConfigInstitucional = {
  id: string;
  razao_social: string;
  cnpj: string;
  farmaceutico_rt: string;
  crf: string;
  alerta_validade_dias: number;
  created_at: string;
  updated_at: string;
};

function GestaoAuditoriaQualidadePage() {
  const auditoria = useHcCollection<HcAuditoriaLog>("auditoria");
  const rncs = useHcCollection<HcQualidadeRnc>("qualidade");
  const configs = useHcCollection<HcConfigInstitucional>("config");

  const [aba, setAba] = useState<"auditoria" | "qualidade" | "config">("auditoria");
  const [busca, setBusca] = useState("");

  // Nova RNC
  const [tituloRnc, setTituloRnc] = useState("");
  const [setorRnc, setSetorRnc] = useState("Farmácia");
  const [gravRnc, setGravRnc] = useState<HcQualidadeRnc["gravidade"]>("media");
  const [planoRnc, setPlanoRnc] = useState("");
  const [respRnc, setRespRnc] = useState("");

  // Config
  const cfgAtual = configs.items[0];
  const [razao, setRazao] = useState(cfgAtual?.razao_social || "ADS Control · Home Care");
  const [cnpj, setCnpj] = useState(cfgAtual?.cnpj || "");
  const [farmRt, setFarmRt] = useState(cfgAtual?.farmaceutico_rt || "");
  const [crf, setCrf] = useState(cfgAtual?.crf || "");
  const [diasVal, setDiasVal] = useState(String(cfgAtual?.alerta_validade_dias || 30));

  const logsFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return auditoria.items.filter((a) =>
      !q ? true : `${a.setor} ${a.modulo} ${a.acao} ${a.protocolo} ${a.detalhe}`.toLowerCase().includes(q),
    );
  }, [auditoria.items, busca]);

  const abrirRnc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tituloRnc.trim()) return;
    const codigo = `RNC-${new Date().getFullYear()}-${String(rncs.items.length + 1).padStart(3, "0")}`;
    await rncs.salvar({
      codigo,
      setor: setorRnc,
      titulo: tituloRnc.trim(),
      gravidade: gravRnc,
      status: "aberta",
      plano_acao: planoRnc.trim(),
      responsavel: respRnc.trim(),
    });
    await registrarAuditoria({
      setor: "Gestão Geral",
      modulo: "Qualidade (RNC)",
      acao: "Não conformidade aberta",
      protocolo: codigo,
      detalhe: `${tituloRnc.trim()} · Setor: ${setorRnc}`,
    });
    toast.success(`RNC ${codigo} registrada!`);
    setTituloRnc("");
    setPlanoRnc("");
  };

  const salvarConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await configs.salvar({
      id: cfgAtual?.id || "institucional",
      created_at: cfgAtual?.created_at,
      razao_social: razao.trim(),
      cnpj: cnpj.trim(),
      farmaceutico_rt: farmRt.trim(),
      crf: crf.trim(),
      alerta_validade_dias: Math.max(7, Number(diasVal) || 30),
    });
    toast.success("Configurações institucionais salvas em tempo real!");
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <ShieldCheck className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Auditoria, Qualidade & Configurações
            </h1>
            <p className="text-xs text-slate-500">
              Trilha de auditoria automática, gestão de não conformidades (RNC) e parâmetros da unidade
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setAba("auditoria")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold ${
              aba === "auditoria" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Trilha de Auditoria ({auditoria.items.length})
          </button>
          <button
            type="button"
            onClick={() => setAba("qualidade")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold ${
              aba === "qualidade" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Qualidade / RNC ({rncs.items.length})
          </button>
          <button
            type="button"
            onClick={() => setAba("config")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold ${
              aba === "config" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            Configurações
          </button>
        </div>
      </header>

      {aba === "auditoria" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Filtrar por setor, protocolo, ação ou detalhe..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-xs outline-none focus:border-[#C8A96A]"
              />
            </div>
            <ExportButtons
              filename="trilha-auditoria-adscontrol"
              title="Trilha de Auditoria · ADS CONTROL"
              rows={logsFiltrados}
              cols={[
                { header: "Data/Hora", accessor: (l) => new Date(l.created_at).toLocaleString("pt-BR") },
                { header: "Setor", accessor: (l) => l.setor },
                { header: "Módulo", accessor: (l) => l.modulo },
                { header: "Protocolo", accessor: (l) => l.protocolo || "—" },
                { header: "Ação", accessor: (l) => l.acao },
                { header: "Detalhe", accessor: (l) => l.detalhe },
              ]}
            />
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
            {logsFiltrados.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                Nenhum evento de auditoria registrado ainda. As operações de RD, estoque e retiradas aparecem aqui automaticamente.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Data/Hora</th>
                    <th className="px-4 py-2.5">Setor / Módulo</th>
                    <th className="px-4 py-2.5">Ação</th>
                    <th className="px-4 py-2.5">Detalhe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logsFiltrados.slice(0, 100).map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(l.created_at).toLocaleString("pt-BR")}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded-full bg-[#FAF3E0] px-2 py-0.5 text-[10px] font-semibold text-[#7A5E24]">
                          {l.setor}
                        </span>
                        <div className="mt-0.5 text-[11px] text-slate-500">{l.modulo}</div>
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-[#0F2747]">
                        {l.protocolo ? <span className="mr-1 font-mono text-[#8C6D2E]">{l.protocolo}</span> : null}
                        {l.acao}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{l.detalhe}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {aba === "qualidade" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          <form
            onSubmit={abrirRnc}
            className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3 text-xs"
          >
            <h2 className="text-sm font-bold text-[#0F2747]">Registrar Não Conformidade (RNC)</h2>
            <label className="block">
              <span className="font-semibold text-slate-700">Título da ocorrência *</span>
              <input
                value={tituloRnc}
                onChange={(e) => setTituloRnc(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="font-semibold text-slate-700">Setor</span>
                <select
                  value={setorRnc}
                  onChange={(e) => setSetorRnc(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  <option>Farmácia</option>
                  <option>Administrativo</option>
                  <option>Assistencial / Home Care</option>
                  <option>Financeiro</option>
                </select>
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Gravidade</span>
                <select
                  value={gravRnc}
                  onChange={(e) => setGravRnc(e.target.value as HcQualidadeRnc["gravidade"])}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  <option value="baixa">Baixa</option>
                  <option value="media">Média</option>
                  <option value="alta">Alta</option>
                  <option value="critica">Crítica</option>
                </select>
              </label>
            </div>
            <label className="block">
              <span className="font-semibold text-slate-700">Responsável</span>
              <input
                value={respRnc}
                onChange={(e) => setRespRnc(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Plano de ação corretiva</span>
              <textarea
                rows={3}
                value={planoRnc}
                onChange={(e) => setPlanoRnc(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F2747] py-2.5 font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5 text-[#D6B776]" />
              Abrir RNC
            </button>
          </form>

          <div className="lg:col-span-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-2">
            <h2 className="text-sm font-bold text-[#0F2747]">Registros de Qualidade ({rncs.items.length})</h2>
            {rncs.items.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">Nenhuma RNC registrada.</div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {rncs.items.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <span className="font-mono font-bold text-[#0F2747]">{r.codigo}</span> ·{" "}
                      <strong>{r.titulo}</strong>
                      <div className="text-[11px] text-slate-500">
                        {r.setor} · Gravidade: {r.gravidade} · Resp.: {r.responsavel || "—"}
                      </div>
                      {r.plano_acao && <div className="mt-0.5 text-[11px] text-slate-600">{r.plano_acao}</div>}
                    </div>
                    <select
                      value={r.status}
                      onChange={(e) =>
                        void rncs.salvar({ ...r, status: e.target.value as HcQualidadeRnc["status"] })
                      }
                      className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold"
                    >
                      <option value="aberta">Aberta</option>
                      <option value="em_tratativa">Em tratativa</option>
                      <option value="encerrada">Encerrada</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {aba === "config" && (
        <form
          onSubmit={salvarConfig}
          className="max-w-xl rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3 text-xs"
        >
          <h2 className="text-sm font-bold text-[#0F2747]">Parâmetros Institucionais da Unidade</h2>
          <label className="block">
            <span className="font-semibold text-slate-700">Razão Social / Nome da Unidade</span>
            <input
              value={razao}
              onChange={(e) => setRazao(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-semibold text-slate-700">CNPJ</span>
              <input
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Alerta de validade (dias)</span>
              <input
                type="number"
                min={7}
                value={diasVal}
                onChange={(e) => setDiasVal(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-semibold text-slate-700">Farmacêutico RT</span>
              <input
                value={farmRt}
                onChange={(e) => setFarmRt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">CRF</span>
              <input
                value={crf}
                onChange={(e) => setCrf(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#0F2747] px-5 py-2.5 font-semibold text-white hover:bg-[#16345C]"
          >
            Salvar Configurações
          </button>
        </form>
      )}
    </div>
  );
}
