import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  AlertTriangle,
} from "lucide-react";
import { getDownloadURL, ref as storageRef, uploadBytes } from "firebase/storage";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { CampoMoeda } from "@/components/financeiro/campo-moeda";
import { hoje } from "@/components/financeiro/fin-shared-utils";
import { firebaseStorage } from "@/integrations/firebase/client";
import {
  COMPLEXIDADE_LABEL,
  STATUS_PAD_LABEL,
  type ComplexidadePad,
  type HcPaciente,
  type HcPad,
  type StatusPad,
} from "@/lib/homecare-store";
import { extrairDadosPadPDF, type DadosPadExtraidos } from "@/lib/pad-pdf-parser";

export type PadFormPayload = Omit<HcPad, "id" | "created_at" | "updated_at"> & {
  id?: string;
  created_at?: string;
};

type PadFormModalProps = {
  open: boolean;
  onClose: () => void;
  pacienteFixo?: HcPaciente | null;
  pacientes?: HcPaciente[];
  padInicial?: HcPad | null;
  totalPads?: number;
  onSalvar: (payload: PadFormPayload) => Promise<void>;
};

export function PadFormModal({
  open,
  onClose,
  pacienteFixo,
  pacientes = [],
  padInicial,
  totalPads = 0,
  onSalvar,
}: PadFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [lendoPdf, setLendoPdf] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [arquivoPdf, setArquivoPdf] = useState<File | null>(null);
  const [arquivoPreviewUrl, setArquivoPreviewUrl] = useState<string | null>(null);
  const [leitura, setLeitura] = useState<DadosPadExtraidos | null>(null);
  const [mostrarTextoBruto, setMostrarTextoBruto] = useState(false);

  const [f, setF] = useState<Omit<HcPad, "id" | "created_at" | "updated_at">>({
    paciente_id: "",
    paciente_nome: "",
    numero: "",
    convenio: "",
    complexidade: "media",
    status: "ativo",
    data_inicio: hoje(),
    data_renovacao: "",
    valor_mensal: 0,
    servicos: "",
    observacoes: "",
    anexo_url: "",
    anexo_nome: "",
    anexo_path: "",
  });

  useEffect(() => {
    return () => {
      if (arquivoPreviewUrl) URL.revokeObjectURL(arquivoPreviewUrl);
    };
  }, [arquivoPreviewUrl]);

  useEffect(() => {
    if (!open) return;
    setArquivoPdf(null);
    setLeitura(null);
    setMostrarTextoBruto(false);
    if (arquivoPreviewUrl) {
      URL.revokeObjectURL(arquivoPreviewUrl);
      setArquivoPreviewUrl(null);
    }

    if (padInicial) {
      setF({
        paciente_id: padInicial.paciente_id,
        paciente_nome: padInicial.paciente_nome,
        numero: padInicial.numero,
        convenio: padInicial.convenio,
        complexidade: padInicial.complexidade,
        status: padInicial.status,
        data_inicio: padInicial.data_inicio,
        data_renovacao: padInicial.data_renovacao,
        valor_mensal: padInicial.valor_mensal,
        servicos: padInicial.servicos,
        observacoes: padInicial.observacoes,
        anexo_url: padInicial.anexo_url || "",
        anexo_nome: padInicial.anexo_nome || "",
        anexo_path: padInicial.anexo_path || "",
      });
    } else {
      const pac = pacienteFixo ?? pacientes[0] ?? null;
      setF({
        paciente_id: pac?.id ?? "",
        paciente_nome: pac?.nome ?? "",
        numero: `PAD-${new Date().getFullYear()}-${String(totalPads + 1).padStart(3, "0")}`,
        convenio: pac?.convenio ?? "",
        complexidade: "media",
        status: "ativo",
        data_inicio: hoje(),
        data_renovacao: "",
        valor_mensal: 0,
        servicos: "",
        observacoes: "",
        anexo_url: "",
        anexo_nome: "",
        anexo_path: "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, padInicial?.id, pacienteFixo?.id]);

  const processarPdf = async (file: File) => {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Envie um arquivo em formato PDF.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error("PDF muito grande. O limite é de 25 MB.");
      return;
    }

    if (arquivoPreviewUrl) URL.revokeObjectURL(arquivoPreviewUrl);
    const localUrl = URL.createObjectURL(file);
    setArquivoPdf(file);
    setArquivoPreviewUrl(localUrl);
    setLendoPdf(true);
    setLeitura(null);

    try {
      const dados = await extrairDadosPadPDF(file);
      setLeitura(dados);

      if (dados.textoExtraido && dados.camposDetectados.length > 0) {
        setF((prev) => ({
          ...prev,
          numero: dados.numero || prev.numero,
          convenio: dados.convenio || prev.convenio,
          complexidade: dados.complexidade || prev.complexidade,
          data_inicio: dados.data_inicio || prev.data_inicio,
          data_renovacao: dados.data_renovacao || prev.data_renovacao,
          valor_mensal: dados.valor_mensal ?? prev.valor_mensal,
          servicos: dados.servicos || prev.servicos,
          observacoes: dados.observacoes
            ? prev.observacoes && !prev.observacoes.includes(dados.observacoes)
              ? `${prev.observacoes}\n${dados.observacoes}`
              : dados.observacoes
            : prev.observacoes,
          anexo_nome: file.name,
        }));
        toast.success(`PDF lido! ${dados.camposDetectados.length} campo(s) preenchido(s) automaticamente.`);
      } else if (dados.textoExtraido) {
        setF((prev) => ({ ...prev, anexo_nome: file.name }));
        toast.info("PDF anexado e lido. Confira e complete os campos do PAD.");
      } else {
        setF((prev) => ({ ...prev, anexo_nome: file.name }));
        toast.warning("PDF anexado, mas parece ser escaneado (sem texto selecionável). Preencha os campos manualmente.");
      }
    } catch {
      toast.error("Não foi possível ler o PDF automaticamente, mas o arquivo continua anexado.");
    } finally {
      setLendoPdf(false);
    }
  };

  const removerAnexo = () => {
    setArquivoPdf(null);
    setLeitura(null);
    setMostrarTextoBruto(false);
    if (arquivoPreviewUrl) {
      URL.revokeObjectURL(arquivoPreviewUrl);
      setArquivoPreviewUrl(null);
    }
    setF((prev) => ({ ...prev, anexo_url: "", anexo_nome: "", anexo_path: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const selecionarPaciente = (pacId: string) => {
    const pac = pacientes.find((x) => x.id === pacId);
    setF((s) => ({
      ...s,
      paciente_id: pacId,
      paciente_nome: pac?.nome ?? s.paciente_nome,
      convenio: pac?.convenio || s.convenio,
    }));
  };

  const aoSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.paciente_nome.trim()) {
      toast.error("Selecione ou informe o nome do paciente.");
      return;
    }

    setSalvando(true);
    try {
      let anexo_url = f.anexo_url || "";
      let anexo_nome = f.anexo_nome || "";
      let anexo_path = f.anexo_path || "";

      if (arquivoPdf) {
        const safeName = arquivoPdf.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `adscontrol/pads/${f.paciente_id || "geral"}/${Date.now()}-${safeName}`;
        const ref = storageRef(firebaseStorage, path);
        await uploadBytes(ref, arquivoPdf, { contentType: "application/pdf" });
        anexo_url = await getDownloadURL(ref);
        anexo_nome = arquivoPdf.name;
        anexo_path = path;
      }

      await onSalvar({
        ...f,
        paciente_nome: f.paciente_nome.trim(),
        anexo_url: anexo_url || undefined,
        anexo_nome: anexo_nome || undefined,
        anexo_path: anexo_path || undefined,
        id: padInicial?.id,
        created_at: padInicial?.created_at,
      });

      toast.success(padInicial ? "PAD atualizado em tempo real." : "PAD cadastrado com sucesso!");
      onClose();
    } catch (err) {
      toast.error((err as Error).message || "Erro ao salvar PAD.");
    } finally {
      setSalvando(false);
    }
  };

  const urlVisualizacao = arquivoPreviewUrl || f.anexo_url || null;
  const nomeAnexoAtual = arquivoPdf?.name || f.anexo_nome || "";

  return (
    <Modal
      open={open}
      onClose={onClose}
      closeOnBackdrop={false}
      title={padInicial ? `Editar PAD ${padInicial.numero || ""}` : "Anexar / Novo PAD"}
      description={
        pacienteFixo
          ? `Paciente: ${pacienteFixo.nome} · Anexe o PDF para preenchimento automático`
          : "Anexe o PDF do PAD para leitura automática ou preencha manualmente"
      }
      size="lg"
    >
      <form onSubmit={aoSalvar} className="space-y-4">
        {/* Área de Upload + Leitor Inteligente de PDF */}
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
            if (file) void processarPdf(file);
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
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processarPdf(file);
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
                    ? "Lendo PDF e preparando o PAD..."
                    : "Anexar PDF do PAD (Leitor Inteligente)"}
                </p>
                <p className="text-[11px] text-slate-500">
                  Arraste o arquivo PDF aqui ou clique para selecionar — o sistema lê e pré-preenche os dados (até 25 MB).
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
              {nomeAnexoAtual ? "Trocar PDF" : "Selecionar PDF"}
            </button>
          </div>

          {/* Arquivo anexado */}
          {nomeAnexoAtual && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4 w-4 shrink-0 text-rose-600" />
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
                    Abrir PDF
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

          {/* Feedback da leitura automática */}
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
                        className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-[11px] text-amber-900 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    {leitura.textoExtraido
                      ? "Texto extraído, mas sem campos padronizados detectados. Confira e preencha abaixo."
                      : "PDF escaneado (imagem sem texto). O arquivo será salvo anexado — preencha os campos abaixo."}
                  </span>
                  {leitura.textoExtraido && (
                    <button
                      type="button"
                      onClick={() => setMostrarTextoBruto((v) => !v)}
                      className="shrink-0 font-semibold text-amber-800 underline"
                    >
                      {mostrarTextoBruto ? "Ocultar" : "Ver texto"}
                    </button>
                  )}
                </div>
              )}

              {mostrarTextoBruto && leitura.textoBruto && (
                <pre className="mt-2 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-2.5 text-[10.5px] text-slate-600 font-mono">
                  {leitura.textoBruto.slice(0, 3500)}
                </pre>
              )}
            </div>
          )}
        </div>

        {/* Campos do Formulário do PAD */}
        <div className="grid gap-3 md:grid-cols-2">
          {pacienteFixo ? (
            <Field label="Paciente">
              <Input value={pacienteFixo.nome} disabled className="bg-slate-100 font-semibold" />
            </Field>
          ) : (
            <Field label="Paciente *">
              {pacientes.length > 0 ? (
                <Select value={f.paciente_id} onChange={(e) => selecionarPaciente(e.target.value)}>
                  <option value="">Selecione o paciente…</option>
                  {pacientes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  required
                  value={f.paciente_nome}
                  onChange={(e) => setF((s) => ({ ...s, paciente_nome: e.target.value }))}
                  placeholder="Nome do paciente"
                />
              )}
            </Field>
          )}

          <Field label="Número do PAD">
            <Input
              value={f.numero}
              onChange={(e) => setF((s) => ({ ...s, numero: e.target.value }))}
              placeholder="PAD-2026-001"
            />
          </Field>

          <Field label="Convênio / Operadora">
            <Input
              value={f.convenio}
              onChange={(e) => setF((s) => ({ ...s, convenio: e.target.value }))}
              placeholder="Unimed, Bradesco, Particular…"
            />
          </Field>

          <Field label="Complexidade">
            <Select
              value={f.complexidade}
              onChange={(e) => setF((s) => ({ ...s, complexidade: e.target.value as ComplexidadePad }))}
            >
              {(Object.keys(COMPLEXIDADE_LABEL) as ComplexidadePad[]).map((k) => (
                <option key={k} value={k}>
                  {COMPLEXIDADE_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Data de início">
            <Input
              type="date"
              value={f.data_inicio}
              onChange={(e) => setF((s) => ({ ...s, data_inicio: e.target.value }))}
            />
          </Field>

          <Field label="Data de renovação / revisão">
            <Input
              type="date"
              value={f.data_renovacao}
              onChange={(e) => setF((s) => ({ ...s, data_renovacao: e.target.value }))}
            />
          </Field>

          <Field label="Valor mensal (R$)">
            <CampoMoeda
              aria-label="Valor mensal (R$)"
              valor={f.valor_mensal}
              onValor={(v) => setF((s) => ({ ...s, valor_mensal: v ?? 0 }))}
            />
          </Field>

          <Field label="Status">
            <Select
              value={f.status}
              onChange={(e) => setF((s) => ({ ...s, status: e.target.value as StatusPad }))}
            >
              {(Object.keys(STATUS_PAD_LABEL) as StatusPad[]).map((k) => (
                <option key={k} value={k}>
                  {STATUS_PAD_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Serviços / Equipe / Procedimentos inclusos">
          <textarea
            rows={3}
            value={f.servicos}
            onChange={(e) => setF((s) => ({ ...s, servicos: e.target.value }))}
            placeholder="Ex.: Técnico 24h, Fisioterapia 3x/semana, Visita médica semanal, Oxigenoterapia…"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A]"
          />
        </Field>

        <Field label="Observações clínicas / CID">
          <textarea
            rows={2}
            value={f.observacoes}
            onChange={(e) => setF((s) => ({ ...s, observacoes: e.target.value }))}
            placeholder="Observações do plano, CID, médico solicitante…"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A]"
          />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvando || lendoPdf}>
            {salvando ? "Salvando PAD…" : padInicial ? "Salvar alterações" : "Salvar PAD"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
