import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  AlertTriangle,
  Barcode,
  CheckCircle2,
  Copy,
  Landmark,
  Receipt,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui-kit";
import { useCorp } from "@/components/corp/corp-context";
import { erro, hoje, moeda, useFinanceiro } from "@/components/financeiro/fin-shared-utils";
import { supabase } from "@/integrations/supabase/client";
import { decodificarCodigoBarrasBoleto, type BoletoScannerDecodificado } from "@/lib/boleto-parser";
import { tocarBipErro, tocarBipSucesso } from "@/lib/scanner-audio";

export const Route = createFileRoute("/_authenticated/financeiro/leitor-barras")({
  component: LeitorBarrasFinanceiroPage,
});

type BoletoFilaItem = {
  id: string;
  bipadoEm: string;
  decodificado: BoletoScannerDecodificado;
  descricao: string;
  valor: string;
  dataVencimento: string;
  contraparteId: string;
  categoriaId: string;
  jaPago: boolean;
  dataPagamento: string;
  duplicadoAviso: string | null;
  status: "pendente" | "lancado";
  lancamentoId?: string;
};

function onlyDigits(s: string) {
  return String(s || "").replace(/\D/g, "");
}

function LeitorBarrasFinanceiroPage() {
  const { empresa, podeEscrever } = useCorp();
  const q = useFinanceiro();

  const [codigoInput, setCodigoInput] = useState("");
  const [somAtivo, setSomAtivo] = useState(true);
  const [fila, setFila] = useState<BoletoFilaItem[]>([]);
  const [salvandoId, setSalvandoId] = useState<string | null>(null);
  const [salvandoTodos, setSalvandoTodos] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const focarScanner = () => {
    setTimeout(() => inputRef.current?.focus(), 30);
  };

  useEffect(() => {
    focarScanner();
  }, []);

  const contrapartes = useMemo(
    () => (q.data?.contrapartes || []).filter((c) => c.ativo),
    [q.data?.contrapartes],
  );
  const categoriasDespesa = useMemo(
    () => (q.data?.categorias || []).filter((c) => c.ativa && c.tipo === "despesa"),
    [q.data?.categorias],
  );
  const contaPadrao = useMemo(
    () => (q.data?.contas || []).find((c) => c.ativa && (c as { padrao?: boolean }).padrao)?.id || "",
    [q.data?.contas],
  );
  const lancamentosExistentes = useMemo(
    () => (q.data?.lancamentos || []).filter((l) => l.status !== "cancelado"),
    [q.data?.lancamentos],
  );

  const checarDuplicidade = (dec: BoletoScannerDecodificado): string | null => {
    // 1. Já está na fila atual
    const naFila = fila.find(
      (f) => f.decodificado.codigoBarras44 === dec.codigoBarras44,
    );
    if (naFila) {
      return `Este boleto já foi bipado nesta sessão (${naFila.status === "lancado" ? "já lançado" : "na fila abaixo"}).`;
    }

    // 2. Já existe no Contas a Pagar pela linha digitável ou código de barras na observação
    const porLinha = lancamentosExistentes.find((l) => {
      const obsDigits = onlyDigits(l.observacao || "");
      return (
        obsDigits.includes(dec.linhaDigitavel) ||
        obsDigits.includes(dec.codigoBarras44)
      );
    });
    if (porLinha) {
      return `Já existe no Contas a Pagar: "${porLinha.descricao}" (${moeda(Number(porLinha.valor || 0))}, venc. ${porLinha.data_vencimento.split("-").reverse().join("/")}).`;
    }

    // 3. Mesmo valor e vencimento exato (aviso preventivo)
    if (dec.valor && dec.dataVencimento) {
      const mesmoValorData = lancamentosExistentes.find(
        (l) =>
          l.tipo === "pagar" &&
          Math.round(Number(l.valor || 0) * 100) === Math.round(dec.valor! * 100) &&
          l.data_vencimento === dec.dataVencimento,
      );
      if (mesmoValorData) {
        return `Atenção: existe título com mesmo valor e vencimento ("${mesmoValorData.descricao}"). Confira antes de lançar.`;
      }
    }
    return null;
  };

  const processarBipBoleto = (raw: string) => {
    const limpo = raw.trim();
    if (!limpo) return;
    setCodigoInput("");

    const dec = decodificarCodigoBarrasBoleto(limpo);
    if (!dec.valido) {
      if (somAtivo) tocarBipErro();
      toast.error(dec.erro || "Código de barras de boleto inválido.");
      focarScanner();
      return;
    }

    const dup = checarDuplicidade(dec);
    const novo: BoletoFilaItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      bipadoEm: new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      decodificado: dec,
      descricao: dec.descricaoSugerida,
      valor: dec.valor != null ? dec.valor.toFixed(2) : "",
      dataVencimento: dec.dataVencimento || hoje(),
      contraparteId: "",
      categoriaId: "",
      jaPago: false,
      dataPagamento: hoje(),
      duplicadoAviso: dup,
      status: "pendente",
    };

    setFila((prev) => [novo, ...prev]);

    if (dup) {
      if (somAtivo) tocarBipErro();
      toast.warning(dup);
    } else {
      if (somAtivo) tocarBipSucesso();
      toast.success(
        `Boleto lido: ${dec.banco}${dec.valor ? ` · ${moeda(dec.valor)}` : ""}${
          dec.dataVencimento ? ` · Venc. ${dec.dataVencimento.split("-").reverse().join("/")}` : ""
        }`,
      );
    }
    focarScanner();
  };

  const atualizarItem = (id: string, patch: Partial<BoletoFilaItem>) => {
    setFila((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removerItem = (id: string) => {
    setFila((prev) => prev.filter((it) => it.id !== id));
    focarScanner();
  };

  const lancarItem = async (item: BoletoFilaItem): Promise<boolean> => {
    if (!empresa) {
      toast.error("Nenhuma empresa ativa selecionada.");
      return false;
    }
    if (!podeEscrever) {
      toast.error("Seu perfil não possui permissão para criar lançamentos financeiros.");
      return false;
    }
    const valorNum = Number(String(item.valor).replace(",", "."));
    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      toast.error("Informe um valor maior que zero antes de lançar.");
      return false;
    }
    if (!item.descricao.trim()) {
      toast.error("Informe a descrição do boleto.");
      return false;
    }
    if (!item.dataVencimento) {
      toast.error("Informe a data de vencimento.");
      return false;
    }

    setSalvandoId(item.id);
    try {
      const payload = {
        empresa_id: empresa.id,
        tipo: "pagar" as const,
        descricao: item.descricao.trim(),
        valor: valorNum,
        status: "aberto" as const,
        data_emissao: hoje(),
        data_vencimento: item.dataVencimento,
        data_competencia: item.dataVencimento,
        forma_pagamento: "Boleto",
        contraparte_id: item.contraparteId || null,
        categoria_id: item.categoriaId || null,
        conta_bancaria_id: contaPadrao || null,
        parcela_numero: 1,
        parcela_total: 1,
        recorrencia: "nenhuma" as const,
        observacao: item.decodificado.observacaoSugerida,
      };

      const { data, error } = await supabase
        .from("fin_lancamentos")
        .insert([payload], { defaultToNull: false })
        .select("id");
      if (error) throw error;
      const novoId = data?.[0]?.id;

      if (item.jaPago && novoId) {
        const baixa = await supabase.rpc("fin_registrar_baixa", {
          _lancamento: novoId,
          _data: item.dataPagamento || hoje(),
          _valor: valorNum,
          _juros: 0,
          _desconto: 0,
          _conta: contaPadrao || "",
          _forma: "Boleto",
          _observacao: "Quitado no lançamento via leitor de código de barras",
          _chave: crypto.randomUUID(),
        });
        if (baixa.error) throw baixa.error;
      }

      atualizarItem(item.id, { status: "lancado", lancamentoId: novoId });
      await q.refresh();
      toast.success(
        item.jaPago
          ? `Boleto "${item.descricao}" lançado como PAGO!`
          : `Boleto "${item.descricao}" lançado no Contas a Pagar!`,
      );
      return true;
    } catch (e) {
      toast.error(erro(e));
      return false;
    } finally {
      setSalvandoId(null);
    }
  };

  const lancarTodosPendentes = async () => {
    const pendentes = fila.filter((f) => f.status === "pendente");
    if (pendentes.length === 0) return;
    setSalvandoTodos(true);
    let okCount = 0;
    try {
      for (const it of pendentes) {
        const ok = await lancarItem(it);
        if (ok) okCount++;
      }
      if (okCount > 0) {
        toast.success(`${okCount} boleto(s) lançado(s) com sucesso!`);
      }
    } finally {
      setSalvandoTodos(false);
      focarScanner();
    }
  };

  const pendentes = fila.filter((f) => f.status === "pendente");
  const totalPendente = pendentes.reduce(
    (acc, it) => acc + (Number(String(it.valor).replace(",", ".")) || 0),
    0,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Leitor de Código de Barras (Boletos)
          </h1>
          <p className="text-sm text-muted-foreground">
            Bipe boletos bancários (44 dígitos) ou contas de consumo diretamente com seu scanner USB/Bluetooth
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              setSomAtivo((v) => !v);
              focarScanner();
            }}
          >
            {somAtivo ? <Volume2 className="h-4 w-4 text-emerald-600" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
            {somAtivo ? "Som ligado" : "Mudo"}
          </Button>
          {pendentes.length > 1 && (
            <Button onClick={lancarTodosPendentes} disabled={salvandoTodos || !podeEscrever}>
              <Receipt className="h-4 w-4" />
              {salvandoTodos
                ? "Lançando..."
                : `Lançar todos (${pendentes.length} · ${moeda(totalPendente)})`}
            </Button>
          )}
        </div>
      </div>

      {/* Estação de Leitura */}
      <div className="rounded-2xl border-2 border-navy/20 bg-card p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
            </span>
            <span className="text-sm font-bold text-navy">
              Pronto para bipar boleto — decodificação automática FEBRABAN
            </span>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
            Aceita 44 dígitos (scanner) ou 47/48 dígitos (linha digitável)
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            processarBipBoleto(codigoInput);
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative min-w-[260px] flex-1">
            <Barcode className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-navy/60" />
            <input
              ref={inputRef}
              value={codigoInput}
              onChange={(e) => setCodigoInput(e.target.value)}
              placeholder="Aponte o scanner para o código de barras do boleto e bipe (ou cole a linha digitável)..."
              autoComplete="off"
              className="w-full rounded-xl border-2 border-navy/25 bg-white py-3.5 pl-11 pr-4 font-mono text-sm font-semibold text-navy outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/15"
            />
          </div>
          <Button type="submit" disabled={!codigoInput.trim()} className="px-6">
            Ler boleto
          </Button>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">
          O sistema extrai automaticamente <strong>Banco</strong>, <strong>Valor</strong>,{" "}
          <strong>Vencimento</strong> e <strong>Linha Digitável</strong>, e avisa na hora se o boleto já foi lançado.
        </p>
      </div>

      {/* Fila de boletos bipados */}
      {fila.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
          <Barcode className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <p className="text-sm font-semibold text-navy">Nenhum boleto bipado ainda</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Bipe o primeiro boleto com o scanner — ele aparecerá aqui já preenchido para você conferir e lançar no Contas a Pagar.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {fila.map((item) => {
            const lancado = item.status === "lancado";
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-5 shadow-sm transition ${
                  lancado
                    ? "border-emerald-200 bg-emerald-50/40"
                    : item.duplicadoAviso
                      ? "border-amber-300 bg-amber-50/30"
                      : "border-border bg-card"
                }`}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-navy/10 px-3 py-1 text-xs font-bold text-navy">
                      <Landmark className="h-3.5 w-3.5" />
                      {item.decodificado.codigoBanco
                        ? `${item.decodificado.codigoBanco} · ${item.decodificado.banco}`
                        : item.decodificado.banco}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      Bipado às {item.bipadoEm}
                    </span>
                    {lancado && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Lançado no Financeiro
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(item.decodificado.linhaDigitavel);
                        toast.success("Linha digitável copiada!");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-2.5 py-1 text-xs font-medium text-navy hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copiar linha
                    </button>
                    {!lancado && (
                      <button
                        type="button"
                        onClick={() => removerItem(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remover
                      </button>
                    )}
                  </div>
                </div>

                {/* Linha digitável */}
                <div className="mb-3 rounded-xl border border-border bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 break-all">
                  {item.decodificado.linhaDigitavelFormatada}
                </div>

                {/* Alerta de duplicidade */}
                {item.duplicadoAviso && !lancado && (
                  <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>{item.duplicadoAviso}</span>
                  </div>
                )}

                {/* Campos editáveis antes de lançar */}
                <div className="grid gap-3 md:grid-cols-5">
                  <div className="md:col-span-2">
                    <Field label="Descrição *">
                      <Input
                        value={item.descricao}
                        disabled={lancado}
                        onChange={(e) => atualizarItem(item.id, { descricao: e.target.value })}
                      />
                    </Field>
                  </div>
                  <Field label="Valor (R$) *">
                    <Input
                      type="number"
                      step="0.01"
                      value={item.valor}
                      disabled={lancado}
                      onChange={(e) => atualizarItem(item.id, { valor: e.target.value })}
                    />
                  </Field>
                  <Field label="Vencimento *">
                    <Input
                      type="date"
                      value={item.dataVencimento}
                      disabled={lancado}
                      onChange={(e) => atualizarItem(item.id, { dataVencimento: e.target.value })}
                    />
                  </Field>
                  <Field label="Fornecedor">
                    <Select
                      value={item.contraparteId}
                      disabled={lancado}
                      onChange={(e) => {
                        const cid = e.target.value;
                        const forn = contrapartes.find((c) => c.id === cid);
                        atualizarItem(item.id, {
                          contraparteId: cid,
                          descricao:
                            forn && item.descricao.startsWith("Boleto ·")
                              ? `Boleto · ${forn.nome}`
                              : item.descricao,
                        });
                      }}
                    >
                      <option value="">Selecionar...</option>
                      {contrapartes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nome}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="min-w-[200px]">
                      <Field label="Categoria">
                        <Select
                          value={item.categoriaId}
                          disabled={lancado}
                          onChange={(e) => atualizarItem(item.id, { categoriaId: e.target.value })}
                        >
                          <option value="">Selecionar...</option>
                          {categoriasDespesa.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nome}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    </div>
                    <label className="mt-4 flex items-center gap-2 text-xs font-semibold text-navy">
                      <input
                        type="checkbox"
                        checked={item.jaPago}
                        disabled={lancado}
                        onChange={(e) => atualizarItem(item.id, { jaPago: e.target.checked })}
                      />
                      Já está pago
                    </label>
                    {item.jaPago && (
                      <div className="w-40">
                        <Field label="Data do pagamento">
                          <Input
                            type="date"
                            value={item.dataPagamento}
                            disabled={lancado}
                            onChange={(e) => atualizarItem(item.id, { dataPagamento: e.target.value })}
                          />
                        </Field>
                      </div>
                    )}
                  </div>

                  {!lancado && (
                    <Button
                      onClick={() => void lancarItem(item)}
                      disabled={salvandoId === item.id || !podeEscrever}
                    >
                      <Receipt className="h-4 w-4" />
                      {salvandoId === item.id
                        ? "Salvando..."
                        : item.jaPago
                          ? "Lançar como Pago"
                          : "Lançar no Contas a Pagar"}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
