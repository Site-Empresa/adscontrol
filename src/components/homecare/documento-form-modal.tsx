import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { getDownloadURL, ref as storageRef, uploadBytes } from "firebase/storage";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { firebaseStorage } from "@/integrations/firebase/client";
import {
  CATEGORIA_DOC_LABEL,
  type CategoriaDocumento,
  type HcDocumento,
  type HcPaciente,
} from "@/lib/homecare-store";
import {
  extrairDadosDocumentoPDF,
  tituloDoNomeArquivo,
  type DadosDocumentoExtraidos,
} from "@/lib/documento-pdf-parser";

export type DocumentoFormPayload = Omit<HcDocumento, "id" | "created_at" | "updated_at"> & {
  id?: string;
  created_at?: string;
};

type DocumentoFormModalProps = {
  open: boolean;
  onClose: () => void;
  pacienteFixo?: HcPaciente | null;
  pacientes?: HcPaciente[];
  docInicial?: HcDocumento | null;
  onSalvar: (payload: DocumentoFormPayload) => Promise<void>;
};

export function DocumentoFormModal({
  open,
  onClose,
  pacienteFixo,
  pacientes = [],
  docInicial,
  onSalvar,
}: DocumentoFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [lendoPdf, setLendoPdf] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [arquivo, setArquivo] = useState<File | null>(null);
  const [arquivoPreviewUrl, setArquivoPreviewUrl] = useState<string | null>(null);
  const [leitura, setLeitura] = useState<DadosDocumentoExtraidos | null>(null);
  const [mostrarTextoBruto, setMostrarTextoBruto] = useState(false);

  const [f, setF] = useState<Omit<HcDocumento, "id" | "created_at" | "updated_at">>({
    titulo: "",
    categoria: "prescricao",
    paciente_id: "",
    paciente_nome: "",
    arquivo_nome: "",
    arquivo_url: "",
    arquivo_path: "",
    validade: "",
    observacoes: "",
  });

  useEffect(() => {
    return () => {
      if (arquivoPreviewUrl) URL.revokeObjectURL(arquivoPreviewUrl);
    };
  }, [arquivoPreviewUrl]);

  useEffect(() => {
    if (!open) return;
    setArquivo(null);
    setLeitura(null);
    setMostrarTextoBruto(false);
    if (arquivoPreviewUrl) {
      URL.revokeObjectURL(arquivoPreviewUrl);
      setArquivoPreviewUrl(null);
    }

    if (docInicial) {
      setF({
        titulo: docInicial.titulo,
        categoria: docInicial.categoria,
        paciente_id: docInicial.paciente_id,
        paciente_nome: docInicial.paciente_nome,
        arquivo_nome: docInicial.arquivo_nome,
        arquivo_url: docInicial.arquivo_url,
        arquivo_path: docInicial.arquivo_path,
        validade: docInicial.validade,
        observacoes: docInicial.observacoes,
      });
    } else {
      setF({
        titulo: "",
        categoria: "prescricao",
        paciente_id: pacienteFixo?.id ?? "",
        paciente_nome: pacienteFixo?.nome ?? "",
        arquivo_nome: "",
        arquivo_url: "",
        arquivo_path: "",
        validade: "",
        observacoes: "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, docInicial?.id, pacienteFixo?.id]);

  const processarArquivo = async (file: File) => {
    const ehPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const ehImagem = file.type.startsWith("image/");
    if (!ehPdf && !ehImagem) {
      toast.error("Envie um arquivo PDF ou imagem (JPG, PNG, WEBP).");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error("Arquivo muito grande. O limite é de 25 MB.");
      return;
    }

    if (arquivoPreviewUrl) URL.revokeObjectURL(arquivoPreviewUrl);
    const localUrl = URL.createObjectURL(file);
    setArquivo(file);
    setArquivoPreviewUrl(localUrl);
    setLeitura(null);

    if (!ehPdf) {
      setF((prev) => ({
        ...prev,
        titulo: prev.titulo || tituloDoNomeArquivo(file.name),
        arquivo_nome: file.name,
      }));
      toast.success("Imagem anexada! Confira os dados e salve o documento.");
      return;
    }

    setLendoPdf(true);
    try {
      const dados = await extrairDadosDocumentoPDF(file);
      setLeitura(dados);

      if (dados.textoExtraido && dados.camposDetectados.length > 0) {
        setF((prev) => ({
          ...prev,
          titulo: prev.titulo || dados.titulo || tituloDoNomeArquivo(file.name),
          categoria: dados.categoria || prev.categoria,
          validade: dados.validade || prev.validade,
          observacoes: dados.observacoes
            ? prev.observacoes && !prev.observacoes.includes(dados.observacoes)
              ? `${prev.observacoes}\n${dados.observacoes}`
              : dados.observacoes
            : prev.observacoes,
          arquivo_nome: file.name,
        }));
        toast.success(`PDF lido! ${dados.camposDetectados.length} campo(s) preenchido(s) automaticamente.`);
      } else {
        setF((prev) => ({
          ...prev,
          titulo: prev.titulo || tituloDoNomeArquivo(file.name),
          arquivo_nome: file.name,
        }));
        toast.warning("PDF anexado, mas sem texto selecionável (escaneado). Complete os campos manualmente.");
      }
    } catch {
      setF((prev) => ({
        ...prev,
        titulo: prev.titulo || tituloDoNomeArquivo(file.name),
        arquivo_nome: file.name,
      }));
      toast.error("Não foi possível ler o PDF automaticamente, mas o arquivo continua anexado.");
    } finally {
      setLendoPdf(false);
    }
  };

  const removerAnexo = () => {
    setArquivo(null);
    setLeitura(null);
    setMostrarTextoBruto(false);
    if (arquivoPreviewUrl) {
      URL.revokeObjectURL(arquivoPreviewUrl);
      setArquivoPreviewUrl(null);
    }
    setF((prev) => ({ ...prev, arquivo_url: "", arquivo_nome: "", arquivo_path: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const selecionarPaciente = (pacId: string) => {
    const pac = pacientes.find((x) => x.id === pacId);
    setF((s) => ({
      ...s,
      paciente_id: pacId,
      paciente_nome: pac?.nome ?? "",
    }));
  };

  const aoSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.titulo.trim()) {
      toast.error("Informe o título do documento.");
      return;
    }

    setSalvando(true);
    try {
      let arquivo_url = f.arquivo_url || "";
      let arquivo_nome = f.arquivo_nome || "";
      let arquivo_path = f.arquivo_path || "";

      if (arquivo) {
        const safeName = arquivo.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `adscontrol/homecare-docs/${f.paciente_id || "geral"}/${Date.now()}-${safeName}`;
        const ref = storageRef(firebaseStorage, path);
        await uploadBytes(ref, arquivo, { contentType: arquivo.type || "application/octet-stream" });
        arquivo_url = await getDownloadURL(ref);
        arquivo_nome = arquivo.name;
        arquivo_path = path;
      }

      await onSalvar({
        ...f,
        titulo: f.titulo.trim(),
        arquivo_url,
        arquivo_nome,
        arquivo_path,
        id: docInicial?.id,
        created_at: docInicial?.created_at,
      });

      toast.success(docInicial ? "Documento atualizado em tempo real." : "Documento salvo no GED em tempo real!");
      onClose();
    } catch (err) {
      toast.error((err as Error).message || "Erro ao salvar documento.");
    } finally {
      setSalvando(false);
    }
  };

  const urlVisualizacao = arquivoPreviewUrl || f.arquivo_url || null;
  const nomeAnexoAtual = arquivo?.name || f.arquivo_nome || "";

  return (
    <Modal
      open={open}
      onClose={onClose}
      closeOnBackdrop={false}
      title={docInicial ? "Editar documento" : "Anexar / Novo documento"}
      description={
        pacienteFixo
          ? `Paciente: ${pacienteFixo.nome} · Anexe PDF ou imagem para leitura automática`
          : "Anexe PDF ou imagem — o leitor preenche automaticamente os dados do documento"
      }
      size="lg"
    >
      <form onSubmit={aoSalvar} className="space-y-4">
        {/* Dropzone + Leitor Inteligente */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setArrastando(true);
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastando(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void processarArquivo(file);
          }}
          className={`rounded-2xl border-2 border-dashed p-4 transition ${
            arrastando
              ? "border-[#C8A96A] bg-[#C8A96A]/10"
              : "border-slate-200 bg-slate-50/70 hover:border-[#C8A96A]/70"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf,image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processarArquivo(file);
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0F2747] text-[#D8B978]">
                {lendoPdf ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
              </div>
              <div>
                <p className="text-xs font-bold text-[#0F2747]">
                  {lendoPdf
                    ? "Lendo PDF e preparando o documento..."
                    : "Anexar Documento PDF ou Imagem (Leitor Inteligente)"}
                </p>
                <p className="text-[11px] text-slate-500">
                  Arraste aqui ou selecione o arquivo — PDFs são lidos automaticamente (até 25 MB).
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={lendoPdf}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2747] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#163661] disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5 text-[#D8B978]" />
              {nomeAnexoAtual ? "Trocar arquivo" : "Selecionar arquivo"}
            </button>
          </div>

          {nomeAnexoAtual && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4 w-4 shrink-0 text-[#B8924A]" />
                <span className="truncate font-semibold text-[#0F2747]">{nomeAnexoAtual}</span>
              </div>
              <div className="flex items-center gap-2">
                {urlVisualizacao && (
                  <a
                    href={urlVisualizacao}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Abrir arquivo
                  </a>
                )}
                <button
                  type="button"
                  onClick={removerAnexo}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3 w-3" />
                  Remover
                </button>
              </div>
            </div>
          )}

          {leitura && (
            <div className="mt-3">
              {leitura.textoExtraido && leitura.camposDetectados.length > 0 ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-[11px] text-emerald-900">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Leitura concluída — campos preenchidos:
                    </span>
                    <button
                      type="button"
                      onClick={() => setMostrarTextoBruto((v) => !v)}
                      className="font-semibold text-emerald-700 underline"
                    >
                      {mostrarTextoBruto ? "Ocultar texto lido" : "Ver texto lido do PDF"}
                    </button>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {leitura.camposDetectados.map((c) => (
                      <span
                        key={c}
                        className="rounded-full border border-emerald-200 bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-800"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-[11px] text-amber-900">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    PDF escaneado (sem texto selecionável). O arquivo será salvo anexado — complete os campos abaixo.
                  </span>
                </div>
              )}

              {mostrarTextoBruto && leitura.textoBruto && (
                <pre className="mt-2 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-2.5 font-mono text-[10.5px] text-slate-600">
                  {leitura.textoBruto.slice(0, 3500)}
                </pre>
              )}
            </div>
          )}
        </div>

        {/* Campos do Documento */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field label="Título do documento *">
              <Input
                required
                value={f.titulo}
                onChange={(e) => setF((s) => ({ ...s, titulo: e.target.value }))}
                placeholder="Ex.: Prescrição médica · Laudo neurológico · Termo de consentimento"
              />
            </Field>
          </div>

          <Field label="Categoria">
            <Select
              value={f.categoria}
              onChange={(e) => setF((s) => ({ ...s, categoria: e.target.value as CategoriaDocumento }))}
            >
              {(Object.keys(CATEGORIA_DOC_LABEL) as CategoriaDocumento[]).map((k) => (
                <option key={k} value={k}>
                  {CATEGORIA_DOC_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Validade / Próxima revisão">
            <Input
              type="date"
              value={f.validade}
              onChange={(e) => setF((s) => ({ ...s, validade: e.target.value }))}
            />
          </Field>

          <div className="md:col-span-2">
            {pacienteFixo ? (
              <Field label="Paciente vinculado">
                <Input value={pacienteFixo.nome} disabled className="bg-slate-100 font-semibold" />
              </Field>
            ) : (
              <Field label="Paciente vinculado (opcional)">
                <Select value={f.paciente_id} onChange={(e) => selecionarPaciente(e.target.value)}>
                  <option value="">Documento geral (sem paciente específico)</option>
                  {pacientes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
          </div>
        </div>

        <Field label="Observações / Resumo">
          <textarea
            rows={3}
            value={f.observacoes}
            onChange={(e) => setF((s) => ({ ...s, observacoes: e.target.value }))}
            placeholder="CID, médico responsável, observações do documento…"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A]"
          />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvando || lendoPdf}>
            {salvando ? "Salvando documento…" : docInicial ? "Salvar alterações" : "Salvar documento"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
