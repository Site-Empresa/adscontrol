import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Barcode,
  CheckCircle2,
  ClipboardCheck,
  Link2,
  Plus,
  Search,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui-kit";
import { useAuthContext } from "@/lib/auth-store";
import { tocarBipErro, tocarBipSucesso } from "@/lib/scanner-audio";
import {
  normalizarStatusRd,
  registrarAuditoria,
  saldoDisponivelEstoque,
  STATUS_REPOSICAO_LABEL,
  useHcCollection,
  type HcEstoqueItem,
  type HcMovEstoque,
  type HcRd,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/bipagem")({
  component: BipagemFarmaciaPage,
});

type ModoBipagem = "entrada" | "saida" | "rd";

type RegistroBip = {
  id: string;
  hora: string;
  modo: ModoBipagem;
  codigo: string;
  itemNome: string;
  lote: string;
  qtd: number;
  ok: boolean;
  detalhe: string;
};

const CATEGORIAS_EST = [
  "Medicamento",
  "Material Hospitalar",
  "Dieta / Nutrição",
  "Insumo / Descartável",
];

function normCodigo(v?: string) {
  return String(v || "").trim().toUpperCase();
}

function normNome(v?: string) {
  return String(v || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function fmtData(d?: string) {
  if (!d) return "—";
  return d.includes("-") ? d.split("-").reverse().join("/") : d;
}

function BipagemFarmaciaPage() {
  const { perfil } = useAuthContext();
  const estoque = useHcCollection<HcEstoqueItem>("estoque");
  const movs = useHcCollection<HcMovEstoque>("mov_estoque");
  const rds = useHcCollection<HcRd>("rds");

  const [modo, setModo] = useState<ModoBipagem>("entrada");
  const [codigoInput, setCodigoInput] = useState("");
  const [qtdPorBip, setQtdPorBip] = useState(1);
  const [somAtivo, setSomAtivo] = useState(true);
  const [rdSelecionadaId, setRdSelecionadaId] = useState("");
  const [processando, setProcessando] = useState(false);
  const [historico, setHistorico] = useState<RegistroBip[]>([]);

  // Código não encontrado -> vincular a item existente ou cadastrar novo
  const [codigoDesconhecido, setCodigoDesconhecido] = useState<string | null>(null);
  const [buscaVinculo, setBuscaVinculo] = useState("");
  const [itemVinculoId, setItemVinculoId] = useState("");
  const [mostrarNovoCadastro, setMostrarNovoCadastro] = useState(false);
  const [novoItem, setNovoItem] = useState({
    nome: "",
    categoria: CATEGORIAS_EST[0],
    lote: "",
    validade: "",
    quantidade: 1,
    unidade: "un",
    controlado: false,
  });

  const inputRef = useRef<HTMLInputElement | null>(null);

  const focarScanner = () => {
    setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
  };

  useEffect(() => {
    focarScanner();
  }, [modo, rdSelecionadaId]);

  const rdsAbertas = useMemo(() => {
    const permitidos = new Set(["aprovada", "em_separacao", "separada", "devolvida_farmacia"]);
    return rds.items.filter((r) => permitidos.has(normalizarStatusRd(r.status)));
  }, [rds.items]);

  const rdAtiva = useMemo(
    () => rdsAbertas.find((r) => r.id === rdSelecionadaId) || null,
    [rdsAbertas, rdSelecionadaId],
  );

  const candidatosVinculo = useMemo(() => {
    const q = normNome(buscaVinculo);
    return estoque.items
      .filter((i) => !q || normNome(i.nome).includes(q) || normCodigo(i.lote).includes(q.toUpperCase()))
      .slice(0, 60);
  }, [estoque.items, buscaVinculo]);

  const registrarLogSessao = (reg: Omit<RegistroBip, "id" | "hora">) => {
    const hora = new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setHistorico((prev) => [
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, hora, ...reg },
      ...prev.slice(0, 39),
    ]);
  };

  const encontrarItemNoEstoque = (codigoRaw: string): HcEstoqueItem | null => {
    const alvo = normCodigo(codigoRaw);
    if (!alvo) return null;

    // 1. Correspondência exata por código de barras (priorizando lote FEFO com saldo)
    const porBarcode = estoque.items
      .filter((i) => normCodigo(i.codigo_barras) === alvo)
      .sort((a, b) => {
        const sa = saldoDisponivelEstoque(a) > 0 ? 0 : 1;
        const sb = saldoDisponivelEstoque(b) > 0 ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return String(a.validade || "9999-12-31").localeCompare(String(b.validade || "9999-12-31"));
      });
    if (porBarcode.length > 0) return porBarcode[0];

    // 2. Correspondência por lote exato
    const porLote = estoque.items.find((i) => normCodigo(i.lote) === alvo);
    if (porLote) return porLote;

    return null;
  };

  const executarOperacaoNoItem = async (item: HcEstoqueItem, codigoLido: string) => {
    const qtd = Math.max(1, Number(qtdPorBip) || 1);
    const responsavel = perfil?.nome || "Farmácia";

    if (modo === "entrada") {
      const novaQtd = Number(item.quantidade || 0) + qtd;
      await estoque.salvar({
        ...item,
        quantidade: novaQtd,
      });
      await movs.salvar({
        estoque_id: item.id,
        item_nome: item.nome,
        lote: item.lote || "",
        tipo: "entrada",
        quantidade: qtd,
        motivo: `Entrada via scanner (${codigoLido})`,
        paciente_nome: "",
        responsavel,
      });
      await registrarAuditoria({
        setor: "Farmácia",
        modulo: "Bipagem / Scanner",
        acao: "Entrada por scanner",
        protocolo: codigoLido,
        detalhe: `+${qtd} ${item.unidade} de ${item.nome} (Lote ${item.lote || "—"}) · Novo saldo: ${novaQtd}`,
        usuario: responsavel,
      });
      if (somAtivo) tocarBipSucesso();
      toast.success(`+${qtd} ${item.unidade} · ${item.nome} (Saldo: ${novaQtd})`);
      registrarLogSessao({
        modo,
        codigo: codigoLido,
        itemNome: item.nome,
        lote: item.lote || "—",
        qtd,
        ok: true,
        detalhe: `Entrada concluída · Saldo atual: ${novaQtd}`,
      });
      return;
    }

    if (modo === "saida") {
      const disp = saldoDisponivelEstoque(item);
      if (disp < qtd) {
        if (somAtivo) tocarBipErro();
        toast.error(`Saldo insuficiente para ${item.nome}. Disponível: ${disp} ${item.unidade}.`);
        registrarLogSessao({
          modo,
          codigo: codigoLido,
          itemNome: item.nome,
          lote: item.lote || "—",
          qtd,
          ok: false,
          detalhe: `Bloqueado · Disponível: ${disp} ${item.unidade}`,
        });
        return;
      }
      const novaQtd = Math.max(0, Number(item.quantidade || 0) - qtd);
      await estoque.salvar({
        ...item,
        quantidade: novaQtd,
      });
      await movs.salvar({
        estoque_id: item.id,
        item_nome: item.nome,
        lote: item.lote || "",
        tipo: "saida",
        quantidade: qtd,
        motivo: `Saída rápida via scanner (${codigoLido})`,
        paciente_nome: "",
        responsavel,
      });
      await registrarAuditoria({
        setor: "Farmácia",
        modulo: "Bipagem / Scanner",
        acao: "Saída por scanner",
        protocolo: codigoLido,
        detalhe: `-${qtd} ${item.unidade} de ${item.nome} (Lote ${item.lote || "—"}) · Novo saldo: ${novaQtd}`,
        usuario: responsavel,
      });
      if (somAtivo) tocarBipSucesso();
      toast.success(`-${qtd} ${item.unidade} · ${item.nome} (Saldo: ${novaQtd})`);
      registrarLogSessao({
        modo,
        codigo: codigoLido,
        itemNome: item.nome,
        lote: item.lote || "—",
        qtd,
        ok: true,
        detalhe: `Baixa concluída · Saldo atual: ${novaQtd}`,
      });
      return;
    }

    // Modo Conferência de RD
    if (!rdAtiva) {
      if (somAtivo) tocarBipErro();
      toast.error("Selecione uma RD da fila antes de bipar os itens da mala.");
      return;
    }

    const idx = rdAtiva.itens.findIndex(
      (it) =>
        it.estoque_id === item.id ||
        normNome(it.nome) === normNome(item.nome) ||
        (it.lote && item.lote && normCodigo(it.lote) === normCodigo(item.lote) && normNome(it.nome).includes(normNome(item.nome).slice(0, 8))),
    );

    if (idx < 0) {
      if (somAtivo) tocarBipErro();
      toast.error(`"${item.nome}" NÃO faz parte da RD ${rdAtiva.protocolo}!`);
      registrarLogSessao({
        modo,
        codigo: codigoLido,
        itemNome: item.nome,
        lote: item.lote || "—",
        qtd,
        ok: false,
        detalhe: `Item fora da RD ${rdAtiva.protocolo}`,
      });
      return;
    }

    const alvoItem = rdAtiva.itens[idx];
    const atualSep = Number(alvoItem.qtd_separada || 0);
    const solicitada = Number(alvoItem.qtd_solicitada || 0);
    const novaSep = atualSep + qtd;

    if (novaSep > solicitada) {
      if (somAtivo) tocarBipErro();
      toast.error(
        `Excesso bloqueado: "${alvoItem.nome}" pede ${solicitada} ${alvoItem.unidade} (já bipado: ${atualSep}).`,
      );
      registrarLogSessao({
        modo,
        codigo: codigoLido,
        itemNome: alvoItem.nome,
        lote: item.lote || alvoItem.lote || "—",
        qtd,
        ok: false,
        detalhe: `Excederia o pedido (${atualSep}/${solicitada})`,
      });
      return;
    }

    const disp = saldoDisponivelEstoque(item);
    if (disp < novaSep) {
      if (somAtivo) tocarBipErro();
      toast.error(
        `Sem estoque suficiente para "${alvoItem.nome}". Disponível na Farmácia: ${disp} ${item.unidade}.`,
      );
      registrarLogSessao({
        modo,
        codigo: codigoLido,
        itemNome: alvoItem.nome,
        lote: item.lote || "—",
        qtd,
        ok: false,
        detalhe: `Estoque insuficiente (disp: ${disp})`,
      });
      return;
    }

    const novosItens = rdAtiva.itens.map((it, i) =>
      i === idx
        ? {
            ...it,
            estoque_id: item.id,
            lote: item.lote || it.lote || "",
            validade: item.validade || it.validade || "",
            qtd_separada: novaSep,
            codigo_bipado: codigoLido,
            conferido: novaSep >= solicitada,
          }
        : it,
    );

    const todosConferidos = novosItens.every(
      (it) => it.conferido || Number(it.qtd_separada || 0) >= Number(it.qtd_solicitada || 0),
    );
    const novoStatus =
      normalizarStatusRd(rdAtiva.status) === "aprovada" ? "em_separacao" : rdAtiva.status;

    await rds.salvar({
      ...rdAtiva,
      status: novoStatus,
      responsavel_separacao: rdAtiva.responsavel_separacao || responsavel,
      itens: novosItens,
    });

    if (somAtivo) tocarBipSucesso();
    toast.success(
      todosConferidos
        ? `RD ${rdAtiva.protocolo}: todos os itens conferidos! Pronta para lacrar na Fila.`
        : `Conferido: ${alvoItem.nome} (${novaSep}/${solicitada})`,
    );
    registrarLogSessao({
      modo,
      codigo: codigoLido,
      itemNome: alvoItem.nome,
      lote: item.lote || alvoItem.lote || "—",
      qtd,
      ok: true,
      detalhe: `RD ${rdAtiva.protocolo} · ${novaSep}/${solicitada} ${alvoItem.unidade}`,
    });
  };

  const processarBip = async (raw: string) => {
    const codigo = normCodigo(raw);
    if (!codigo || processando) return;
    setProcessando(true);
    setCodigoInput("");
    setCodigoDesconhecido(null);
    setMostrarNovoCadastro(false);

    try {
      const encontrado = encontrarItemNoEstoque(codigo);
      if (!encontrado) {
        if (somAtivo) tocarBipErro();
        setCodigoDesconhecido(codigo);
        setItemVinculoId("");
        setBuscaVinculo("");
        setNovoItem({
          nome: "",
          categoria: CATEGORIAS_EST[0],
          lote: "",
          validade: "",
          quantidade: Math.max(1, Number(qtdPorBip) || 1),
          unidade: "un",
          controlado: false,
        });
        registrarLogSessao({
          modo,
          codigo,
          itemNome: "Código não vinculado",
          lote: "—",
          qtd: qtdPorBip,
          ok: false,
          detalhe: "Vincule a um item existente ou cadastre novo lote",
        });
        toast.warning(`Código ${codigo} ainda não está vinculado a nenhum item do estoque.`);
        return;
      }

      await executarOperacaoNoItem(encontrado, codigo);
    } finally {
      setProcessando(false);
      focarScanner();
    }
  };

  const vincularCodigoExistente = async () => {
    if (!codigoDesconhecido || !itemVinculoId) {
      toast.error("Escolha o item do estoque para vincular este código de barras.");
      return;
    }
    const alvo = estoque.items.find((i) => i.id === itemVinculoId);
    if (!alvo) return;
    setProcessando(true);
    try {
      const atualizado: HcEstoqueItem = {
        ...alvo,
        codigo_barras: codigoDesconhecido,
      };
      await estoque.salvar(atualizado);
      toast.success(`Código ${codigoDesconhecido} vinculado a ${alvo.nome}!`);
      const cod = codigoDesconhecido;
      setCodigoDesconhecido(null);
      await executarOperacaoNoItem(atualizado, cod);
    } finally {
      setProcessando(false);
      focarScanner();
    }
  };

  const cadastrarNovoComCodigo = async () => {
    if (!codigoDesconhecido || !novoItem.nome.trim()) {
      toast.error("Informe o nome do produto para cadastrar.");
      return;
    }
    setProcessando(true);
    try {
      const id = await estoque.salvar({
        nome: novoItem.nome.trim(),
        categoria: novoItem.categoria,
        codigo_barras: codigoDesconhecido,
        lote: novoItem.lote.trim() || "SEM-LOTE",
        validade: novoItem.validade,
        quantidade: Math.max(0, Number(novoItem.quantidade) || 0),
        estoque_minimo: 5,
        unidade: novoItem.unidade.trim() || "un",
        controlado: novoItem.controlado,
        localizacao: "Farmácia Central",
      });
      await movs.salvar({
        estoque_id: id,
        item_nome: novoItem.nome.trim(),
        lote: novoItem.lote.trim() || "SEM-LOTE",
        tipo: "entrada",
        quantidade: Math.max(0, Number(novoItem.quantidade) || 0),
        motivo: `Cadastro inicial via scanner (${codigoDesconhecido})`,
        paciente_nome: "",
        responsavel: perfil?.nome || "Farmácia",
      });
      if (somAtivo) tocarBipSucesso();
      toast.success(`Novo item "${novoItem.nome.trim()}" cadastrado com código ${codigoDesconhecido}!`);
      registrarLogSessao({
        modo: "entrada",
        codigo: codigoDesconhecido,
        itemNome: novoItem.nome.trim(),
        lote: novoItem.lote.trim() || "SEM-LOTE",
        qtd: Number(novoItem.quantidade) || 0,
        ok: true,
        detalhe: "Item cadastrado e vinculado ao scanner",
      });
      setCodigoDesconhecido(null);
      setMostrarNovoCadastro(false);
    } finally {
      setProcessando(false);
      focarScanner();
    }
  };

  const totalItensComBarcode = useMemo(
    () => estoque.items.filter((i) => Boolean(i.codigo_barras?.trim())).length,
    [estoque.items],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Bipagem / Scanner da Farmácia
          </h1>
          <p className="text-sm text-muted-foreground">
            Leitura instantânea com scanner USB ou Bluetooth para entrada, baixa e conferência de RD
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {totalItensComBarcode} / {estoque.items.length} itens com código vinculado
          </span>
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
        </div>
      </div>

      {/* Seletor de Modo */}
      <div className="grid gap-3 md:grid-cols-3">
        <button
          type="button"
          onClick={() => setModo("entrada")}
          className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
            modo === "entrada"
              ? "border-navy bg-navy text-white shadow-sm"
              : "border-border bg-card hover:bg-slate-50"
          }`}
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              modo === "entrada" ? "bg-white/15 text-gold" : "bg-emerald-50 text-emerald-700"
            }`}
          >
            <ArrowDownToLine className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold">Entrada no Estoque</p>
            <p className={`text-xs ${modo === "entrada" ? "text-white/75" : "text-muted-foreground"}`}>
              Bipa a caixa e soma no saldo em tempo real
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setModo("saida")}
          className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
            modo === "saida"
              ? "border-navy bg-navy text-white shadow-sm"
              : "border-border bg-card hover:bg-slate-50"
          }`}
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              modo === "saida" ? "bg-white/15 text-gold" : "bg-amber-50 text-amber-700"
            }`}
          >
            <ArrowUpFromLine className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold">Saída / Baixa Rápida</p>
            <p className={`text-xs ${modo === "saida" ? "text-white/75" : "text-muted-foreground"}`}>
              Bipa o produto e desconta do estoque FEFO
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setModo("rd")}
          className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
            modo === "rd"
              ? "border-navy bg-navy text-white shadow-sm"
              : "border-border bg-card hover:bg-slate-50"
          }`}
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              modo === "rd" ? "bg-white/15 text-gold" : "bg-blue-50 text-blue-700"
            }`}
          >
            <ClipboardCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold">Conferência de RD</p>
            <p className={`text-xs ${modo === "rd" ? "text-white/75" : "text-muted-foreground"}`}>
              Bipa os itens da mala e valida contra a RD
            </p>
          </div>
        </button>
      </div>

      {/* Seletor de RD quando em modo Conferência */}
      {modo === "rd" && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-[280px] flex-1">
              <Field label="Selecione a RD em separação para conferir com o scanner">
                <Select
                  value={rdSelecionadaId}
                  onChange={(e) => setRdSelecionadaId(e.target.value)}
                >
                  <option value="">Escolha uma RD da fila...</option>
                  {rdsAbertas.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.protocolo} · {r.paciente_nome} ({STATUS_REPOSICAO_LABEL[normalizarStatusRd(r.status)]})
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            {rdAtiva && (
              <Link
                to="/homecare/farmacia-fila"
                className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy/90"
              >
                Abrir na Fila da Farmácia →
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Estação de Leitura (Campo sempre focado) */}
      <div className="rounded-2xl border-2 border-navy/20 bg-card p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
            </span>
            <span className="text-sm font-bold text-navy">
              Pronto para bipar —{" "}
              {modo === "entrada"
                ? "Modo Entrada no Estoque"
                : modo === "saida"
                  ? "Modo Saída / Baixa"
                  : rdAtiva
                    ? `Conferindo ${rdAtiva.protocolo} (${rdAtiva.paciente_nome})`
                    : "Selecione uma RD acima"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-muted-foreground">Qtd por bip:</label>
            <input
              type="number"
              min={1}
              max={999}
              value={qtdPorBip}
              onChange={(e) => setQtdPorBip(Math.max(1, Number(e.target.value) || 1))}
              className="w-20 rounded-lg border border-border bg-white px-2.5 py-1.5 text-center text-sm font-bold text-navy"
            />
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void processarBip(codigoInput);
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative min-w-[260px] flex-1">
            <Barcode className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-navy/60" />
            <input
              ref={inputRef}
              value={codigoInput}
              onChange={(e) => setCodigoInput(e.target.value)}
              placeholder="Aponte o scanner para o código de barras (EAN / GTIN / Lote) e bipe..."
              disabled={processando}
              autoComplete="off"
              className="w-full rounded-xl border-2 border-navy/25 bg-white py-3.5 pl-11 pr-4 font-mono text-base font-semibold text-navy outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/15"
            />
          </div>
          <Button type="submit" disabled={processando || !codigoInput.trim()} className="px-6">
            {processando ? "Processando..." : "Confirmar bip"}
          </Button>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">
          Dica: o leitor USB/Bluetooth digita o código e envia <kbd className="rounded border px-1 py-0.5 font-mono text-[10px]">Enter</kbd> automaticamente.
        </p>
      </div>

      {/* Painel de Vínculo Rápido quando o código ainda não existe no estoque */}
      {codigoDesconhecido && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/60 p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <h3 className="text-sm font-bold text-amber-950">
                  Código <span className="font-mono">{codigoDesconhecido}</span> ainda não está vinculado
                </h3>
                <p className="text-xs text-amber-800">
                  Vincule 1 única vez a um medicamento já cadastrado ou crie um novo lote abaixo. Nas próximas bipagens o reconhecimento será automático.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                onClick={() => setMostrarNovoCadastro((v) => !v)}
              >
                <Plus className="h-4 w-4" />
                {mostrarNovoCadastro ? "Vincular existente" : "Cadastrar novo lote"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setCodigoDesconhecido(null);
                  focarScanner();
                }}
              >
                Cancelar
              </Button>
            </div>
          </div>

          {!mostrarNovoCadastro ? (
            <div className="grid gap-3 md:grid-cols-[1fr_1.4fr_auto] items-end">
              <Field label="Filtrar item no estoque">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={buscaVinculo}
                    onChange={(e) => setBuscaVinculo(e.target.value)}
                    placeholder="Nome do medicamento ou lote..."
                    className="pl-9"
                  />
                </div>
              </Field>
              <Field label="Item do estoque para vincular este código">
                <Select
                  value={itemVinculoId}
                  onChange={(e) => setItemVinculoId(e.target.value)}
                >
                  <option value="">Selecione o item...</option>
                  {candidatosVinculo.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.nome} · Lote {it.lote || "—"} · Saldo {saldoDisponivelEstoque(it)} {it.unidade}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button onClick={vincularCodigoExistente} disabled={!itemVinculoId || processando}>
                <Link2 className="h-4 w-4" />
                Vincular e aplicar
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Field label="Nome do medicamento / insumo *">
                  <Input
                    value={novoItem.nome}
                    onChange={(e) => setNovoItem((s) => ({ ...s, nome: e.target.value }))}
                    placeholder="Ex: Dipirona 500mg comprimido"
                  />
                </Field>
              </div>
              <Field label="Categoria">
                <Select
                  value={novoItem.categoria}
                  onChange={(e) => setNovoItem((s) => ({ ...s, categoria: e.target.value }))}
                >
                  {CATEGORIAS_EST.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Lote">
                <Input
                  value={novoItem.lote}
                  onChange={(e) => setNovoItem((s) => ({ ...s, lote: e.target.value }))}
                  placeholder="Ex: LT2026A"
                />
              </Field>
              <Field label="Validade">
                <Input
                  type="date"
                  value={novoItem.validade}
                  onChange={(e) => setNovoItem((s) => ({ ...s, validade: e.target.value }))}
                />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Qtd inicial">
                  <Input
                    type="number"
                    min={1}
                    value={novoItem.quantidade}
                    onChange={(e) => setNovoItem((s) => ({ ...s, quantidade: Number(e.target.value) || 0 }))}
                  />
                </Field>
                <Field label="Unidade">
                  <Input
                    value={novoItem.unidade}
                    onChange={(e) => setNovoItem((s) => ({ ...s, unidade: e.target.value }))}
                    placeholder="un / cx"
                  />
                </Field>
              </div>
              <div className="sm:col-span-3 flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs font-medium text-navy">
                  <input
                    type="checkbox"
                    checked={novoItem.controlado}
                    onChange={(e) => setNovoItem((s) => ({ ...s, controlado: e.target.checked }))}
                  />
                  Medicamento controlado / psicotrópico (Portaria 344)
                </label>
                <Button onClick={cadastrarNovoComCodigo} disabled={processando}>
                  Salvar lote com código {codigoDesconhecido}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Checklist da RD ativa quando em modo Conferência */}
      {modo === "rd" && rdAtiva && (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-navy">
                Checklist da Mala · {rdAtiva.protocolo} — {rdAtiva.paciente_nome}
              </h2>
              <p className="text-xs text-muted-foreground">
                {rdAtiva.itens.filter((i) => i.conferido || i.qtd_separada >= i.qtd_solicitada).length} de{" "}
                {rdAtiva.itens.length} itens conferidos
              </p>
            </div>
          </div>
          <div className="divide-y divide-border rounded-xl border border-border">
            {rdAtiva.itens.map((it) => {
              const completo = it.conferido || Number(it.qtd_separada || 0) >= Number(it.qtd_solicitada || 0);
              return (
                <div
                  key={it.id}
                  className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm ${
                    completo ? "bg-emerald-50/60" : "bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${completo ? "text-emerald-600" : "text-slate-300"}`}
                    />
                    <div>
                      <p className="font-semibold text-navy">{it.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        Lote: {it.lote || "—"} · Val: {fmtData(it.validade)}
                        {it.codigo_bipado ? ` · Bipado: ${it.codigo_bipado}` : ""}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      completo
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {it.qtd_separada || 0} / {it.qtd_solicitada} {it.unidade}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Histórico da sessão */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-navy">Últimas bipagens desta sessão</h2>
          {historico.length > 0 && (
            <button
              type="button"
              onClick={() => setHistorico([])}
              className="text-xs font-medium text-muted-foreground hover:text-navy"
            >
              Limpar histórico
            </button>
          )}
        </div>
        {historico.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            Nenhuma leitura realizada ainda. Aponte o scanner para qualquer caixa para começar.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {historico.map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-block h-2.5 w-2.5 rounded-full ${
                      h.ok ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                  />
                  <span className="font-mono text-muted-foreground">{h.hora}</span>
                  <span className="font-semibold text-navy">{h.itemNome}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                    {h.codigo}
                  </span>
                </div>
                <span className={h.ok ? "font-medium text-emerald-700" : "font-medium text-rose-700"}>
                  {h.detalhe}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
