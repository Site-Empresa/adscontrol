import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Landmark,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useCorp } from "@/components/corp/corp-context";
import { supabase } from "@/integrations/supabase/client";
import { CampoMoeda } from "@/components/financeiro/campo-moeda";
import { PagamentoBoletoInline, PagarBoletoModal, type DadosPagamentoBoleto } from "@/components/financeiro/pagar-boleto-modal";
import { useFinanceiro, hoje, moeda, meta, erro } from "@/components/financeiro/fin-shared-utils";
import {
  extrairDadosBoletoPDF,
  encontrarContraparteDoBoleto,
  type DadosBoletoExtraidos,
} from "@/lib/boleto-parser";
import { cnpjValido } from "@/lib/fin-ia-core";
import type { Json } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/financeiro/leitura-ia")({
  head: () => meta("Leitura Inteligente · FINANCEIRO"),
  component: LeituraInteligente,
});

type FormRevisao = {
  tipo: "pagar" | "receber";
  descricao: string;
  fornecedor_nome: string;
  cnpj_cpf: string;
  valor: number;
  data_vencimento: string;
  data_emissao: string;
  numero_documento: string;
  linha_digitavel: string;
  categoria_id: string;
  centro_custo_id: string;
  contraparte_id: string;
  conta_bancaria_id: string;
  ja_pago: boolean;
  data_pagamento: string;
  observacao: string;
};

const fmtData = (d?: string | null) => (d ? d.split("-").reverse().join("/") : "—");

function LeituraInteligente() {
  const { empresa, podeEscrever } = useCorp();
  const q = useFinanceiro();
  const qc = useQueryClient();

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [arquivoUrl, setArquivoUrl] = useState<string | null>(null);
  const [boleto, setBoleto] = useState<DadosBoletoExtraidos | null>(null);
  const [form, setForm] = useState<FormRevisao | null>(null);
  const [pagarModal, setPagarModal] = useState<DadosPagamentoBoleto | null>(null);

  useEffect(() => {
    return () => {
      if (arquivoUrl) URL.revokeObjectURL(arquivoUrl);
    };
  }, [arquivoUrl]);

  const contrapartes = q.data?.contrapartes ?? [];
  const categorias = q.data?.categorias ?? [];
  const centros = q.data?.centros ?? [];
  const contas = (q.data?.contas ?? []).filter((c) => c.ativa);
  const lancamentos = q.data?.lancamentos ?? [];

  const processarArquivo = async (file: File) => {
    if (file.size > 15 * 1024 * 1024) {
      toast.error("Arquivo muito grande. O limite é de 15 MB.");
      return;
    }

    if (arquivoUrl) URL.revokeObjectURL(arquivoUrl);
    const url = URL.createObjectURL(file);
    setArquivo(file);
    setArquivoUrl(url);
    setLendo(true);

    try {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      let dados: DadosBoletoExtraidos;

      if (isPdf) {
        dados = await extrairDadosBoletoPDF(file);
      } else {
        const base = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
        dados = {
          arquivo: file.name,
          linhaDigitavel: null,
          linhaDigitavelFormatada: null,
          codigoBanco: null,
          banco: null,
          beneficiario: null,
          cnpjBeneficiario: null,
          pagador: null,
          valor: null,
          dataVencimento: null,
          dataEmissao: null,
          numeroDocumento: base,
          nossoNumero: null,
          descricaoSugerida: `Documento · ${base}`,
          observacaoSugerida: "",
          textoExtraido: false,
        };
      }

      setBoleto(dados);
      const contraparteId = encontrarContraparteDoBoleto(
        dados,
        contrapartes.filter((c) => c.ativo),
      );

      setForm({
        tipo: "pagar",
        descricao: dados.descricaoSugerida,
        fornecedor_nome: dados.beneficiario ?? "",
        cnpj_cpf: dados.cnpjBeneficiario ?? "",
        valor: dados.valor ?? 0,
        data_vencimento: dados.dataVencimento ?? hoje(),
        data_emissao: dados.dataEmissao ?? hoje(),
        numero_documento: dados.numeroDocumento ?? "",
        linha_digitavel: dados.linhaDigitavelFormatada ?? "",
        categoria_id: "",
        centro_custo_id: "",
        contraparte_id: contraparteId ?? "",
        conta_bancaria_id: contas[0]?.id ?? "",
        ja_pago: false,
        data_pagamento: hoje(),
        observacao: dados.observacaoSugerida,
      });

      if (isPdf && dados.textoExtraido) {
        toast.success("Documento lido com sucesso! Revise os dados e aprove para lançar.");
      } else if (isPdf) {
        toast.warning("PDF sem texto selecionável (imagem escaneada). Confira e preencha os campos manualmente.");
      } else {
        toast.info("Imagem anexada. Preencha os campos para criar o lançamento.");
      }
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível ler este arquivo automaticamente.");
    } finally {
      setLendo(false);
    }
  };

  const limparLeitura = () => {
    if (arquivoUrl) URL.revokeObjectURL(arquivoUrl);
    setArquivo(null);
    setArquivoUrl(null);
    setBoleto(null);
    setForm(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const alertas = useMemo(() => {
    if (!form) return [];
    const list: string[] = [];
    const h = hoje();
    const ativos = lancamentos.filter((l) => l.status !== "cancelado");
    const dup = ativos.some(
      (l) =>
        (!!form.numero_documento && l.documento_numero === form.numero_documento) ||
        (!!form.valor &&
          Math.abs(Number(l.valor) - form.valor) < 0.01 &&
          l.data_vencimento === form.data_vencimento &&
          !!form.contraparte_id &&
          l.contraparte_id === form.contraparte_id),
    );
    if (dup) list.push("Possível duplicidade: já existe um lançamento semelhante com este documento, valor ou vencimento.");
    if (form.data_vencimento && form.data_vencimento < h) list.push("Data de vencimento no passado.");
    const cnpjDig = form.cnpj_cpf.replace(/\D/g, "");
    if (cnpjDig.length === 14 && !cnpjValido(form.cnpj_cpf)) list.push("CNPJ com dígitos verificadores inválidos.");
    return list;
  }, [form, lancamentos]);

  const salvarLancamento = useMutation({
    mutationFn: async () => {
      if (!podeEscrever) throw new Error("Sem permissão para criar lançamentos.");
      if (!form) throw new Error("Nenhum documento em revisão.");
      if (!form.descricao.trim()) throw new Error("Informe a descrição.");
      if (!form.valor || form.valor <= 0) throw new Error("Informe um valor maior que zero.");
      if (!form.data_vencimento) throw new Error("Informe a data de vencimento.");

      if (alertas.length > 0 && !window.confirm(`${alertas.join("\n")}\n\nDeseja criar o lançamento mesmo assim?`)) {
        throw new Error("Operação cancelada pelo usuário.");
      }

      const anexos: Json[] = [];
      if (arquivo) {
        const path = `${empresa.id}/lancamentos/${crypto.randomUUID()}-${arquivo.name.replace(/[^\w.-]/g, "_")}`;
        const up = await supabase.storage.from("financeiro-docs").upload(path, arquivo);
        if (up.error) throw up.error;
        anexos.push({
          nome: arquivo.name,
          path,
          mime: arquivo.type,
          tamanho: arquivo.size,
          enviado_em: new Date().toISOString(),
        });
      }

      const obsFinal = [
        form.observacao.trim(),
        form.linha_digitavel && !form.observacao.includes(form.linha_digitavel)
          ? `Linha digitável: ${form.linha_digitavel}`
          : "",
      ]
        .filter(Boolean)
        .join(" | ");

      const { data: inserted, error } = await supabase
        .from("fin_lancamentos")
        .insert({
          empresa_id: empresa.id,
          tipo: form.tipo,
          descricao: form.descricao.trim(),
          valor: form.valor,
          status: "aberto",
          data_vencimento: form.data_vencimento,
          data_emissao: form.data_emissao || hoje(),
          data_competencia: form.data_emissao || form.data_vencimento,
          documento_numero: form.numero_documento.trim() || null,
          forma_pagamento: form.linha_digitavel ? "Boleto" : null,
          conta_bancaria_id: form.conta_bancaria_id || null,
          categoria_id: form.categoria_id || null,
          centro_custo_id: form.centro_custo_id || null,
          contraparte_id: form.contraparte_id || null,
          observacao: obsFinal || null,
          parcela_numero: 1,
          parcela_total: 1,
          recorrencia: "nenhuma",
          origem: "ia",
          anexos,
        })
        .select("id")
        .single();

      if (error) throw error;

      if (form.ja_pago && inserted?.id) {
        const baixa = await supabase.rpc("fin_registrar_baixa", {
          _lancamento: inserted.id,
          _data: form.data_pagamento || hoje(),
          _valor: form.valor,
          _juros: 0,
          _desconto: 0,
          _conta: form.conta_bancaria_id || "",
          _forma: form.linha_digitavel ? "Boleto" : "Outro",
          _observacao: "Quitado na leitura inteligente",
          _chave: crypto.randomUUID(),
        });
        if (baixa.error) throw baixa.error;
      }
    },
    onSuccess: () => {
      toast.success(
        form?.ja_pago
          ? form.tipo === "receber"
            ? "Lançamento salvo como recebido!"
            : "Lançamento salvo como pago!"
          : "Lançamento criado com sucesso em Contas a Pagar e Receber!",
      );
      limparLeitura();
      void q.refresh();
      void qc.invalidateQueries({ queryKey: ["fin-sidebar-badges", empresa.id] });
    },
    onError: (e) => toast.error(erro(e)),
  });

  const copiarLinha = async (texto: string) => {
    const limpo = texto.replace(/\D/g, "") || texto;
    if (!limpo) return;
    try {
      await navigator.clipboard.writeText(limpo);
      toast.success("Linha digitável copiada!");
    } catch {
      toast.error("Não foi possível copiar.");
    }
  };

  const linhaLimpaAtual = (form?.linha_digitavel || boleto?.linhaDigitavel || "").replace(/\D/g, "");
  const categoriasFiltradas = categorias.filter(
    (c) => c.ativa && c.tipo === (form?.tipo === "receber" ? "receita" : "despesa"),
  );

  return (
    <div className="space-y-6">
      {/* CABEÇALHO LIMPO */}
      <header className="flex items-center gap-3">
        <div
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
          style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
        >
          <Sparkles className="h-5 w-5 text-[#D6B776]" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">Leitura Inteligente</h1>
          <p className="text-xs text-slate-500">
            Anexe um boleto, nota fiscal ou comprovante para extrair os dados e gerar o lançamento.
          </p>
        </div>
      </header>

      {/* ZONA DRAG & DROP HERO */}
      {podeEscrever && (
        <section
          onDragOver={(e) => {
            e.preventDefault();
            setArrastando(true);
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastando(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) void processarArquivo(dropped);
          }}
          className={`rounded-2xl border-2 border-dashed p-6 transition ${
            arrastando
              ? "border-[#C8A96A] bg-[#FAF3E0]/70"
              : "border-[#C8A96A]/70 bg-white hover:border-[#C8A96A] hover:bg-[#FAF8F3]/50"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void processarArquivo(f);
            }}
          />
          <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[#C8A96A]/50 bg-[#FAF3E0]">
                {lendo ? (
                  <Loader2 className="h-7 w-7 animate-spin text-[#B8924A]" />
                ) : (
                  <Upload className="h-7 w-7 text-[#B8924A]" />
                )}
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F2747]">
                  {lendo ? "Lendo documento…" : "Arraste um boleto, NF ou comprovante aqui"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  PDF, PNG, JPG ou WEBP até 15 MB · leitura automática de linha digitável, CNPJ, valor e vencimento
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={lendo}
              onClick={() => inputRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105 disabled:opacity-60"
              style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
            >
              <Upload className="h-4 w-4" />
              {arquivo ? "Trocar arquivo" : "Selecionar arquivo e ler"}
            </button>
          </div>
        </section>
      )}

      {/* WORKSPACE DE CONFERÊNCIA */}
      {form && boleto && (
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Esquerda: Resumo estruturado do boleto (sem expor PDF gigante) */}
          <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-200/80 bg-white shadow-2xs xl:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/60 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      boleto.textoExtraido ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-[#0F2747]">
                      {boleto.textoExtraido ? "Informações extraídas do boleto" : "Arquivo anexado"}
                    </h4>
                    <p className="truncate text-[11px] text-slate-500">
                      {boleto.arquivo} · arquivo protegido
                    </p>
                  </div>
                </div>
                {arquivoUrl && (
                  <a
                    href={arquivoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F2747] transition hover:bg-slate-50"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Abrir PDF
                  </a>
                )}
              </div>

              <div className="space-y-4 p-5 text-xs">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                  <div>
                    <dt className="text-[11px] text-slate-400">Beneficiário</dt>
                    <dd className="font-semibold text-[#0F2747]">
                      {boleto.beneficiario ?? "Não identificado"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">CNPJ</dt>
                    <dd className="font-mono font-medium text-[#0F2747]">
                      {boleto.cnpjBeneficiario ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">Banco</dt>
                    <dd className="font-medium text-[#0F2747]">
                      {boleto.banco
                        ? `${boleto.codigoBanco ? `${boleto.codigoBanco} - ` : ""}${boleto.banco}`
                        : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">Valor</dt>
                    <dd className="text-sm font-bold tabular-nums text-[#0F2747]">
                      {boleto.valor ? moeda(boleto.valor) : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">Vencimento</dt>
                    <dd className="font-semibold text-[#0F2747]">{fmtData(boleto.dataVencimento)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">Nº do documento</dt>
                    <dd className="font-mono font-medium text-[#0F2747]">
                      {boleto.numeroDocumento ?? "—"}
                    </dd>
                  </div>
                  {boleto.pagador && (
                    <div className="col-span-2">
                      <dt className="text-[11px] text-slate-400">Pagador</dt>
                      <dd className="font-medium text-[#0F2747]">{boleto.pagador}</dd>
                    </div>
                  )}
                  {boleto.linhaDigitavelFormatada && (
                    <div className="col-span-2">
                      <dt className="mb-1 text-[11px] text-slate-400">Linha digitável</dt>
                      <dd className="flex flex-wrap items-center gap-2">
                        <code className="flex-1 break-all rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-[#0F2747]">
                          {boleto.linhaDigitavelFormatada}
                        </code>
                        <button
                          type="button"
                          onClick={() => void copiarLinha(boleto.linhaDigitavelFormatada!)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-[#0F2747] hover:bg-slate-50"
                        >
                          <Copy className="h-3 w-3" />
                          Copiar
                        </button>
                      </dd>
                    </div>
                  )}
                </dl>

                {linhaLimpaAtual.length >= 44 && (
                  <div className="border-t border-slate-100 pt-3.5">
                    <PagamentoBoletoInline linhaDigitavel={linhaLimpaAtual} compacto />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Direita: Conferência dos dados extraídos */}
          <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs xl:col-span-7">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-[#0F2747]">Conferência dos dados extraídos</h3>
                <p className="text-xs text-slate-500">
                  Revise os campos abaixo antes de gerar o lançamento em Contas a Pagar e Receber
                </p>
              </div>
              <span className="rounded-full border border-[#C8A96A]/50 bg-[#FAF3E0] px-2.5 py-0.5 text-[11px] font-semibold text-[#7A5E24]">
                Pronto para lançar
              </span>
            </div>

            <div className="space-y-4 p-5 text-xs">
              {alertas.length > 0 && (
                <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900">
                  {alertas.map((a) => (
                    <p key={a} className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{a}</span>
                    </p>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Tipo de lançamento
                  </label>
                  <div className="inline-flex w-full rounded-xl border border-slate-200 bg-slate-50 p-1">
                    {(
                      [
                        ["pagar", "A pagar"],
                        ["receber", "A receber"],
                      ] as const
                    ).map(([v, label]) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setForm((s) => (s ? { ...s, tipo: v, categoria_id: "" } : s))}
                        className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                          form.tipo === v ? "bg-[#0F2747] text-white" : "text-slate-600 hover:text-[#0F2747]"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Situação do pagamento
                  </label>
                  <div className="inline-flex w-full rounded-xl border border-slate-200 bg-slate-50 p-1">
                    <button
                      type="button"
                      onClick={() => setForm((s) => (s ? { ...s, ja_pago: false } : s))}
                      className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                        !form.ja_pago ? "bg-white text-[#0F2747] shadow-2xs" : "text-slate-600 hover:text-[#0F2747]"
                      }`}
                    >
                      Em aberto
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((s) => (s ? { ...s, ja_pago: true } : s))}
                      className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                        form.ja_pago ? "bg-emerald-600 text-white shadow-2xs" : "text-slate-600 hover:text-emerald-700"
                      }`}
                    >
                      {form.tipo === "receber" ? "✓ Já recebido" : "✓ Já pago"}
                    </button>
                  </div>
                </div>

                {form.ja_pago && (
                  <div className="grid grid-cols-1 gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 sm:col-span-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-emerald-900">
                        {form.tipo === "receber" ? "Data do recebimento" : "Data do pagamento"}
                      </label>
                      <input
                        type="date"
                        value={form.data_pagamento}
                        onChange={(e) =>
                          setForm((s) => (s ? { ...s, data_pagamento: e.target.value || hoje() } : s))
                        }
                        className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-[#0F2747] outline-none focus:border-emerald-500"
                      />
                    </div>
                    {contas.length > 0 ? (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-emerald-900">
                          Conta bancária (opcional)
                        </label>
                        <select
                          value={form.conta_bancaria_id}
                          onChange={(e) =>
                            setForm((s) => (s ? { ...s, conta_bancaria_id: e.target.value } : s))
                          }
                          className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-[#0F2747] outline-none focus:border-emerald-500"
                        >
                          <option value="">Selecionar conta…</option>
                          {contas.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nome}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="flex items-end text-[11px] text-emerald-800">
                        Será salvo como quitado diretamente no caixa.
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Valor total (R$)
                  </label>
                  <CampoMoeda
                    aria-label="Valor total (R$)"
                    valor={form.valor}
                    onValor={(v) => setForm((s) => (s ? { ...s, valor: v ?? 0 } : s))}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Descrição
                  </label>
                  <input
                    type="text"
                    value={form.descricao}
                    onChange={(e) => setForm((s) => (s ? { ...s, descricao: e.target.value } : s))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-medium text-[#0F2747] outline-none focus:border-[#C8A96A]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Fornecedor / Emitente
                  </label>
                  <input
                    type="text"
                    value={form.fornecedor_nome}
                    onChange={(e) =>
                      setForm((s) => (s ? { ...s, fornecedor_nome: e.target.value } : s))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0F2747] outline-none focus:border-[#C8A96A]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    CNPJ / CPF
                  </label>
                  <input
                    type="text"
                    value={form.cnpj_cpf}
                    onChange={(e) => setForm((s) => (s ? { ...s, cnpj_cpf: e.target.value } : s))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[#0F2747] outline-none focus:border-[#C8A96A]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Vencimento
                  </label>
                  <input
                    type="date"
                    value={form.data_vencimento}
                    onChange={(e) =>
                      setForm((s) => (s ? { ...s, data_vencimento: e.target.value } : s))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0F2747] outline-none focus:border-[#C8A96A]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Nº do documento
                  </label>
                  <input
                    type="text"
                    value={form.numero_documento}
                    onChange={(e) =>
                      setForm((s) => (s ? { ...s, numero_documento: e.target.value } : s))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[#0F2747] outline-none focus:border-[#C8A96A]"
                  />
                </div>

                {categoriasFiltradas.length > 0 && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Categoria (opcional)
                    </label>
                    <select
                      value={form.categoria_id}
                      onChange={(e) =>
                        setForm((s) => (s ? { ...s, categoria_id: e.target.value } : s))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0F2747] outline-none focus:border-[#C8A96A]"
                    >
                      <option value="">Selecionar categoria…</option>
                      {categoriasFiltradas.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {centros.filter((c) => c.ativo).length > 0 && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Centro de custo (opcional)
                    </label>
                    <select
                      value={form.centro_custo_id}
                      onChange={(e) =>
                        setForm((s) => (s ? { ...s, centro_custo_id: e.target.value } : s))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0F2747] outline-none focus:border-[#C8A96A]"
                    >
                      <option value="">Selecionar centro…</option>
                      {centros
                        .filter((c) => c.ativo)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nome}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Linha digitável
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={form.linha_digitavel}
                      onChange={(e) =>
                        setForm((s) => (s ? { ...s, linha_digitavel: e.target.value } : s))
                      }
                      placeholder="Código do boleto (se houver)"
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-[#0F2747] outline-none focus:border-[#C8A96A]"
                    />
                    {form.linha_digitavel && (
                      <button
                        type="button"
                        onClick={() => void copiarLinha(form.linha_digitavel)}
                        className="rounded-xl border border-slate-200 px-3 py-2 font-semibold text-[#0F2747] hover:bg-slate-50"
                      >
                        Copiar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
              <button
                type="button"
                onClick={limparLeitura}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Descartar leitura
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {linhaLimpaAtual.length >= 44 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPagarModal({
                        linhaDigitavel: linhaLimpaAtual,
                        beneficiario: form.fornecedor_nome || boleto.beneficiario,
                        valor: form.valor,
                        vencimento: form.data_vencimento,
                        descricao: form.descricao,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2747] transition hover:bg-slate-50"
                  >
                    <Landmark className="h-3.5 w-3.5 text-[#B8924A]" />
                    Pagar no banco
                  </button>
                )}
                <button
                  type="button"
                  disabled={salvarLancamento.isPending}
                  onClick={() => salvarLancamento.mutate()}
                  className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105 disabled:opacity-60"
                  style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
                >
                  {salvarLancamento.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  )}
                  Aprovar e criar lançamento
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <PagarBoletoModal dados={pagarModal} onClose={() => setPagarModal(null)} />
    </div>
  );
}
