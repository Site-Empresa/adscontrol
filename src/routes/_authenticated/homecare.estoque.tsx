import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowDownUp,
  Box,
  Boxes,
  CalendarClock,
  CalendarX2,
  CheckCircle2,
  Download,
  LayoutGrid,
  Lock,
  PackageCheck,
  PackageX,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Wallet,
} from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { ExportButtons } from "@/components/export-buttons";
import {
  NovoItemEstoqueModal,
  type NovoItemEstoqueSubmit,
} from "@/components/homecare/novo-item-estoque-modal";
import { hoje, moeda } from "@/components/financeiro/fin-shared-utils";
import { useAuthContext } from "@/lib/auth-store";
import {
  registrarAuditoria,
  saldoDisponivelEstoque,
  TIPO_MOV_LABEL,
  useHcCollection,
  type HcEstoqueItem,
  type HcMovEstoque,
  type TipoMovEstoque,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/estoque")({
  component: EstoqueFarmaciaPage,
});

const ALMOXARIFADOS_PADRAO = ["Almoxarifado Central", "Sem almoxarifado"];

const fmtData = (d?: string) => {
  if (!d) return "—";
  return d.includes("-") ? d.split("-").reverse().join("/") : d;
};

function diasAte(iso?: string, ref?: string): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return null;
  const a = new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${(ref || hoje()).slice(0, 10)}T00:00:00Z`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((a - b) / 86400000);
}

function normTexto(v?: string) {
  return String(v || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function chaveProduto(item: HcEstoqueItem): string {
  return item.item_id || `${normTexto(item.nome)}|${normTexto(item.unidade)}`;
}

function valorTotalItem(item: HcEstoqueItem): number {
  const custo = Number(item.custo_unitario || 0);
  const qtd = Number(item.quantidade || 0);
  if (custo > 0) return Math.round(qtd * custo * 100) / 100;
  return Number(item.valor_total || 0);
}

function corCategoria(cat: string): string {
  const c = cat.toUpperCase();
  if (c.includes("CONTROLADO")) return "bg-rose-50 text-rose-700 border-rose-200";
  if (c.includes("MEDICAMENTO")) return "bg-blue-50 text-blue-700 border-blue-200";
  if (c.includes("MATERIAL")) return "bg-slate-100 text-slate-700 border-slate-200";
  if (c.includes("DIETA")) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (c.includes("EPI")) return "bg-amber-50 text-amber-800 border-amber-200";
  if (c.includes("HIGIENE") || c.includes("FRALDA")) return "bg-cyan-50 text-cyan-800 border-cyan-200";
  return "bg-slate-50 text-slate-600 border-slate-200";
}

function EstoqueFarmaciaPage() {
  const { perfil } = useAuthContext();
  const estoque = useHcCollection<HcEstoqueItem>("estoque");
  const movs = useHcCollection<HcMovEstoque>("mov_estoque");

  const h = hoje();

  // Abas principais
  const [aba, setAba] = useState<"ativo" | "historico" | "excluidos">("ativo");

  // Filtros
  const [almoxarifado, setAlmoxarifado] = useState("todos");
  const [disponibilidade, setDisponibilidade] = useState<
    "todas" | "com_estoque" | "sem_estoque" | "com_reservas"
  >("todas");
  const [validadeFiltro, setValidadeFiltro] = useState<
    "todas" | "vencendo_90" | "vencidos" | "validos"
  >("todas");
  const [apenasAbaixoMinimo, setApenasAbaixoMinimo] = useState(false);
  const [categoriaAtiva, setCategoriaAtiva] = useState<string>("TODAS");
  const [busca, setBusca] = useState("");
  const [apenasLotePrioritario, setApenasLotePrioritario] = useState(false);
  const [apenasComSaldo, setApenasComSaldo] = useState(false);
  const [vencendo90Check, setVencendo90Check] = useState(false);
  const [limiteExibicao, setLimiteExibicao] = useState(80);

  // Modal Novo Cadastro / Edição (com seletor de categoria + leitura inteligente + 5 seções)
  const [modalEst, setModalEst] = useState(false);
  const [modoModalEst, setModoModalEst] = useState<"escolher_categoria" | "editar">(
    "escolher_categoria",
  );
  const [itemEmEdicao, setItemEmEdicao] = useState<HcEstoqueItem | null>(null);

  // Modal Movimentação
  const [modalMov, setModalMov] = useState(false);
  const [salvandoMov, setSalvandoMov] = useState(false);
  const [fm, setFm] = useState({
    estoque_id: "",
    tipo: "entrada" as TipoMovEstoque,
    quantidade: 1,
    motivo: "",
    paciente_nome: "",
    responsavel: "",
  });

  const itensAtivos = useMemo(
    () => estoque.items.filter((i) => !i.excluido_admin),
    [estoque.items],
  );

  const itensExcluidos = useMemo(
    () => estoque.items.filter((i) => Boolean(i.excluido_admin)),
    [estoque.items],
  );

  // Mapa de lote prioritário (FEFO) por produto (menor validade futura/mais próxima com saldo > 0)
  const lotePrioritarioPorProduto = useMemo(() => {
    const mapa = new Map<string, string>();
    const agrupado = new Map<string, HcEstoqueItem[]>();
    for (const it of itensAtivos) {
      const k = chaveProduto(it);
      const arr = agrupado.get(k) || [];
      arr.push(it);
      agrupado.set(k, arr);
    }
    for (const [k, lista] of agrupado.entries()) {
      const ordenados = [...lista].sort((a, b) => {
        const sa = saldoDisponivelEstoque(a) > 0 ? 0 : 1;
        const sb = saldoDisponivelEstoque(b) > 0 ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return String(a.validade || "9999-12-31").localeCompare(String(b.validade || "9999-12-31"));
      });
      if (ordenados[0]) mapa.set(k, ordenados[0].id);
    }
    return mapa;
  }, [itensAtivos]);

  // 8 Indicadores globais (topo)
  const kpisGlobais = useMemo(() => {
    const prodMap = new Map<
      string,
      { saldoTotal: number; reservadoTotal: number; minimoMax: number }
    >();
    let vencem90 = 0;
    let vencidos = 0;
    let valorTotal = 0;

    for (const it of itensAtivos) {
      const k = chaveProduto(it);
      const atual = prodMap.get(k) || { saldoTotal: 0, reservadoTotal: 0, minimoMax: 0 };
      atual.saldoTotal += Number(it.quantidade || 0);
      atual.reservadoTotal += Number(it.quantidade_reservada || 0);
      atual.minimoMax = Math.max(atual.minimoMax, Number(it.estoque_minimo || 0));
      prodMap.set(k, atual);

      valorTotal += valorTotalItem(it);

      if (Number(it.quantidade || 0) > 0) {
        const dias = diasAte(it.validade, h);
        if (dias !== null) {
          if (dias < 0) vencidos++;
          else if (dias <= 90) vencem90++;
        }
      }
    }

    let comEstoque = 0;
    let semEstoque = 0;
    let abaixoMinimo = 0;
    let comReservas = 0;

    for (const p of prodMap.values()) {
      if (p.saldoTotal > 0) comEstoque++;
      else semEstoque++;
      if (p.minimoMax > 0 && p.saldoTotal < p.minimoMax) abaixoMinimo++;
      if (p.reservadoTotal > 0) comReservas++;
    }

    return {
      cadastrados: prodMap.size,
      comEstoque,
      semEstoque,
      abaixoMinimo,
      vencem90,
      vencidos,
      comReservas,
      valorTotal,
    };
  }, [itensAtivos, h]);

  // Opções de Almoxarifado
  const almoxarifadosDisponiveis = useMemo(() => {
    const set = new Set<string>(ALMOXARIFADOS_PADRAO);
    for (const it of itensAtivos) {
      if (it.almoxarifado) set.add(it.almoxarifado);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [itensAtivos]);

  // Categorias com contagem de produtos distintos
  const categoriasResumo = useMemo(() => {
    const map = new Map<string, Set<string>>();
    const todosProds = new Set<string>();
    for (const it of itensAtivos) {
      const cat = (it.categoria || "OUTRO").toUpperCase();
      const k = chaveProduto(it);
      todosProds.add(k);
      const set = map.get(cat) || new Set<string>();
      set.add(k);
      map.set(cat, set);
    }
    const lista = Array.from(map.entries())
      .map(([nome, set]) => ({ nome, produtos: set.size }))
      .sort((a, b) => b.produtos - a.produtos);
    return { totalProdutos: todosProds.size, lista };
  }, [itensAtivos]);

  // Lista filtrada
  const filtrados = useMemo(() => {
    const q = normTexto(busca);
    return itensAtivos
      .filter((it) => {
        if (almoxarifado !== "todos" && (it.almoxarifado || "Sem almoxarifado") !== almoxarifado) {
          return false;
        }
        if (categoriaAtiva !== "TODAS" && (it.categoria || "OUTRO").toUpperCase() !== categoriaAtiva) {
          return false;
        }
        const qtd = Number(it.quantidade || 0);
        const res = Number(it.quantidade_reservada || 0);
        const disp = saldoDisponivelEstoque(it);

        if (disponibilidade === "com_estoque" && qtd <= 0) return false;
        if (disponibilidade === "sem_estoque" && qtd > 0) return false;
        if (disponibilidade === "com_reservas" && res <= 0) return false;

        if (apenasComSaldo && disp <= 0) return false;
        if (apenasAbaixoMinimo && !(Number(it.estoque_minimo || 0) > 0 && qtd < Number(it.estoque_minimo || 0))) {
          return false;
        }

        const dias = diasAte(it.validade, h);
        const modoVal = vencendo90Check ? "vencendo_90" : validadeFiltro;
        if (modoVal === "vencidos" && !(dias !== null && dias < 0)) return false;
        if (modoVal === "vencendo_90" && !(dias !== null && dias >= 0 && dias <= 90)) return false;
        if (modoVal === "validos" && dias !== null && dias < 0) return false;

        if (apenasLotePrioritario) {
          const priId = lotePrioritarioPorProduto.get(chaveProduto(it));
          if (priId !== it.id) return false;
        }

        if (q) {
          const alvo = normTexto(
            `${it.nome} ${it.codigo_interno || ""} ${it.codigo_barras || ""} ${it.lote || ""} ${it.validade || ""} ${it.localizacao || ""} ${it.categoria || ""} ${it.almoxarifado || ""}`,
          );
          if (!alvo.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmpNome = a.nome.localeCompare(b.nome, "pt-BR");
        if (cmpNome !== 0) return cmpNome;
        return String(a.validade || "9999-12-31").localeCompare(String(b.validade || "9999-12-31"));
      });
  }, [
    itensAtivos,
    almoxarifado,
    categoriaAtiva,
    disponibilidade,
    validadeFiltro,
    apenasAbaixoMinimo,
    apenasComSaldo,
    vencendo90Check,
    apenasLotePrioritario,
    lotePrioritarioPorProduto,
    busca,
    h,
  ]);

  // Indicadores do resultado filtrado (4 cards)
  const indicadoresFiltrados = useMemo(() => {
    const prods = new Set<string>();
    let lotesAtivos = 0;
    let valorTotal = 0;
    let proxVenc: string | null = null;

    for (const it of filtrados) {
      if (Number(it.quantidade || 0) > 0) {
        prods.add(chaveProduto(it));
        lotesAtivos++;
      }
      valorTotal += valorTotalItem(it);
      if (it.validade && /^\d{4}-\d{2}-\d{2}/.test(it.validade) && Number(it.quantidade || 0) > 0) {
        if (!proxVenc || it.validade < proxVenc) {
          proxVenc = it.validade;
        }
      }
    }

    return {
      produtosEmEstoque: prods.size,
      lotesAtivos,
      valorTotal,
      proxVenc,
    };
  }, [filtrados]);

  const limparFiltros = () => {
    setAlmoxarifado("todos");
    setDisponibilidade("todas");
    setValidadeFiltro("todas");
    setApenasAbaixoMinimo(false);
    setCategoriaAtiva("TODAS");
    setBusca("");
    setApenasLotePrioritario(false);
    setApenasComSaldo(false);
    setVencendo90Check(false);
  };

  const abrirNovo = () => {
    setItemEmEdicao(null);
    setModoModalEst("escolher_categoria");
    setModalEst(true);
  };

  const abrirEditar = (it: HcEstoqueItem) => {
    setItemEmEdicao(it);
    setModoModalEst("editar");
    setModalEst(true);
  };

  const salvarItemCompleto = async ({
    item,
    registrarEntradaInicial,
    qtdEntrada,
    isNovoLoteExistente,
  }: NovoItemEstoqueSubmit) => {
    const idSalvo = await estoque.salvar(item);
    if (registrarEntradaInicial && qtdEntrada > 0) {
      await movs.salvar({
        estoque_id: idSalvo,
        item_nome: item.nome,
        lote: item.lote || "",
        tipo: "entrada",
        quantidade: qtdEntrada,
        motivo: isNovoLoteExistente
          ? item.nota_fiscal
            ? `Novo lote (GTIN existente) · NF ${item.nota_fiscal}`
            : "Entrada de novo lote (produto existente)"
          : item.nota_fiscal
            ? `Entrada inicial · NF ${item.nota_fiscal}`
            : "Entrada inicial de cadastro",
        paciente_nome: item.fornecedor ? `Fornecedor: ${item.fornecedor}` : "",
        responsavel: perfil?.nome || "Farmácia",
      });
    }
    await registrarAuditoria({
      setor: "Farmácia",
      modulo: "Itens e Estoque",
      acao: isNovoLoteExistente
        ? "Entrada de novo lote"
        : item.id
          ? "Edição de item/lote"
          : "Novo cadastro de item",
      protocolo: item.codigo_interno || item.lote || "",
      detalhe: `${item.nome} · Cat: ${item.categoria} · Lote ${item.lote || "—"} · Saldo ${item.quantidade} ${item.unidade} · Custo ${moeda(Number(item.custo_unitario || 0))}`,
      usuario: perfil?.nome || "Farmácia",
    });
    toast.success(
      isNovoLoteExistente
        ? "Novo lote registrado com sucesso!"
        : item.id
          ? "Cadastro atualizado com sucesso!"
          : "Produto cadastrado com sucesso!",
    );
  };

  const abrirMov = (it: HcEstoqueItem, tipo: TipoMovEstoque = "entrada") => {
    setFm({
      estoque_id: it.id,
      tipo,
      quantidade: 1,
      motivo: "",
      paciente_nome: "",
      responsavel: perfil?.nome || "",
    });
    setModalMov(true);
  };

  const salvarMov = async () => {
    const it = estoque.items.find((x) => x.id === fm.estoque_id);
    if (!it) return;
    const qtd = Number(fm.quantidade) || 0;
    if (qtd <= 0) {
      toast.error("Informe uma quantidade maior que zero.");
      return;
    }
    const soma = fm.tipo === "entrada" || fm.tipo === "devolucao";
    const disp = saldoDisponivelEstoque(it);
    if (!soma && fm.tipo !== "ajuste" && disp < qtd) {
      toast.error(`Saldo disponível insuficiente (${disp} ${it.unidade}).`);
      return;
    }

    setSalvandoMov(true);
    try {
      const novaQtd =
        fm.tipo === "ajuste"
          ? qtd
          : soma
            ? Number(it.quantidade || 0) + qtd
            : Math.max(0, Number(it.quantidade || 0) - qtd);
      const custo = Number(it.custo_unitario || 0);
      await estoque.salvar({
        ...it,
        quantidade: novaQtd,
        valor_total: Math.round(novaQtd * custo * 100) / 100,
      });
      await movs.salvar({
        estoque_id: it.id,
        item_nome: it.nome,
        lote: it.lote || "",
        tipo: fm.tipo,
        quantidade: qtd,
        motivo: fm.motivo.trim() || TIPO_MOV_LABEL[fm.tipo],
        paciente_nome: fm.paciente_nome.trim(),
        responsavel: fm.responsavel.trim() || perfil?.nome || "Farmácia",
      });
      toast.success(`Movimentação registrada! Novo saldo: ${novaQtd} ${it.unidade}.`);
      setModalMov(false);
    } finally {
      setSalvandoMov(false);
    }
  };

  const excluirAdministrativamente = async (it: HcEstoqueItem) => {
    if (!window.confirm(`Mover "${it.nome}" (Lote ${it.lote || "—"}) para Excluídos administrativamente?`)) {
      return;
    }
    await estoque.salvar({
      ...it,
      excluido_admin: true,
      excluido_em: new Date().toISOString(),
    });
    toast.success("Item movido para Excluídos administrativamente.");
  };

  const restaurarItem = async (it: HcEstoqueItem) => {
    await estoque.salvar({
      ...it,
      excluido_admin: false,
      excluido_em: "",
    });
    toast.success(`"${it.nome}" restaurado para o Estoque ativo.`);
  };

  const baixarJsonEstoque = () => {
    const payload = {
      sistema: "ADS CONTROL · Farmácia",
      gerado_em: new Date().toISOString(),
      indicadores: kpisGlobais,
      total_registros: itensAtivos.length,
      itens_e_lotes: itensAtivos,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `estoque-farmacia-${hoje()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("JSON completo do estoque baixado!");
  };

  const exportCols = useMemo(
    () => [
      { header: "Produto", accessor: (r: HcEstoqueItem) => r.nome },
      { header: "Cód. Interno", accessor: (r: HcEstoqueItem) => r.codigo_interno || "—" },
      { header: "GTIN / Barras", accessor: (r: HcEstoqueItem) => r.codigo_barras || "—" },
      { header: "Categoria", accessor: (r: HcEstoqueItem) => r.categoria || "OUTRO" },
      { header: "Lote", accessor: (r: HcEstoqueItem) => r.lote || "—" },
      { header: "Validade", accessor: (r: HcEstoqueItem) => fmtData(r.validade) },
      { header: "Saldo", accessor: (r: HcEstoqueItem) => Number(r.quantidade || 0) },
      { header: "Unidade", accessor: (r: HcEstoqueItem) => r.unidade || "un" },
      { header: "Custo Unit.", accessor: (r: HcEstoqueItem) => moeda(Number(r.custo_unitario || 0)) },
      { header: "Valor Total", accessor: (r: HcEstoqueItem) => moeda(valorTotalItem(r)) },
      { header: "Almoxarifado", accessor: (r: HcEstoqueItem) => r.almoxarifado || "—" },
    ],
    [],
  );

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Inventário / Itens e estoque</p>
          <h1 className="text-2xl font-bold tracking-tight text-navy">Itens e estoque</h1>
          <p className="text-xs text-muted-foreground">
            {estoque.loading
              ? "Carregando estoque em tempo real..."
              : `${kpisGlobais.cadastrados} produtos distintos · ${itensAtivos.length} lotes registrados`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportButtons
            rows={filtrados}
            cols={exportCols}
            filename={`estoque-farmacia-${hoje()}`}
            title="Itens e Estoque — Farmácia ADS Control"
          />
          <Button variant="ghost" onClick={baixarJsonEstoque}>
            <Download className="h-4 w-4" />
            Salvar dados em JSON
          </Button>
          <Button onClick={abrirNovo}>
            <Plus className="h-4 w-4" />
            Novo cadastro
          </Button>
        </div>
      </div>

      {/* 3 Abas */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAba("ativo")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            aba === "ativo"
              ? "bg-navy text-white shadow-sm"
              : "border border-border bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Estoque ativo ({itensAtivos.length})
        </button>
        <button
          type="button"
          onClick={() => setAba("historico")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            aba === "historico"
              ? "bg-navy text-white shadow-sm"
              : "border border-border bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Histórico de Lotes ({movs.items.length})
        </button>
        <button
          type="button"
          onClick={() => setAba("excluidos")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            aba === "excluidos"
              ? "bg-navy text-white shadow-sm"
              : "border border-border bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Excluídos administrativamente ({itensExcluidos.length})
        </button>
      </div>

      {aba === "ativo" && (
        <>
          {/* 8 KPI Cards (2 linhas x 4 colunas) */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <button
              type="button"
              onClick={limparFiltros}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition hover:border-navy/40"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Box className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Produtos Cadastrados
                </p>
                <p className="text-xl font-extrabold text-navy">{kpisGlobais.cadastrados}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                limparFiltros();
                setDisponibilidade("com_estoque");
              }}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition hover:border-emerald-400"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <PackageCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Com Estoque
                </p>
                <p className="text-xl font-extrabold text-emerald-700">{kpisGlobais.comEstoque}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                limparFiltros();
                setDisponibilidade("sem_estoque");
              }}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition hover:border-slate-400"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <PackageX className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Sem Estoque
                </p>
                <p className="text-xl font-extrabold text-slate-700">{kpisGlobais.semEstoque}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                limparFiltros();
                setApenasAbaixoMinimo(true);
              }}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition hover:border-amber-400"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Abaixo do Mínimo
                </p>
                <p className="text-xl font-extrabold text-amber-700">{kpisGlobais.abaixoMinimo}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                limparFiltros();
                setValidadeFiltro("vencendo_90");
              }}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition hover:border-amber-400"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <CalendarClock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Vencem em 90 Dias
                </p>
                <p className="text-xl font-extrabold text-orange-700">{kpisGlobais.vencem90}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                limparFiltros();
                setValidadeFiltro("vencidos");
              }}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition hover:border-rose-400"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <CalendarX2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Vencidos
                </p>
                <p className="text-xl font-extrabold text-rose-700">{kpisGlobais.vencidos}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                limparFiltros();
                setDisponibilidade("com_reservas");
              }}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition hover:border-indigo-400"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Lock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Com Reservas Ativas
                </p>
                <p className="text-xl font-extrabold text-indigo-700">{kpisGlobais.comReservas}</p>
              </div>
            </button>

            <div className="flex items-center gap-3 rounded-2xl border border-gold/40 bg-gradient-to-br from-amber-50/50 to-white p-4 shadow-sm">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100/80 text-amber-800">
                <Wallet className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Valor Total do Estoque
                </p>
                <p className="text-lg font-extrabold text-navy">{moeda(kpisGlobais.valorTotal)}</p>
              </div>
            </div>
          </div>

          {/* Barra de Filtros */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[190px]">
                <Field label="Almoxarifado">
                  <Select value={almoxarifado} onChange={(e) => setAlmoxarifado(e.target.value)}>
                    <option value="todos">Todos</option>
                    {almoxarifadosDisponiveis.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <div className="min-w-[180px]">
                <Field label="Disponibilidade">
                  <Select
                    value={disponibilidade}
                    onChange={(e) => setDisponibilidade(e.target.value as typeof disponibilidade)}
                  >
                    <option value="todas">Todas</option>
                    <option value="com_estoque">Com estoque</option>
                    <option value="sem_estoque">Sem estoque</option>
                    <option value="com_reservas">Com reservas ativas</option>
                  </Select>
                </Field>
              </div>
              <div className="min-w-[180px]">
                <Field label="Validade">
                  <Select
                    value={validadeFiltro}
                    onChange={(e) => setValidadeFiltro(e.target.value as typeof validadeFiltro)}
                  >
                    <option value="todas">Todas</option>
                    <option value="vencendo_90">Vencem em 90 dias</option>
                    <option value="vencidos">Vencidos</option>
                    <option value="validos">Dentro do prazo</option>
                  </Select>
                </Field>
              </div>
              <label className="mb-2 flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy">
                <input
                  type="checkbox"
                  checked={apenasAbaixoMinimo}
                  onChange={(e) => setApenasAbaixoMinimo(e.target.checked)}
                />
                Abaixo do mínimo
              </label>
              <button
                type="button"
                onClick={limparFiltros}
                className="mb-2 ml-auto text-xs font-semibold text-muted-foreground hover:text-navy"
              >
                Limpar filtros
              </button>
            </div>
          </div>

          {/* Categorias — Produtos em estoque */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Categorias — Produtos em Estoque
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              <button
                type="button"
                onClick={() => setCategoriaAtiva("TODAS")}
                className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                  categoriaAtiva === "TODAS"
                    ? "border-navy bg-navy text-white shadow-sm"
                    : "border-border bg-card hover:bg-slate-50"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    categoriaAtiva === "TODAS" ? "bg-white/15 text-gold" : "bg-slate-100 text-navy"
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">TODAS</p>
                  <p
                    className={`text-[11px] ${
                      categoriaAtiva === "TODAS" ? "text-white/75" : "text-muted-foreground"
                    }`}
                  >
                    {categoriasResumo.totalProdutos} produtos
                  </p>
                </div>
              </button>

              {categoriasResumo.lista.map((cat) => {
                const ativa = categoriaAtiva === cat.nome;
                return (
                  <button
                    key={cat.nome}
                    type="button"
                    onClick={() => setCategoriaAtiva(cat.nome)}
                    className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                      ativa
                        ? "border-navy bg-navy text-white shadow-sm"
                        : "border-border bg-card hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        ativa ? "bg-white/15 text-gold" : "bg-slate-100 text-navy"
                      }`}
                    >
                      <Boxes className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{cat.nome}</p>
                      <p className={`text-[11px] ${ativa ? "text-white/75" : "text-muted-foreground"}`}>
                        {cat.produtos} {cat.produtos === 1 ? "produto" : "produtos"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Busca + Checkboxes rápidos */}
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={busca}
                onChange={(e) => {
                  setBusca(e.target.value);
                  setLimiteExibicao(80);
                }}
                placeholder="Buscar por produto, Código Interno, GTIN, lote do fabricante, validade ou localização..."
                className="pl-10"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5">
                <input
                  type="checkbox"
                  checked={apenasLotePrioritario}
                  onChange={(e) => setApenasLotePrioritario(e.target.checked)}
                />
                <Star className="h-3.5 w-3.5 text-amber-500" />
                Apenas lote prioritário
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5">
                <input
                  type="checkbox"
                  checked={apenasComSaldo}
                  onChange={(e) => setApenasComSaldo(e.target.checked)}
                />
                Apenas com saldo
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5">
                <input
                  type="checkbox"
                  checked={vencendo90Check}
                  onChange={(e) => setVencendo90Check(e.target.checked)}
                />
                Vencendo em 90 dias
              </label>
            </div>
          </div>

          {/* Indicadores do resultado filtrado */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">
              Indicadores do resultado filtrado
            </p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Produtos em Estoque
                </p>
                <p className="mt-1 text-2xl font-extrabold text-navy">
                  {indicadoresFiltrados.produtosEmEstoque}
                </p>
                <p className="text-[11px] text-muted-foreground">Produtos distintos com saldo positivo</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Lotes Ativos
                </p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                  {indicadoresFiltrados.lotesAtivos}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {filtrados.length} registro(s) no filtro atual
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Valor Total
                </p>
                <p className="mt-1 text-2xl font-extrabold text-navy">
                  {moeda(indicadoresFiltrados.valorTotal)}
                </p>
                <p className="text-[11px] text-muted-foreground">Valor do estoque filtrado</p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Próximo Vencimento
                </p>
                <p className="mt-1 text-2xl font-extrabold text-navy">
                  {indicadoresFiltrados.proxVenc ? fmtData(indicadoresFiltrados.proxVenc) : "—"}
                </p>
                <p className="text-[11px] text-muted-foreground">Validade mais próxima</p>
              </div>
            </div>
          </div>

          {/* Tabela Principal */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Produto / Códigos</th>
                    <th className="px-3 py-3">Categoria</th>
                    <th className="px-3 py-3">Lote & Validade</th>
                    <th className="px-3 py-3 text-right">Saldo / Disp.</th>
                    <th className="px-3 py-3 text-right">Custo Unit.</th>
                    <th className="px-3 py-3 text-right">Valor Total</th>
                    <th className="px-3 py-3">Localização</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtrados.slice(0, limiteExibicao).map((it) => {
                    const dias = diasAte(it.validade, h);
                    const vencido = dias !== null && dias < 0;
                    const vencendo = dias !== null && dias >= 0 && dias <= 90;
                    const prioritario = lotePrioritarioPorProduto.get(chaveProduto(it)) === it.id;
                    const disp = saldoDisponivelEstoque(it);
                    const totalVal = valorTotalItem(it);
                    return (
                      <tr key={it.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-start gap-2">
                            {prioritario && Number(it.quantidade || 0) > 0 && (
                              <Star
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
                                aria-label="Lote prioritário FEFO"
                              />
                            )}
                            <div>
                              <p className="font-semibold text-navy">{it.nome}</p>
                              <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                                {it.codigo_interno ? `Cód: ${it.codigo_interno}` : ""}
                                {it.codigo_interno && it.codigo_barras ? " · " : ""}
                                {it.codigo_barras ? `GTIN: ${it.codigo_barras}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${corCategoria(
                              it.categoria || "OUTRO",
                            )}`}
                          >
                            {it.categoria || "OUTRO"}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-mono text-[11px] font-semibold text-slate-700">
                            {it.lote || "Sem lote"}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <span className="text-[11px] text-muted-foreground">
                              {fmtData(it.validade)}
                            </span>
                            {vencido && (
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                Vencido
                              </span>
                            )}
                            {vencendo && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                {dias}d
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right">
                          <p
                            className={`font-bold ${
                              disp <= 0
                                ? "text-rose-600"
                                : Number(it.estoque_minimo || 0) > 0 && disp < Number(it.estoque_minimo || 0)
                                  ? "text-amber-700"
                                  : "text-navy"
                            }`}
                          >
                            {Number(it.quantidade || 0)} {it.unidade}
                          </p>
                          {Number(it.quantidade_reservada || 0) > 0 && (
                            <p className="text-[10px] text-indigo-600">
                              Res: {it.quantidade_reservada} · Disp: {disp}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-slate-700">
                          {Number(it.custo_unitario || 0) > 0 ? moeda(Number(it.custo_unitario)) : "—"}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-navy">
                          {totalVal > 0 ? moeda(totalVal) : "—"}
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">
                          <p className="font-medium text-slate-700">{it.almoxarifado || "—"}</p>
                          <p className="text-[10px]">{it.localizacao || "—"}</p>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => abrirMov(it, "entrada")}
                              title="Movimentar entrada/saída"
                              className="rounded-lg border border-border bg-white p-1.5 text-navy hover:bg-slate-50"
                            >
                              <ArrowDownUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => abrirEditar(it)}
                              title="Editar item e custo"
                              className="rounded-lg border border-border bg-white p-1.5 text-navy hover:bg-slate-50"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void excluirAdministrativamente(it)}
                              title="Excluir administrativamente"
                              className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filtrados.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-xs text-muted-foreground">
                        Nenhum item encontrado com os filtros atuais.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {filtrados.length > limiteExibicao && (
              <div className="flex items-center justify-between border-t border-border bg-slate-50/70 px-4 py-3 text-xs">
                <span className="text-muted-foreground">
                  Exibindo {limiteExibicao} de {filtrados.length} registros
                </span>
                <Button
                  variant="ghost"
                  onClick={() => setLimiteExibicao((n) => n + 100)}
                >
                  Carregar mais (+100)
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Aba Histórico de Lotes */}
      {aba === "historico" && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-3 py-3">Tipo</th>
                  <th className="px-3 py-3">Produto / Lote</th>
                  <th className="px-3 py-3 text-right">Qtd</th>
                  <th className="px-3 py-3">Motivo / Paciente</th>
                  <th className="px-4 py-3">Responsável</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {movs.items.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-muted-foreground">
                      {fmtData(m.created_at?.slice(0, 10))}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-navy">
                      {TIPO_MOV_LABEL[m.tipo] || m.tipo}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-navy">{m.item_nome}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">Lote: {m.lote || "—"}</p>
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-navy">{m.quantidade}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">
                      {m.motivo}
                      {m.paciente_nome ? ` · ${m.paciente_nome}` : ""}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{m.responsavel || "—"}</td>
                  </tr>
                ))}
                {movs.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-xs text-muted-foreground">
                      Nenhuma movimentação registrada ainda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Aba Excluídos administrativamente */}
      {aba === "excluidos" && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="divide-y divide-border">
            {itensExcluidos.map((it) => (
              <div
                key={it.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-navy">{it.nome}</p>
                  <p className="text-muted-foreground">
                    {it.categoria} · Lote {it.lote || "—"} · Val {fmtData(it.validade)} · Saldo{" "}
                    {it.quantidade} {it.unidade}
                  </p>
                </div>
                <Button variant="ghost" onClick={() => void restaurarItem(it)}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar ao estoque ativo
                </Button>
              </div>
            ))}
            {itensExcluidos.length === 0 && (
              <div className="px-4 py-10 text-center text-xs text-muted-foreground">
                <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-emerald-500" />
                Nenhum item excluído administrativamente.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Completo Novo Cadastro / Edição */}
      <NovoItemEstoqueModal
        open={modalEst}
        modoInicial={modoModalEst}
        itemEdicao={itemEmEdicao}
        itensExistentes={estoque.items}
        almoxarifados={almoxarifadosDisponiveis}
        onClose={() => setModalEst(false)}
        onAbrirExistente={(existente) => {
          setItemEmEdicao(existente);
          setModoModalEst("editar");
        }}
        onSalvar={salvarItemCompleto}
      />

      {/* Modal Movimentação */}
      <Modal
        open={modalMov}
        onClose={() => setModalMov(false)}
        title="Registrar Movimentação de Estoque"
        size="md"
      >
        <div className="space-y-3">
          <Field label="Tipo de movimentação">
            <Select
              value={fm.tipo}
              onChange={(e) => setFm((s) => ({ ...s, tipo: e.target.value as TipoMovEstoque }))}
            >
              {(Object.keys(TIPO_MOV_LABEL) as TipoMovEstoque[]).map((k) => (
                <option key={k} value={k}>
                  {TIPO_MOV_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Quantidade">
            <Input
              type="number"
              min={1}
              value={fm.quantidade}
              onChange={(e) => setFm((s) => ({ ...s, quantidade: Number(e.target.value) || 0 }))}
            />
          </Field>
          <Field label="Motivo / Observação">
            <Input
              value={fm.motivo}
              onChange={(e) => setFm((s) => ({ ...s, motivo: e.target.value }))}
              placeholder="Ex: Compra NF 1234, Dispensação paciente..."
            />
          </Field>
          <Field label="Responsável">
            <Input
              value={fm.responsavel}
              onChange={(e) => setFm((s) => ({ ...s, responsavel: e.target.value }))}
            />
          </Field>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setModalMov(false)}>
            Cancelar
          </Button>
          <Button onClick={salvarMov} disabled={salvandoMov}>
            {salvandoMov ? "Salvando..." : "Confirmar movimentação"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
