import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, Plus, ScanLine, X } from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui-kit";
import { tocarBipErro, tocarBipSucesso } from "@/lib/scanner-audio";
import type { HcEstoqueItem } from "@/lib/homecare-store";

export type CategoriaEscolha = {
  label: string;
  categoria: string;
  classificacao: string;
  dominio: "assistencial" | "administrativo";
};

const CATEGORIAS_ESCOLHA: CategoriaEscolha[] = [
  { label: "Medicamento", categoria: "MEDICAMENTO", classificacao: "Medicamento", dominio: "assistencial" },
  { label: "Material hospitalar", categoria: "MATERIAL HOSPITALAR", classificacao: "Material hospitalar", dominio: "assistencial" },
  { label: "Dieta", categoria: "DIETA", classificacao: "Dieta / Nutrição", dominio: "assistencial" },
  { label: "Fralda", categoria: "FRALDA", classificacao: "Fralda", dominio: "assistencial" },
  { label: "Higiene", categoria: "HIGIENE", classificacao: "Higiene", dominio: "assistencial" },
  { label: "EPI", categoria: "EPI", classificacao: "EPI", dominio: "assistencial" },
  { label: "Insumo", categoria: "MATERIAL HOSPITALAR", classificacao: "Insumo", dominio: "assistencial" },
  { label: "Outro", categoria: "OUTRO", classificacao: "Outro", dominio: "administrativo" },
];

const FORMAS_FARMACEUTICAS = [
  "",
  "Comprimido",
  "Cápsula",
  "Ampola / Solução Injetável",
  "Frasco-Ampola / Pó Liófilo",
  "Solução Oral / Gotas",
  "Suspensão Oral",
  "Xarope",
  "Pomada / Creme / Gel",
  "Colírio / Solução Oftálmica",
  "Spray / Aerossol",
  "Sachê / Pó",
  "Supositório",
  "Adesivo Transdérmico",
];

const VIAS_ADMINISTRACAO = [
  "",
  "Oral (VO)",
  "Intravenosa (IV / EV)",
  "Intramuscular (IM)",
  "Subcutânea (SC)",
  "Tópica / Dermatológica",
  "Inalatória / Nebulização",
  "Sublingual (SL)",
  "Oftálmica",
  "Nasal",
  "Retal",
  "Enteral / Sonda",
];

const UNIDADES_OPCOES = [
  "un",
  "Unidade",
  "Caixa",
  "Comprimido",
  "Cápsula",
  "Ampola",
  "Frasco",
  "Pacote",
  "Par",
  "Bisnaga",
  "Tubo",
  "Rolo",
  "Sachê",
  "L",
  "mL",
];

const LOCALIZACOES_OPCOES = [
  "sede",
  "Farmácia Central",
  "Armário Controlados",
  "Geladeira / Termolábeis",
  "Prateleira A",
  "Prateleira B",
  "Prateleira C",
  "Estoque Geral",
];

/** Converte MM/AAAA para YYYY-MM-DD (último dia do mês) ou aceita YYYY-MM-DD direto */
function mmAaaaParaIso(valor: string): string {
  const v = valor.trim();
  if (!v) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const m = v.match(/^(\d{2})\/(\d{4})$/);
  if (m) {
    const mes = Number(m[1]);
    const ano = Number(m[2]);
    if (mes >= 1 && mes <= 12 && ano >= 2000 && ano <= 2100) {
      const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
      return `${ano}-${String(mes).padStart(2, "0")}-${String(ultimoDia).padStart(2, "0")}`;
    }
  }
  return v;
}

function isoParaMmAaaa(iso?: string): string {
  if (!iso) return "";
  const m = iso.match(/^(\d{4})-(\d{2})/);
  if (m) return `${m[2]}/${m[1]}`;
  return iso;
}

/** Extrai GTIN, Lote e Validade de DataMatrix GS1 ou retorna código bruto */
function parseLeituraInteligente(raw: string): {
  codigo: string;
  gtin?: string;
  lote?: string;
  validadeMmAaaa?: string;
} {
  const s = raw.trim();
  // GS1 com parênteses: (01)07891234567890(17)270531(10)ABC123
  if (s.includes("(01)")) {
    const gtin = s.match(/\(01\)(\d{8,14})/)?.[1];
    const val = s.match(/\(17\)(\d{6})/)?.[1];
    const lote = s.match(/\(10\)([^(]+)/)?.[1]?.trim();
    const validadeMmAaaa = val ? `${val.slice(2, 4)}/20${val.slice(0, 2)}` : undefined;
    return { codigo: gtin || s, gtin, lote, validadeMmAaaa };
  }
  // GS1 sem parênteses começando com 01 + 14 dígitos
  if (/^01\d{14}/.test(s) && s.length > 18) {
    const gtin = s.slice(2, 16);
    const resto = s.slice(16);
    const val = resto.match(/17(\d{6})/)?.[1];
    const loteMatch = resto.match(/10([A-Za-z0-9._-]{2,24})/);
    const validadeMmAaaa = val ? `${val.slice(2, 4)}/20${val.slice(0, 2)}` : undefined;
    return { codigo: gtin, gtin, lote: loteMatch?.[1], validadeMmAaaa };
  }
  return { codigo: s, gtin: /^\d{8,14}$/.test(s) ? s : undefined };
}

export type NovoItemEstoqueSubmit = {
  item: Omit<HcEstoqueItem, "id" | "created_at" | "updated_at"> & {
    id?: string;
    created_at?: string;
  };
  registrarEntradaInicial: boolean;
  qtdEntrada: number;
  isNovoLoteExistente?: boolean;
};

type Props = {
  open: boolean;
  modoInicial: "escolher_categoria" | "editar";
  itemEdicao: HcEstoqueItem | null;
  itensExistentes: HcEstoqueItem[];
  almoxarifados: string[];
  onClose: () => void;
  onAbrirExistente: (item: HcEstoqueItem) => void;
  onSalvar: (dados: NovoItemEstoqueSubmit) => Promise<void>;
};

export function NovoItemEstoqueModal({
  open,
  modoInicial,
  itemEdicao,
  itensExistentes,
  almoxarifados,
  onClose,
  onAbrirExistente,
  onSalvar,
}: Props) {
  const [etapa, setEtapa] = useState<"categoria" | "formulario">("categoria");
  const [salvando, setSalvando] = useState(false);
  const [scanInput, setScanInput] = useState("");
  const [complAberto, setComplAberto] = useState(false);

  // Fluxo "Produto já cadastrado" + painel lateral "Nova entrada de estoque"
  const [produtoExistente, setProdutoExistente] = useState<HcEstoqueItem | null>(null);
  const [drawerNovoLoteAberto, setDrawerNovoLoteAberto] = useState(false);
  const [nlUnidade, setNlUnidade] = useState("Unidade");
  const [nlQtd, setNlQtd] = useState("");
  const [nlValorUnit, setNlValorUnit] = useState("0");
  const [nlNotaFiscal, setNlNotaFiscal] = useState("");
  const [nlLote, setNlLote] = useState("");
  const [nlValidade, setNlValidade] = useState("");
  const [nlFabricacao, setNlFabricacao] = useState("");
  const [nlAlmoxarifado, setNlAlmoxarifado] = useState("Almoxarifado Central");
  const [nlLocalizacao, setNlLocalizacao] = useState("sede");
  const [nlFornecedor, setNlFornecedor] = useState("");

  // Estado do formulário completo
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("MEDICAMENTO");
  const [fabricante, setFabricante] = useState("");
  const [marca, setMarca] = useState("");
  const [apresentacao, setApresentacao] = useState("");
  const [codigoBarras, setCodigoBarras] = useState("");
  const [codigoInterno, setCodigoInterno] = useState("");
  const [registroAnvisa, setRegistroAnvisa] = useState("");
  const [statusCadastro, setStatusCadastro] = useState<"ativo" | "inativo">("ativo");
  const [dominioEstoque, setDominioEstoque] = useState<"assistencial" | "administrativo">("assistencial");
  const [classificacaoFarmacia, setClassificacaoFarmacia] = useState("Medicamento");

  // 2. Dados do medicamento
  const [principioAtivo, setPrincipioAtivo] = useState("");
  const [concentracao, setConcentracao] = useState("");
  const [formaFarmaceutica, setFormaFarmaceutica] = useState("");
  const [viaAdministracao, setViaAdministracao] = useState("");

  // 3. Controle especial
  const [controlado, setControlado] = useState(false);
  const [antimicrobiano, setAntimicrobiano] = useState(false);

  // 4. Unidades e controle
  const [fracionavel, setFracionavel] = useState(false);
  const [fatorConversao, setFatorConversao] = useState("1");
  const [unidadeCompra, setUnidadeCompra] = useState("un");
  const [unidadeEstoque, setUnidadeEstoque] = useState("un");
  const [unidadeDispensacao, setUnidadeDispensacao] = useState("un");
  const [valorEmbalagem, setValorEmbalagem] = useState("0");
  const [custoUnitario, setCustoUnitario] = useState("0");

  // 5. Rastreabilidade
  const [controlaLote, setControlaLote] = useState(true);
  const [controlaValidade, setControlaValidade] = useState(true);
  const [controlaSerie, setControlaSerie] = useState(false);

  // Complementares
  const [estoqueMinimo, setEstoqueMinimo] = useState("0");
  const [observacoes, setObservacoes] = useState("");

  // Entrada inicial de estoque (opcional)
  const [unidadeRecebida, setUnidadeRecebida] = useState("Unidade");
  const [qtdRecebida, setQtdRecebida] = useState("0");
  const [valorUnitEntrada, setValorUnitEntrada] = useState("0");
  const [notaFiscal, setNotaFiscal] = useState("");
  const [loteFabricante, setLoteFabricante] = useState("");
  const [validadeMmAaaa, setValidadeMmAaaa] = useState("");
  const [fabricacaoMmAaaa, setFabricacaoMmAaaa] = useState("");
  const [almoxarifado, setAlmoxarifado] = useState("Almoxarifado Central");
  const [localizacao, setLocalizacao] = useState("sede");
  const [fornecedor, setFornecedor] = useState("");

  const scanRef = useRef<HTMLInputElement | null>(null);

  const isMedicamento =
    categoria.toUpperCase().includes("MEDICAMENTO") ||
    classificacaoFarmacia.toLowerCase().includes("medicamento");

  const resetarComCategoria = (esc: CategoriaEscolha) => {
    setNome("");
    setCategoria(esc.categoria);
    setFabricante("");
    setMarca("");
    setApresentacao("");
    setCodigoBarras("");
    setCodigoInterno("");
    setRegistroAnvisa("");
    setStatusCadastro("ativo");
    setDominioEstoque(esc.dominio);
    setClassificacaoFarmacia(esc.classificacao);
    setPrincipioAtivo("");
    setConcentracao("");
    setFormaFarmaceutica("");
    setViaAdministracao("");
    setControlado(false);
    setAntimicrobiano(false);
    setFracionavel(false);
    setFatorConversao("1");
    setUnidadeCompra("un");
    setUnidadeEstoque("un");
    setUnidadeDispensacao("un");
    setValorEmbalagem("0");
    setCustoUnitario("0");
    setControlaLote(esc.categoria.includes("MEDICAMENTO") || esc.categoria === "DIETA");
    setControlaValidade(esc.categoria.includes("MEDICAMENTO") || esc.categoria === "DIETA");
    setControlaSerie(false);
    setEstoqueMinimo("0");
    setObservacoes("");
    setUnidadeRecebida("Unidade");
    setQtdRecebida("0");
    setValorUnitEntrada("0");
    setNotaFiscal("");
    setLoteFabricante("");
    setValidadeMmAaaa("");
    setFabricacaoMmAaaa("");
    setAlmoxarifado("Almoxarifado Central");
    setLocalizacao("sede");
    setFornecedor("");
    setScanInput("");
    setComplAberto(false);
  };

  useEffect(() => {
    if (!open) return;
    if (modoInicial === "editar" && itemEdicao) {
      setEtapa("formulario");
      setNome(itemEdicao.nome || "");
      setCategoria(itemEdicao.categoria || "OUTRO");
      setFabricante(itemEdicao.fabricante || "");
      setMarca(itemEdicao.marca || "");
      setApresentacao(itemEdicao.apresentacao || "");
      setCodigoBarras(itemEdicao.codigo_barras || "");
      setCodigoInterno(itemEdicao.codigo_interno || "");
      setRegistroAnvisa(itemEdicao.registro_anvisa || "");
      setStatusCadastro(itemEdicao.status_cadastro || "ativo");
      setDominioEstoque(itemEdicao.dominio_estoque || "assistencial");
      setClassificacaoFarmacia(itemEdicao.classificacao_farmacia || itemEdicao.categoria || "Medicamento");
      setPrincipioAtivo(itemEdicao.principio_ativo || "");
      setConcentracao(itemEdicao.concentracao || "");
      setFormaFarmaceutica(itemEdicao.forma_farmaceutica || "");
      setViaAdministracao(itemEdicao.via_administracao || "");
      setControlado(Boolean(itemEdicao.controlado));
      setAntimicrobiano(Boolean(itemEdicao.antimicrobiano));
      setFracionavel(Boolean(itemEdicao.fracionavel));
      setFatorConversao(String(itemEdicao.fator_conversao || 1));
      setUnidadeCompra(itemEdicao.unidade_compra || itemEdicao.unidade || "un");
      setUnidadeEstoque(itemEdicao.unidade || "un");
      setUnidadeDispensacao(itemEdicao.unidade_dispensacao || itemEdicao.unidade || "un");
      setValorEmbalagem(String(itemEdicao.valor_embalagem ?? itemEdicao.custo_unitario ?? 0));
      setCustoUnitario(String(itemEdicao.custo_unitario ?? 0));
      setControlaLote(itemEdicao.controla_lote ?? true);
      setControlaValidade(itemEdicao.controla_validade ?? true);
      setControlaSerie(Boolean(itemEdicao.controla_serie));
      setEstoqueMinimo(String(itemEdicao.estoque_minimo ?? 0));
      setObservacoes(itemEdicao.observacoes || "");
      setUnidadeRecebida(itemEdicao.unidade || "Unidade");
      setQtdRecebida(String(itemEdicao.quantidade ?? 0));
      setValorUnitEntrada(String(itemEdicao.custo_unitario ?? 0));
      setNotaFiscal(itemEdicao.nota_fiscal || "");
      setLoteFabricante(itemEdicao.lote || "");
      setValidadeMmAaaa(isoParaMmAaaa(itemEdicao.validade));
      setFabricacaoMmAaaa(isoParaMmAaaa(itemEdicao.data_fabricacao));
      setAlmoxarifado(itemEdicao.almoxarifado || "Almoxarifado Central");
      setLocalizacao(itemEdicao.localizacao || "sede");
      setFornecedor(itemEdicao.fornecedor || "");
      setScanInput("");
      setComplAberto(Boolean(itemEdicao.observacoes || itemEdicao.estoque_minimo));
      setProdutoExistente(null);
      setDrawerNovoLoteAberto(false);
    } else {
      setEtapa("categoria");
      setProdutoExistente(null);
      setDrawerNovoLoteAberto(false);
    }
  }, [open, modoInicial, itemEdicao]);

  const abrirModalProdutoExistente = (
    existente: HcEstoqueItem,
    extra?: { lote?: string; validadeMmAaaa?: string },
  ) => {
    // Carrega os dados conhecidos no formulário de fundo
    setNome(existente.nome || "");
    setCategoria(existente.categoria || "MEDICAMENTO");
    setFabricante(existente.fabricante || "");
    setMarca(existente.marca || "");
    setApresentacao(existente.apresentacao || "");
    setCodigoBarras(existente.codigo_barras || "");
    setCodigoInterno(existente.codigo_interno || "");
    setRegistroAnvisa(existente.registro_anvisa || "");
    setStatusCadastro(existente.status_cadastro || "ativo");
    setDominioEstoque(existente.dominio_estoque || "assistencial");
    setClassificacaoFarmacia(existente.classificacao_farmacia || existente.categoria || "Medicamento");
    setPrincipioAtivo(existente.principio_ativo || "");
    setConcentracao(existente.concentracao || "");
    setFormaFarmaceutica(existente.forma_farmaceutica || "");
    setViaAdministracao(existente.via_administracao || "");
    setControlado(Boolean(existente.controlado));
    setAntimicrobiano(Boolean(existente.antimicrobiano));
    setFracionavel(Boolean(existente.fracionavel));
    setFatorConversao(String(existente.fator_conversao ?? 1));
    setUnidadeCompra(existente.unidade_compra || existente.unidade || "un");
    setUnidadeEstoque(existente.unidade || "un");
    setUnidadeDispensacao(existente.unidade_dispensacao || existente.unidade || "un");
    setValorEmbalagem(String(existente.valor_embalagem ?? 0));
    setCustoUnitario(String(existente.custo_unitario ?? 0));
    setControlaLote(existente.controla_lote ?? true);
    setControlaValidade(existente.controla_validade ?? true);
    setControlaSerie(Boolean(existente.controla_serie));
    setEstoqueMinimo(String(existente.estoque_minimo ?? 0));
    setObservacoes(existente.observacoes || "");

    // Prepara painel lateral "Nova entrada de estoque"
    const unidadeBase = existente.unidade_compra || existente.unidade || "Unidade";
    setNlUnidade(UNIDADES_OPCOES.includes(unidadeBase) ? unidadeBase : "Unidade");
    setNlQtd("");
    setNlValorUnit(String(existente.custo_unitario ?? 0));
    setNlNotaFiscal("");
    setNlLote(extra?.lote || "");
    setNlValidade(extra?.validadeMmAaaa || "");
    setNlFabricacao("");
    setNlAlmoxarifado(existente.almoxarifado || almoxarifados[0] || "Almoxarifado Central");
    setNlLocalizacao(existente.localizacao || "sede");
    setNlFornecedor(existente.fornecedor || "");

    setProdutoExistente(existente);
    setDrawerNovoLoteAberto(false);
  };

  const buscarProdutoPorCodigo = (codigoRaw: string): HcEstoqueItem | undefined => {
    const alvo = codigoRaw.trim().toUpperCase();
    if (!alvo) return undefined;
    return itensExistentes.find(
      (i) =>
        !i.excluido_admin &&
        ((i.codigo_barras && i.codigo_barras.trim().toUpperCase() === alvo) ||
          (i.codigo_interno && i.codigo_interno.trim().toUpperCase() === alvo)),
    );
  };

  const verificarCodigoBarrasDigitado = (valorRaw: string) => {
    if (itemEdicao) return;
    const limpo = valorRaw.trim();
    if (limpo.length < 4) return;
    const parsed = parseLeituraInteligente(limpo);
    const existente = buscarProdutoPorCodigo(parsed.codigo);
    if (existente) {
      tocarBipSucesso();
      abrirModalProdutoExistente(existente, {
        lote: parsed.lote,
        validadeMmAaaa: parsed.validadeMmAaaa,
      });
    }
  };

  const handleRegistrarNovoLote = async () => {
    if (!produtoExistente) return;
    const qtdNum = Math.max(0, Number(String(nlQtd).replace(",", ".")) || 0);
    if (qtdNum <= 0) {
      tocarBipErro();
      toast.error("Informe a Quantidade recebida para este novo lote.");
      return;
    }

    const valIso = mmAaaaParaIso(nlValidade);
    const fabIso = mmAaaaParaIso(nlFabricacao);
    const exigeLoteValidade =
      Boolean(produtoExistente.controla_lote) ||
      Boolean(produtoExistente.controla_validade) ||
      produtoExistente.categoria.toUpperCase().includes("MEDICAMENTO") ||
      produtoExistente.categoria.toUpperCase().includes("MATERIAL") ||
      produtoExistente.categoria.toUpperCase().includes("DIETA");

    if (exigeLoteValidade && (!nlLote.trim() || !valIso)) {
      tocarBipErro();
      toast.error("Informe o Lote do fabricante e a Validade (MM/AAAA) para registrar esta entrada.");
      return;
    }

    const custoNum = Number(String(nlValorUnit).replace(",", ".")) || Number(produtoExistente.custo_unitario || 0);

    setSalvando(true);
    try {
      await onSalvar({
        item: {
          item_id: produtoExistente.item_id,
          nome: produtoExistente.nome,
          codigo_interno: produtoExistente.codigo_interno || "",
          apresentacao: produtoExistente.apresentacao || "",
          categoria: produtoExistente.categoria,
          codigo_barras: produtoExistente.codigo_barras || "",
          fabricante: produtoExistente.fabricante || "",
          marca: produtoExistente.marca || "",
          registro_anvisa: produtoExistente.registro_anvisa || "",
          status_cadastro: produtoExistente.status_cadastro || "ativo",
          dominio_estoque: produtoExistente.dominio_estoque || "assistencial",
          classificacao_farmacia: produtoExistente.classificacao_farmacia || produtoExistente.categoria,
          principio_ativo: produtoExistente.principio_ativo || "",
          concentracao: produtoExistente.concentracao || "",
          forma_farmaceutica: produtoExistente.forma_farmaceutica || "",
          via_administracao: produtoExistente.via_administracao || "",
          antimicrobiano: Boolean(produtoExistente.antimicrobiano),
          fracionavel: Boolean(produtoExistente.fracionavel),
          fator_conversao: produtoExistente.fator_conversao ?? 1,
          unidade_compra: produtoExistente.unidade_compra || produtoExistente.unidade || "un",
          unidade_dispensacao: produtoExistente.unidade_dispensacao || produtoExistente.unidade || "un",
          valor_embalagem: produtoExistente.valor_embalagem ?? 0,
          controla_lote: produtoExistente.controla_lote ?? true,
          controla_validade: produtoExistente.controla_validade ?? true,
          controla_serie: Boolean(produtoExistente.controla_serie),
          nota_fiscal: nlNotaFiscal.trim(),
          fornecedor: nlFornecedor.trim(),
          observacoes: produtoExistente.observacoes || "",
          lote: nlLote.trim(),
          data_fabricacao: fabIso,
          validade: valIso,
          quantidade: qtdNum,
          quantidade_reservada: 0,
          estoque_minimo: produtoExistente.estoque_minimo ?? 0,
          unidade: produtoExistente.unidade || nlUnidade || "Unidade",
          almoxarifado: nlAlmoxarifado || produtoExistente.almoxarifado || "Almoxarifado Central",
          localizacao: nlLocalizacao || produtoExistente.localizacao || "sede",
          custo_unitario: custoNum,
          valor_total: Math.round(qtdNum * custoNum * 100) / 100,
          lote_status: "disponivel",
          situacao: "Regular",
          excluido_admin: false,
          controlado: Boolean(produtoExistente.controlado),
        },
        registrarEntradaInicial: true,
        qtdEntrada: qtdNum,
        isNovoLoteExistente: true,
      });
      setProdutoExistente(null);
      setDrawerNovoLoteAberto(false);
      onClose();
    } finally {
      setSalvando(false);
    }
  };

  // Recalcula custo unitário quando valor da embalagem ou fator muda
  const custoCalculado = useMemo(() => {
    const val = Number(String(valorEmbalagem).replace(",", ".")) || 0;
    const fat = Math.max(1, Number(fatorConversao) || 1);
    if (val > 0) return Math.round((val / fat) * 100) / 100;
    return Number(String(custoUnitario).replace(",", ".")) || 0;
  }, [valorEmbalagem, fatorConversao, custoUnitario]);

  const processarLeitura = () => {
    const raw = scanInput.trim();
    if (!raw) return;
    const parsed = parseLeituraInteligente(raw);
    const existente = buscarProdutoPorCodigo(parsed.codigo);

    if (existente) {
      tocarBipSucesso();
      abrirModalProdutoExistente(existente, {
        lote: parsed.lote,
        validadeMmAaaa: parsed.validadeMmAaaa,
      });
      setScanInput("");
      return;
    }

    tocarBipSucesso();
    if (parsed.gtin) setCodigoBarras(parsed.gtin);
    else setCodigoBarras(parsed.codigo);
    if (parsed.lote) setLoteFabricante(parsed.lote);
    if (parsed.validadeMmAaaa) setValidadeMmAaaa(parsed.validadeMmAaaa);
    toast.success(
      parsed.lote
        ? `DataMatrix GS1 lido: GTIN ${parsed.gtin}, Lote ${parsed.lote}${parsed.validadeMmAaaa ? `, Val. ${parsed.validadeMmAaaa}` : ""}`
        : `Código ${parsed.codigo} preenchido no campo GTIN / Código de barras.`,
    );
    setScanInput("");
  };

  const handleSubmit = async () => {
    if (!nome.trim()) {
      tocarBipErro();
      toast.error("Informe o Nome do item.");
      return;
    }

    const qtdNum = Math.max(0, Number(String(qtdRecebida).replace(",", ".")) || 0);
    const valIso = mmAaaaParaIso(validadeMmAaaa);
    const fabIso = mmAaaaParaIso(fabricacaoMmAaaa);

    if (isMedicamento && qtdNum > 0 && (!loteFabricante.trim() || !valIso)) {
      toast.error("Medicamentos com entrada inicial exigem Lote do fabricante e Validade (MM/AAAA).");
      return;
    }

    const custoEntradaNum = Number(String(valorUnitEntrada).replace(",", ".")) || 0;
    const custoFinal = custoEntradaNum > 0 ? custoEntradaNum : custoCalculado;
    const categoriaFinal = controlado ? "MEDICAMENTO CONTROLADO" : categoria;
    const prefixoCod = isMedicamento ? "MED" : "MAT";
    const codigoInternoFinal =
      codigoInterno.trim() ||
      `${prefixoCod}-${String(itensExistentes.length + 1).padStart(6, "0")}`;

    setSalvando(true);
    try {
      await onSalvar({
        item: {
          id: itemEdicao?.id,
          created_at: itemEdicao?.created_at,
          item_id: itemEdicao?.item_id,
          lote_id: itemEdicao?.lote_id,
          nome: nome.trim(),
          codigo_interno: codigoInternoFinal,
          apresentacao: apresentacao.trim(),
          categoria: categoriaFinal,
          codigo_barras: codigoBarras.trim(),
          fabricante: fabricante.trim(),
          marca: marca.trim(),
          registro_anvisa: registroAnvisa.trim(),
          status_cadastro: statusCadastro,
          dominio_estoque: dominioEstoque,
          classificacao_farmacia: classificacaoFarmacia,
          principio_ativo: principioAtivo.trim(),
          concentracao: concentracao.trim(),
          forma_farmaceutica: formaFarmaceutica,
          via_administracao: viaAdministracao,
          antimicrobiano,
          fracionavel,
          fator_conversao: Math.max(1, Number(fatorConversao) || 1),
          unidade_compra: unidadeCompra,
          unidade_dispensacao: unidadeDispensacao,
          valor_embalagem: Number(String(valorEmbalagem).replace(",", ".")) || 0,
          controla_lote: controlaLote,
          controla_validade: controlaValidade,
          controla_serie: controlaSerie,
          nota_fiscal: notaFiscal.trim(),
          fornecedor: fornecedor.trim(),
          observacoes: observacoes.trim(),
          lote: loteFabricante.trim(),
          data_fabricacao: fabIso,
          validade: valIso,
          quantidade: qtdNum,
          quantidade_reservada: itemEdicao?.quantidade_reservada ?? 0,
          estoque_minimo: Math.max(0, Number(estoqueMinimo) || 0),
          unidade: unidadeEstoque || unidadeRecebida || "Unidade",
          almoxarifado: almoxarifado || "Almoxarifado Central",
          localizacao: localizacao || "sede",
          custo_unitario: custoFinal,
          valor_total: Math.round(qtdNum * custoFinal * 100) / 100,
          lote_status: itemEdicao?.lote_status || "disponivel",
          situacao: itemEdicao?.situacao || "Regular",
          excluido_admin: false,
          controlado: controlado || categoriaFinal.toUpperCase().includes("CONTROLADO"),
        },
        registrarEntradaInicial: !itemEdicao && qtdNum > 0,
        qtdEntrada: qtdNum,
      });
      onClose();
    } finally {
      setSalvando(false);
    }
  };

  if (!open) return null;

  // ETAPA 1: Modal compacto seletor de categoria (Print 1)
  if (etapa === "categoria") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-[2px]"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        >
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#0F2747]">Novo cadastro</h2>
            <p className="mt-1 text-xs text-slate-500">
              Escolha a categoria para abrir o formulário específico com leitura inteligente (bip, GTIN, DataMatrix GS1).
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {CATEGORIAS_ESCOLHA.map((cat) => (
              <button
                key={cat.label}
                type="button"
                onClick={() => {
                  resetarComCategoria(cat);
                  setEtapa("formulario");
                  setTimeout(() => scanRef.current?.focus(), 60);
                }}
                className="flex min-h-[46px] items-center justify-center rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-center text-xs font-semibold text-[#0F2747] shadow-2xs transition hover:border-[#C8A96A] hover:bg-[#FAF3E0]/50"
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="mt-5 flex justify-end">
            <Button variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ETAPA 2: Formulário completo "Novo item" (Prints 2, 3, 4 e 5)
  const fatorNum = Math.max(1, Number(fatorConversao) || 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/65 p-3 sm:p-5 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !produtoExistente) onClose();
      }}
    >
      <div
        className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] shadow-2xl"
      >
        {/* Header fixo */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-medium text-slate-400">
              Inventário / Catálogo / {itemEdicao ? "Editar" : "Novo"}
            </p>
            <h2 className="text-xl font-bold text-[#0F2747]">
              {itemEdicao ? `Editar item · ${itemEdicao.codigo_interno || ""}` : "Novo item"}
            </h2>
            <p className="text-xs text-slate-500">
              Cadastro completo — os mesmos campos usados na conferência física.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!itemEdicao && (
              <button
                type="button"
                onClick={() => setEtapa("categoria")}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2747] hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Trocar categoria
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Corpo rolável */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Barra de Leitura Inteligente */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="mb-2 flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              <ScanLine className="h-3.5 w-3.5 text-[#0F2747]" />
              Leitura Inteligente (Opcional) — GTIN, EAN, DataMatrix GS1, Código Interno
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                processarLeitura();
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <ScanLine className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={scanRef}
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  placeholder="Escaneie ou digite o código e pressione Enter — se o item já existir, abrimos o cadastro dele"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-xs text-[#0F2747] outline-none focus:border-[#0F2747] focus:bg-white"
                />
              </div>
              <Button type="submit" variant="ghost">
                Ler
              </Button>
            </form>
          </div>

          {/* Card principal do Cadastro */}
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div>
              <h3 className="text-sm font-bold text-[#0F2747]">Cadastro do item</h3>
              <p className="text-xs text-slate-500">
                Preencha de cima para baixo: identificação, dados da categoria, unidades e rastreabilidade. O que é opcional fica recolhido.
              </p>
            </div>

            {/* 1. IDENTIFICAÇÃO DO PRODUTO */}
            <section className="space-y-3 border-t border-slate-100 pt-4">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                1. Identificação do produto
              </h4>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nome do item *">
                  <Input
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Dipirona Sódica 500mg/mL Ampola"
                  />
                </Field>
                <Field label="Categoria *">
                  <Select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                    <option value="MEDICAMENTO">Medicamento</option>
                    <option value="MEDICAMENTO CONTROLADO">Medicamento Controlado</option>
                    <option value="MATERIAL HOSPITALAR">Material Hospitalar</option>
                    <option value="DIETA">Dieta</option>
                    <option value="FRALDA">Fralda</option>
                    <option value="HIGIENE">Higiene</option>
                    <option value="EPI">EPI</option>
                    <option value="ADMINISTRATIVO">Administrativo</option>
                    <option value="OUTRO">Outro</option>
                  </Select>
                </Field>
                <Field label="Fabricante / Laboratório">
                  <Input
                    value={fabricante}
                    onChange={(e) => setFabricante(e.target.value)}
                    placeholder="Ex: Medley, Eurofarma, Cremer..."
                  />
                </Field>
                <Field label="Marca">
                  <Input
                    value={marca}
                    onChange={(e) => setMarca(e.target.value)}
                    placeholder="Linha ou marca comercial"
                  />
                </Field>
                <Field label="Apresentação">
                  <Input
                    value={apresentacao}
                    onChange={(e) => setApresentacao(e.target.value)}
                    placeholder="Ex: Caixa 20 comp."
                  />
                </Field>
                <Field label="Código de barras / GTIN">
                  <Input
                    value={codigoBarras}
                    onChange={(e) => setCodigoBarras(e.target.value)}
                    onBlur={() => verificarCodigoBarrasDigitado(codigoBarras)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        verificarCodigoBarrasDigitado(codigoBarras);
                      }
                    }}
                    placeholder="Identifica o produto — nunca o lote"
                  />
                </Field>
                <Field label="Registro / Notificação Anvisa">
                  <Input
                    value={registroAnvisa}
                    onChange={(e) => setRegistroAnvisa(e.target.value)}
                    placeholder="Opcional"
                  />
                </Field>
                <Field label="Status">
                  <Select
                    value={statusCadastro}
                    onChange={(e) => setStatusCadastro(e.target.value as "ativo" | "inativo")}
                  >
                    <option value="ativo">Ativo</option>
                    <option value="inativo">Inativo</option>
                  </Select>
                </Field>
                <Field label="Domínio do estoque">
                  <Select
                    value={dominioEstoque}
                    onChange={(e) => setDominioEstoque(e.target.value as "assistencial" | "administrativo")}
                  >
                    <option value="assistencial">Assistencial (Farmácia)</option>
                    <option value="administrativo">Administrativo (Consumíveis internos)</option>
                  </Select>
                </Field>
                <Field label="Classificação — Farmácia">
                  <Input
                    value={classificacaoFarmacia}
                    onChange={(e) => setClassificacaoFarmacia(e.target.value)}
                    placeholder="Medicamento / Material hospitalar..."
                  />
                </Field>
              </div>
            </section>

            {/* 2. DADOS DO MEDICAMENTO */}
            {isMedicamento && (
              <section className="space-y-3 border-t border-slate-100 pt-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  2. Dados do medicamento
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Princípio ativo">
                    <Input
                      value={principioAtivo}
                      onChange={(e) => setPrincipioAtivo(e.target.value)}
                      placeholder="Ex: Dipirona sódica"
                    />
                  </Field>
                  <Field label="Concentração">
                    <Input
                      value={concentracao}
                      onChange={(e) => setConcentracao(e.target.value)}
                      placeholder="Ex: 500 mg/mL"
                    />
                  </Field>
                  <Field label="Forma farmacêutica">
                    <Select
                      value={formaFarmaceutica}
                      onChange={(e) => setFormaFarmaceutica(e.target.value)}
                    >
                      {FORMAS_FARMACEUTICAS.map((f) => (
                        <option key={f || "vazio"} value={f}>
                          {f || "—"}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Via de administração">
                    <Select
                      value={viaAdministracao}
                      onChange={(e) => setViaAdministracao(e.target.value)}
                    >
                      {VIAS_ADMINISTRACAO.map((v) => (
                        <option key={v || "vazio"} value={v}>
                          {v || "—"}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
              </section>
            )}

            {/* 3. CONTROLE ESPECIAL */}
            {isMedicamento && (
              <section className="space-y-3 border-t border-slate-100 pt-4">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  3. Controle especial
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-xs font-medium text-[#0F2747] hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={controlado}
                      onChange={(e) => setControlado(e.target.checked)}
                    />
                    Medicamento sujeito a controle especial (Portaria 344/98)
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-xs font-medium text-[#0F2747] hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={antimicrobiano}
                      onChange={(e) => setAntimicrobiano(e.target.checked)}
                    />
                    Antimicrobiano (RDC 471/2021)
                  </label>
                </div>
              </section>
            )}

            {/* 4. UNIDADES E CONTROLE DE ESTOQUE */}
            <section className="space-y-3 border-t border-slate-100 pt-4">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                4. Unidades e controle de estoque
              </h4>

              <div className="rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                <p className="text-xs font-semibold text-[#0F2747]">Fracionamento</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFracionavel(false);
                      setFatorConversao("1");
                    }}
                    className={`rounded-xl border p-3 text-left transition ${
                      !fracionavel
                        ? "border-[#0F2747] bg-slate-50 ring-1 ring-[#0F2747]/20"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <p className="text-xs font-bold text-[#0F2747]">Não fracionável</p>
                    <p className="text-[11px] text-slate-500">
                      É entregue/dispensado na unidade inteira.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFracionavel(true)}
                    className={`rounded-xl border p-3 text-left transition ${
                      fracionavel
                        ? "border-[#0F2747] bg-slate-50 ring-1 ring-[#0F2747]/20"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <p className="text-xs font-bold text-[#0F2747]">Fracionável</p>
                    <p className="text-[11px] text-slate-500">
                      Pode ser convertido/dispensado em unidades menores.
                    </p>
                  </button>
                </div>
                {fracionavel && (
                  <div className="max-w-xs pt-1">
                    <Field label="Quantidade por embalagem (fator de conversão)">
                      <Input
                        type="number"
                        min={1}
                        value={fatorConversao}
                        onChange={(e) => setFatorConversao(e.target.value)}
                      />
                    </Field>
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Unidade de compra">
                  <Select value={unidadeCompra} onChange={(e) => setUnidadeCompra(e.target.value)}>
                    {UNIDADES_OPCOES.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Unidade de estoque">
                  <Select
                    value={unidadeEstoque}
                    onChange={(e) => {
                      setUnidadeEstoque(e.target.value);
                      setUnidadeRecebida(e.target.value);
                    }}
                  >
                    {UNIDADES_OPCOES.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Unidade de dispensação">
                  <Select
                    value={unidadeDispensacao}
                    onChange={(e) => setUnidadeDispensacao(e.target.value)}
                  >
                    {UNIDADES_OPCOES.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                <span className="font-semibold text-[#0F2747]">Prévia da conversão:</span>{" "}
                1 {unidadeCompra} × {fatorNum} {unidadeEstoque} ={" "}
                <strong>
                  {fatorNum} {unidadeEstoque}
                </strong>{" "}
                em estoque
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Valor de referência da embalagem (R$)">
                  <Input
                    type="number"
                    step="0.01"
                    value={valorEmbalagem}
                    onChange={(e) => setValorEmbalagem(e.target.value)}
                  />
                </Field>
                <Field label="Custo unitário de estoque (R$)">
                  <Input
                    type="number"
                    step="0.01"
                    value={custoCalculado}
                    onChange={(e) => {
                      setCustoUnitario(e.target.value);
                      setValorEmbalagem("0");
                    }}
                  />
                </Field>
              </div>
            </section>

            {/* 5. RASTREABILIDADE */}
            <section className="space-y-3 border-t border-slate-100 pt-4">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                5. Rastreabilidade
              </h4>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-medium text-[#0F2747]">
                  <input
                    type="checkbox"
                    checked={controlaLote}
                    onChange={(e) => setControlaLote(e.target.checked)}
                  />
                  Controla lote
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-medium text-[#0F2747]">
                  <input
                    type="checkbox"
                    checked={controlaValidade}
                    onChange={(e) => setControlaValidade(e.target.checked)}
                  />
                  Controla validade
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-medium text-[#0F2747]">
                  <input
                    type="checkbox"
                    checked={controlaSerie}
                    onChange={(e) => setControlaSerie(e.target.checked)}
                  />
                  Controla nº de série
                </label>
              </div>
              {isMedicamento && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                  Medicamentos exigem Lote do Fabricante e Validade para garantir a rastreabilidade.
                </div>
              )}
            </section>
          </div>

          {/* Informações complementares (recolhível) */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <button
              type="button"
              onClick={() => setComplAberto((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-bold text-[#0F2747]"
            >
              <span>Informações complementares</span>
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${complAberto ? "rotate-180" : ""}`}
              />
            </button>
            {complAberto && (
              <div className="grid gap-3 border-t border-slate-100 p-5 sm:grid-cols-3">
                <Field label="Código Interno (automático se vazio)">
                  <Input
                    value={codigoInterno}
                    onChange={(e) => setCodigoInterno(e.target.value)}
                    placeholder="Ex: MED-000815"
                  />
                </Field>
                <Field label="Estoque mínimo">
                  <Input
                    type="number"
                    min={0}
                    value={estoqueMinimo}
                    onChange={(e) => setEstoqueMinimo(e.target.value)}
                  />
                </Field>
                <Field label="Observações">
                  <Input
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    placeholder="Observações internas"
                  />
                </Field>
              </div>
            )}
          </div>

          {/* Entrada inicial de estoque (opcional) */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div>
              <h3 className="text-sm font-bold text-[#0F2747]">
                {itemEdicao ? "Dados do lote e saldo atual" : "Entrada inicial de estoque (opcional)"}
              </h3>
              <p className="text-xs text-slate-500">
                Se o item já chegou fisicamente, informe a quantidade recebida. Quantidade vazia ou 0 cadastra somente o produto.
              </p>
            </div>

            {isMedicamento && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                Medicamentos exigem Lote do fabricante e Validade para garantir a rastreabilidade.
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Unidade recebida *">
                <Select
                  value={unidadeRecebida}
                  onChange={(e) => setUnidadeRecebida(e.target.value)}
                >
                  {UNIDADES_OPCOES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={`Quantidade recebida (${unidadeRecebida}) *`}>
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  value={qtdRecebida}
                  onChange={(e) => setQtdRecebida(e.target.value)}
                />
              </Field>
              <Field label="Valor por Unidade nesta entrada (R$)">
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  value={valorUnitEntrada}
                  onChange={(e) => setValorUnitEntrada(e.target.value)}
                />
              </Field>
              <Field label="Nota fiscal">
                <Input
                  value={notaFiscal}
                  onChange={(e) => setNotaFiscal(e.target.value)}
                  placeholder="Nº da NF (opcional)"
                />
              </Field>
              <Field label="Lote do fabricante">
                <Input
                  value={loteFabricante}
                  onChange={(e) => setLoteFabricante(e.target.value)}
                  placeholder="Ex: LT2026A"
                />
              </Field>
              <Field label="Validade (MM/AAAA)">
                <Input
                  value={validadeMmAaaa}
                  onChange={(e) => setValidadeMmAaaa(e.target.value)}
                  placeholder="MM/AAAA"
                />
              </Field>
              <Field label="Fabricação (MM/AAAA)">
                <Input
                  value={fabricacaoMmAaaa}
                  onChange={(e) => setFabricacaoMmAaaa(e.target.value)}
                  placeholder="MM/AAAA"
                />
              </Field>
              <Field label="Almoxarifado">
                <Select value={almoxarifado} onChange={(e) => setAlmoxarifado(e.target.value)}>
                  {almoxarifados.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Localização">
                <Select value={localizacao} onChange={(e) => setLocalizacao(e.target.value)}>
                  {LOCALIZACOES_OPCOES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="sm:col-span-3">
                <Field label="Fornecedor">
                  <Input
                    value={fornecedor}
                    onChange={(e) => setFornecedor(e.target.value)}
                    placeholder="Nome do fornecedor / distribuidora (opcional)"
                  />
                </Field>
              </div>
            </div>
          </div>
        </div>

        {/* Rodapé fixo */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-white px-6 py-3.5">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={salvando}>
            {salvando ? "Salvando..." : itemEdicao ? "Salvar alterações" : "Cadastrar produto"}
          </Button>
        </div>
      </div>

      {/* Modal "Produto já cadastrado" (Print 1) */}
      {produtoExistente && !drawerNovoLoteAberto && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setProdutoExistente(null);
          }}
        >
          <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 pt-5 pb-4">
              <div>
                <h3 className="text-base font-bold text-[#0F2747]">Produto já cadastrado</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Identificado pelo GTIN no Catálogo Oficial. Todos os dados conhecidos deste produto já foram carregados no formulário — o cadastro permanece o mesmo; informe apenas os dados deste lote/entrada.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProdutoExistente(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              <div className="grid grid-cols-2 gap-x-5 gap-y-3 text-xs">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Produto</p>
                  <p className="mt-0.5 font-bold text-[#0F2747]">{produtoExistente.nome || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">GTIN</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-800">{produtoExistente.codigo_barras || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Fabricante</p>
                  <p className="mt-0.5 font-medium text-slate-700">{produtoExistente.fabricante || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Apresentação</p>
                  <p className="mt-0.5 font-medium text-slate-700">{produtoExistente.apresentacao || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Registro Anvisa</p>
                  <p className="mt-0.5 font-mono font-medium text-slate-700">{produtoExistente.registro_anvisa || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Categoria</p>
                  <p className="mt-0.5 font-medium text-slate-700">{produtoExistente.classificacao_farmacia || produtoExistente.categoria || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Unidade</p>
                  <p className="mt-0.5 font-medium text-slate-700">{produtoExistente.unidade || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Princípio Ativo</p>
                  <p className="mt-0.5 font-medium text-slate-700">{produtoExistente.principio_ativo || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Concentração</p>
                  <p className="mt-0.5 font-medium text-slate-700">{produtoExistente.concentracao || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Forma Farmacêutica</p>
                  <p className="mt-0.5 font-medium text-slate-700">{produtoExistente.forma_farmaceutica || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Unidade de Compra</p>
                  <p className="mt-0.5 font-medium text-slate-700">{produtoExistente.unidade_compra || produtoExistente.unidade || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Unidade de Estoque</p>
                  <p className="mt-0.5 font-medium text-slate-700">{produtoExistente.unidade || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Unidade de Dispensação</p>
                  <p className="mt-0.5 font-medium text-slate-700">{produtoExistente.unidade_dispensacao || produtoExistente.unidade || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Fator de Conversão</p>
                  <p className="mt-0.5 font-medium text-slate-700">{produtoExistente.fator_conversao ?? 1}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Valor de Referência</p>
                  <p className="mt-0.5 font-medium text-slate-700">
                    {Number(produtoExistente.custo_unitario || 0).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Código Interno</p>
                  <p className="mt-0.5 font-mono font-medium text-slate-700">{produtoExistente.codigo_interno || "—"}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              <Button variant="ghost" onClick={() => setProdutoExistente(null)}>
                Cancelar
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    const alvo = produtoExistente;
                    setProdutoExistente(null);
                    setDrawerNovoLoteAberto(false);
                    onAbrirExistente(alvo);
                  }}
                >
                  Abrir cadastro
                </Button>
                <Button onClick={() => setDrawerNovoLoteAberto(true)}>
                  Registrar novo lote
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Painel lateral "Nova entrada de estoque" (Print 2) */}
      {produtoExistente && drawerNovoLoteAberto && (
        <div
          className="fixed inset-0 z-[65] flex justify-end bg-[#081529]/55 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrawerNovoLoteAberto(false);
          }}
        >
          <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-[#0F2747]">Nova entrada de estoque</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Novo lote para o cadastro existente — o produto e o GTIN permanecem os mesmos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerNovoLoteAberto(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {/* Resumo do produto identificado */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-sm font-bold text-[#0F2747]">{produtoExistente.nome}</p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  {[
                    produtoExistente.codigo_interno,
                    produtoExistente.classificacao_farmacia || produtoExistente.categoria,
                    produtoExistente.codigo_barras,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-[#0F2747]">Entrada de estoque (novo lote)</h4>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Informe a quantidade recebida, o lote do fabricante e a validade. Os lotes anteriores deste produto não serão alterados.
                  </p>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
                  Informe Lote do fabricante e Validade (MM/AAAA) para garantir a rastreabilidade e a ordem FEFO.
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Unidade recebida *">
                    <Select value={nlUnidade} onChange={(e) => setNlUnidade(e.target.value)}>
                      {UNIDADES_OPCOES.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={`Quantidade recebida (${nlUnidade}) *`}>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      value={nlQtd}
                      onChange={(e) => setNlQtd(e.target.value)}
                      placeholder="0"
                      autoFocus
                    />
                  </Field>
                  <Field label="Valor por Unidade nesta entrada (R$)">
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      value={nlValorUnit}
                      onChange={(e) => setNlValorUnit(e.target.value)}
                    />
                    <p className="mt-1 text-[10px] text-slate-400">
                      Referência:{" "}
                      {Number(produtoExistente.custo_unitario || 0).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}{" "}
                      · não afeta outros lotes.
                    </p>
                  </Field>

                  <Field label="Nota fiscal">
                    <Input
                      value={nlNotaFiscal}
                      onChange={(e) => setNlNotaFiscal(e.target.value)}
                      placeholder="Nº da NF (opcional)"
                    />
                  </Field>
                  <Field label="Lote do fabricante *">
                    <Input
                      value={nlLote}
                      onChange={(e) => setNlLote(e.target.value)}
                      placeholder="Ex: LT2026B"
                    />
                  </Field>
                  <Field label="Validade (MM/AAAA) *">
                    <Input
                      value={nlValidade}
                      onChange={(e) => setNlValidade(e.target.value)}
                      placeholder="MM/AAAA"
                    />
                  </Field>

                  <Field label="Fabricação (MM/AAAA)">
                    <Input
                      value={nlFabricacao}
                      onChange={(e) => setNlFabricacao(e.target.value)}
                      placeholder="MM/AAAA"
                    />
                  </Field>
                  <Field label="Almoxarifado">
                    <Select value={nlAlmoxarifado} onChange={(e) => setNlAlmoxarifado(e.target.value)}>
                      {almoxarifados.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Localização">
                    <Select value={nlLocalizacao} onChange={(e) => setNlLocalizacao(e.target.value)}>
                      {LOCALIZACOES_OPCOES.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <div className="sm:col-span-3">
                    <Field label="Fornecedor">
                      <Input
                        value={nlFornecedor}
                        onChange={(e) => setNlFornecedor(e.target.value)}
                        placeholder="Nome do fornecedor / distribuidora (opcional)"
                      />
                    </Field>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/70 px-6 py-4">
              <Button variant="ghost" onClick={() => setDrawerNovoLoteAberto(false)}>
                Cancelar
              </Button>
              <Button onClick={() => void handleRegistrarNovoLote()} disabled={salvando}>
                {salvando ? "Registrando..." : "Registrar entrada"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
