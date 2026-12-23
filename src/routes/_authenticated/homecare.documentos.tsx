import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { ExternalLink, FileText, FolderArchive, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { ref as storageRef, deleteObject } from "firebase/storage";
import { firebaseStorage } from "@/integrations/firebase/client";
import { DocumentoFormModal } from "@/components/homecare/documento-form-modal";
import {
  useHcCollection,
  CATEGORIA_DOC_LABEL,
  type HcDocumento,
  type HcPaciente,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/documentos")({
  component: DocumentosPage,
});

const fmtData = (d?: string) => (d ? d.split("-").reverse().join("/") : "—");

function DocumentosPage() {
  const docs = useHcCollection<HcDocumento>("documentos");
  const pacientes = useHcCollection<HcPaciente>("pacientes");

  const [busca, setBusca] = useState("");
  const [catFiltro, setCatFiltro] = useState("todos");
  const [aberto, setAberto] = useState(false);
  const [docEditando, setDocEditando] = useState<HcDocumento | null>(null);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return docs.items.filter((d) => {
      if (catFiltro !== "todos" && d.categoria !== catFiltro) return false;
      if (!q) return true;
      return `${d.titulo} ${d.paciente_nome} ${d.arquivo_nome} ${d.observacoes}`
        .toLowerCase()
        .includes(q);
    });
  }, [docs.items, busca, catFiltro]);

  const abrirNovo = () => {
    setDocEditando(null);
    setAberto(true);
  };

  const abrirEdicao = (d: HcDocumento) => {
    setDocEditando(d);
    setAberto(true);
  };

  const aoExcluir = async (d: HcDocumento) => {
    if (!window.confirm(`Remover o documento "${d.titulo}"?`)) return;
    try {
      await docs.remover(d.id);
      if (d.arquivo_path) {
        void deleteObject(storageRef(firebaseStorage, d.arquivo_path)).catch(() => {});
      }
      toast.info("Documento removido.");
    } catch {
      toast.error("Erro ao remover documento.");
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
            <FolderArchive className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Documentos & POPs (GED)
            </h1>
            <p className="text-xs text-slate-500">
              Prescrições, protocolos operacionais, termos e laudos na nuvem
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
          Novo documento
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por título, paciente ou nome do arquivo…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A] focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(["todos", "prescricao", "pop", "termo", "laudo", "outro"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFiltro(cat)}
              className={`rounded-full px-3 py-1 font-medium transition ${
                catFiltro === cat
                  ? "bg-[#0F2747] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-[#C8A96A]"
              }`}
            >
              {cat === "todos" ? "Todos" : CATEGORIA_DOC_LABEL[cat]}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        {docs.loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando documentos…</p>
        ) : filtrados.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Nenhum documento arquivado. Clique em <strong>+ Novo documento</strong> para enviar.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtrados.map((d) => (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-slate-50/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#FAF3E0] text-[#8C6D2E]">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[#0F2747]">{d.titulo}</div>
                    <div className="truncate text-[11px] text-slate-500">
                      {CATEGORIA_DOC_LABEL[d.categoria]}
                      {d.paciente_nome ? ` · ${d.paciente_nome}` : ""}
                      {d.validade ? ` · Val.: ${fmtData(d.validade)}` : ""}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {d.arquivo_url && (
                    <a
                      href={d.arquivo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F2747] hover:bg-slate-50"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Abrir arquivo
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => abrirEdicao(d)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-[#0F2747] hover:bg-slate-50"
                  >
                    <Pencil className="h-3 w-3" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void aoExcluir(d)}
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

      <DocumentoFormModal
        open={aberto}
        onClose={() => setAberto(false)}
        pacientes={pacientes.items}
        docInicial={docEditando}
        onSalvar={async (payload) => {
          await docs.salvar(payload);
        }}
      />
    </div>
  );
}
