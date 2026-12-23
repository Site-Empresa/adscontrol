import { createFileRoute } from "@tanstack/react-router";
import { CampoBuscaSelect } from "@/components/ui/campo-busca-select";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  FileCheck2,
  FileText,
  Minus,
  Package,
  Paperclip,
  Pill,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { firebaseStorage } from "@/integrations/firebase/client";
import { hoje } from "@/components/financeiro/fin-shared-utils";
import { gerarPdfRd } from "@/lib/hc-rd-pdf";
import {
  CATEGORIA_RD_LABEL,
  PROXIMA_ETAPA_RD,
  STATUS_REPOSICAO_LABEL,
  exigePrescricaoItem,
  normalizarStatusRd,
  registrarAuditoria,
  useHcCollection,
  type CategoriaRd,
  type HcEstoqueItem,
  type HcMovEstoque,
  type HcPaciente,
  type HcRd,
  type HcRdItem,
  type StatusReposicao,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/rd")({
  component: RdAdministrativoPage,
});

const UNIDADES = ["un", "cx", "fr", "amp", "pct", "kit", "ml", "g", "Frasco", "Comprimido", "Caixa", "Pacote", "Unidade"];

function corBordaLateral(s: StatusReposicao): string {
  if (s === "aguardando_saida" || s === "em_rota") return "border-l-[#C8A96A]";
  if (s === "entregue" || s === "finalizada") return "border-l-emerald-500";
  if (s === "devolvida_administrativo") return "border-l-rose-500";
  if (s === "cancelada") return "border-l-slate-300";
  return "border-l-blue-600";
}

function estiloPillStatus(s: StatusReposicao): { bg: string; dot: string; texto: string } {
  if (s === "aguardando_saida" || s === "em_rota") {
    return { bg: "bg-[#FAF3E0] text-[#7A5E24]", dot: "bg-[#C8A96A]", texto: "PRONTO PARA ENTREGA" };
  }
  if (s === "entregue" || s === "finalizada") {
    return { bg: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500", texto: "ENTREGUE" };
  }
  if (s === "em_separacao" || s === "separada" || s === "conferida" || s === "devolvida_farmacia") {
    return { bg: "bg-blue-50 text-blue-700", dot: "bg-blue-600", texto: "Em separação" };
  }
  if (s === "aprovada" || s === "solicitada") {
    return { bg: "bg-sky-50 text-sky-700", dot: "bg-sky-600", texto: "Aguardando Farmácia" };
  }
  if (s === "devolvida_administrativo") {
    return { bg: "bg-rose-50 text-rose-700", dot: "bg-rose-500", texto: "Correção administrativa" };
  }
  if (s === "cancelada") {
    return { bg: "bg-slate-100 text-slate-500", dot: "bg-slate-400", texto: "Cancelada" };
  }
  return { bg: "bg-slate-100 text-slate-700", dot: "bg-slate-500", texto: "Rascunho" };
}

function etapaIdx(status: StatusReposicao): number {
  const s = normalizarStatusRd(status);
  if (s === "rascunho" || s === "devolvida_administrativo") return 0;
  if (["aprovada", "em_separacao", "separada", "conferida", "devolvida_farmacia"].includes(s)) return 1;
  if (s === "aguardando_saida" || s === "em_rota") return 2;
  if (s === "entregue" || s === "finalizada") return 3;
  return -1;
}

function TrilhaQuatroPassos({ status }: { status: StatusReposicao }) {
  const idx = etapaIdx(status);
  if (idx < 0) return null;
  const passos = ["ADMINISTRATIVO", "FARMÁCIA", "PRONTO P/ ENTREGA", "ENTREGUE"];
  return (
    <div className="hidden items-center gap-1 xl:flex">
      {passos.map((label, i) => {
        const done = i < idx || idx === 3;
        const current = i === idx && idx < 3;
        return (
          <div key={label} className="flex items-center">
            <div className="flex flex-col items-center">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  done
                    ? "bg-emerald-500"
                    : current
                      ? i === 2
                        ? "bg-[#C8A96A] ring-4 ring-[#FAF3E0]"
                        : "bg-blue-600 ring-4 ring-blue-100"
                      : "bg-slate-200"
                }`}
              />
              <span
                className={`mt-1 max-w-[74px] truncate text-[9px] font-bold tracking-tight ${
                  current ? "text-[#0F2747]" : done ? "text-slate-600" : "text-slate-400"
                }`}
              >
                {label}
              </span>
            </div>
            {i < passos.length - 1 && (
              <div className={`mx-1 mb-3.5 h-[2px] w-7 ${done ? "bg-emerald-400" : "bg-slate-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function RdAdministrativoPage() {
  const rds = useHcCollection<HcRd>("rds");
  const pacientes = useHcCollection<HcPaciente>("pacientes");
  const estoque = useHcCollection<HcEstoqueItem>("estoque");
  const movs = useHcCollection<HcMovEstoque>("mov_estoque");

  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<
    "todas" | "aguardando" | "separacao" | "prontas" | "entregues" | "correcao" | "canceladas"
  >("todas");

  // Modal Detalhe da RD ("Abrir RD →")
  const [rdDetalhe, setRdDetalhe] = useState<HcRd | null>(null);

  // Modal Nova / Editar RD (Administrativo)
  const [modalNova, setModalNova] = useState(false);
  const [editandoRd, setEditandoRd] = useState<HcRd | null>(null);
  const [pacienteId, setPacienteId] = useState("");
  const [categoria, setCategoria] = useState<CategoriaRd>("medicamentos");
  const [dataPrevista, setDataPrevista] = useState(hoje());
  const [prescricaoRef, setPrescricaoRef] = useState("");
  const [arquivoPrescricao, setArquivoPrescricao] = useState<File | null>(null);
  const [observacoes, setObservacoes] = useState("");
  const [origemReuso, setOrigemReuso] = useState("");
  const [itensNova, setItensNova] = useState<HcRdItem[]>([]);

  // Campos para incluir novo item na lista
  const [catalogoSel, setCatalogoSel] = useState("");
  const [itemNome, setItemNome] = useState("");
  const [itemUnidade, setItemUnidade] = useState("un");
  const [itemQtd, setItemQtd] = useState("1");
  const [itemLote, setItemLote] = useState("");
  const [itemValidade, setItemValidade] = useState("");

  // Modal Comprovante Assinado & Confirmação de Entrega
  const [rdEntrega, setRdEntrega] = useState<HcRd | null>(null);
  const [recebedorNome, setRecebedorNome] = useState("");
  const [recebedorDoc, setRecebedorDoc] = useState("");
  const [respEntrega, setRespEntrega] = useState("");
  const [arquivoComprovante, setArquivoComprovante] = useState<File | null>(null);
  const [enviandoEntrega, setEnviandoEntrega] = useState(false);

  // Modal Devolver à Farmácia
  const [rdDevolver, setRdDevolver] = useState<HcRd | null>(null);
  const [motivoDevolucao, setMotivoDevolucao] = useState("");

  const [salvando, setSalvando] = useState(false);

  // Catálogo único por nome (somente nomenclatura + flag controlado; sem saldo)
  const catalogoNomes = useMemo(() => {
    const mapa = new Map<string, { nome: string; unidade: string; controlado: boolean }>();
    for (const e of estoque.items) {
      const chave = e.nome.trim().toLowerCase();
      const prev = mapa.get(chave);
      if (!prev) {
        mapa.set(chave, { nome: e.nome, unidade: e.unidade || "un", controlado: !!e.controlado });
      } else if (e.controlado && !prev.controlado) {
        mapa.set(chave, { ...prev, controlado: true });
      }
    }
    return Array.from(mapa.values()).sort((a, b) =>
      a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }),
    );
  }, [estoque.items]);

  // Itens da RD atual que exigem prescrição médica anexada (Antibióticos / Psicotrópicos / Controlados)
  const itensExigemPrescricao = useMemo(() => {
    const lista: Array<{ nome: string; motivo: string }> = [];
    for (const it of itensNova) {
      const cat = catalogoNomes.find((c) => c.nome.toLowerCase() === it.nome.trim().toLowerCase());
      const check = exigePrescricaoItem(it.nome, cat?.controlado);
      if (check.exige) {
        lista.push({ nome: it.nome, motivo: check.motivo || "Controlado" });
      }
    }
    return lista;
  }, [itensNova, catalogoNomes]);

  const precisaPrescricaoObrigatoria = categoria === "controlados" || itensExigemPrescricao.length > 0;
  const temPrescricaoAnexada = Boolean(arquivoPrescricao || editandoRd?.prescricao_arquivo_url);
  const bloqueadoSemPrescricao = precisaPrescricaoObrigatoria && !temPrescricaoAnexada;

  // Contadores dos 4 cards KPI
  const contadores = useMemo(() => {
    let aguardando = 0;
    let separacao = 0;
    let prontas = 0;
    let entregues = 0;
    let correcao = 0;
    let canceladas = 0;
    for (const r of rds.items) {
      const s = normalizarStatusRd(r.status);
      if (s === "aprovada") aguardando++;
      else if (["em_separacao", "separada", "conferida", "devolvida_farmacia"].includes(s)) separacao++;
      else if (s === "aguardando_saida" || s === "em_rota") prontas++;
      else if (s === "entregue" || s === "finalizada") entregues++;
      else if (s === "rascunho" || s === "devolvida_administrativo") correcao++;
      else if (s === "cancelada") canceladas++;
    }
    return { aguardando, separacao, prontas, entregues, correcao, canceladas };
  }, [rds.items]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return rds.items.filter((r) => {
      const s = normalizarStatusRd(r.status);
      if (filtro === "todas" && s === "cancelada") return false;
      if (filtro === "aguardando" && s !== "aprovada") return false;
      if (filtro === "separacao" && !["em_separacao", "separada", "conferida", "devolvida_farmacia"].includes(s)) {
        return false;
      }
      if (filtro === "prontas" && s !== "aguardando_saida" && s !== "em_rota") return false;
      if (filtro === "entregues" && s !== "entregue" && s !== "finalizada") return false;
      if (filtro === "correcao" && s !== "rascunho" && s !== "devolvida_administrativo") return false;
      if (filtro === "canceladas" && s !== "cancelada") return false;
      if (!q) return true;
      return (
        r.protocolo.toLowerCase().includes(q) ||
        r.paciente_nome.toLowerCase().includes(q) ||
        (r.itens || []).some((i) => i.nome.toLowerCase().includes(q))
      );
    });
  }, [rds.items, busca, filtro]);

  const abrirNova = () => {
    setEditandoRd(null);
    setPacienteId("");
    setCategoria("medicamentos");
    setDataPrevista(hoje());
    setPrescricaoRef("");
    setArquivoPrescricao(null);
    setObservacoes("");
    setOrigemReuso("");
    setItensNova([]);
    setCatalogoSel("");
    setItemNome("");
    setItemUnidade("un");
    setItemQtd("1");
    setModalNova(true);
  };

  const abrirEditar = (rd: HcRd) => {
    setRdDetalhe(null);
    setEditandoRd(rd);
    setPacienteId(rd.paciente_id);
    setCategoria(rd.categoria);
    setDataPrevista(rd.data_prevista || hoje());
    setPrescricaoRef(rd.prescricao_ref || "");
    setArquivoPrescricao(null);
    setObservacoes(rd.observacoes || "");
    setOrigemReuso(rd.origem_reuso_protocolo || "");
    setItensNova(rd.itens || []);
    setModalNova(true);
  };

  // Reaproveitar uma RD específica (ou a última RD do paciente) com quantidades editáveis antes do envio
  const iniciarReusoDeRd = (anterior: HcRd) => {
    setRdDetalhe(null);
    setEditandoRd(null);
    setPacienteId(anterior.paciente_id);
    setCategoria(anterior.categoria);
    setDataPrevista(hoje());
    setPrescricaoRef("");
    setArquivoPrescricao(null);
    setObservacoes("");
    setOrigemReuso(anterior.protocolo);
    setItensNova(
      (anterior.itens || []).map((i) => ({
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        nome: i.nome,
        unidade: i.unidade || "un",
        qtd_solicitada: i.qtd_solicitada,
        qtd_separada: 0,
      })),
    );
    setModalNova(true);
  };

  const reaproveitarUltimaRd = () => {
    if (!pacienteId) return;
    const anterior = rds.items.find((r) => r.paciente_id === pacienteId && r.status !== "cancelada");
    if (!anterior) {
      window.alert("Este paciente ainda não possui RD anterior registrada.");
      return;
    }
    setCategoria(anterior.categoria);
    setOrigemReuso(anterior.protocolo);
    setItensNova(
      (anterior.itens || []).map((i) => ({
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        nome: i.nome,
        unidade: i.unidade || "un",
        qtd_solicitada: i.qtd_solicitada,
        qtd_separada: 0,
      })),
    );
  };

  const atualizarQtdItemNova = (itemId: string, novaQtd: number) => {
    const q = Math.max(1, Number.isFinite(novaQtd) ? novaQtd : 1);
    setItensNova((prev) => prev.map((it) => (it.id === itemId ? { ...it, qtd_solicitada: q } : it)));
  };

  const atualizarCampoItemNova = (itemId: string, patch: Partial<HcRdItem>) => {
    setItensNova((prev) => prev.map((it) => (it.id === itemId ? { ...it, ...patch } : it)));
  };

  const adicionarItemLista = () => {
    const nome = itemNome.trim();
    const qtd = Math.max(1, Number(itemQtd) || 1);
    if (!nome) return;
    setItensNova((prev) =>
      [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
          nome,
          unidade: itemUnidade || "un",
          qtd_solicitada: qtd,
          qtd_separada: 0,
          lote: itemLote.trim(),
          validade: itemValidade,
        },
      ].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" })),
    );
    setCatalogoSel("");
    setItemNome("");
    setItemQtd("1");
    setItemLote("");
    setItemValidade("");
  };

  const salvarRd = async (enviarParaFarmacia: boolean) => {
    const pac = pacientes.items.find((p) => p.id === pacienteId);
    if (!pac || itensNova.length === 0) return;
    if (enviarParaFarmacia && bloqueadoSemPrescricao) {
      window.alert(
        "Antibióticos e Psicotrópicos/Controlados só podem ser enviados para a Farmácia com a Prescrição Médica anexada.",
      );
      return;
    }
    setSalvando(true);
    try {
      const protocolo =
        editandoRd?.protocolo ||
        `RD-${new Date().getFullYear()}-${String(rds.items.length + 1).padStart(6, "0")}`;

      let prescNome = editandoRd?.prescricao_arquivo_nome || "";
      let prescUrl = editandoRd?.prescricao_arquivo_url || "";
      let prescPath = editandoRd?.prescricao_arquivo_path || "";

      if (arquivoPrescricao) {
        const path = `adscontrol/rd-prescricoes/${protocolo}-${Date.now()}-${arquivoPrescricao.name}`;
        const r = storageRef(firebaseStorage, path);
        await uploadBytes(r, arquivoPrescricao);
        prescUrl = await getDownloadURL(r);
        prescNome = arquivoPrescricao.name;
        prescPath = path;
      }

      const novoStatus: StatusReposicao = enviarParaFarmacia ? "aprovada" : "rascunho";
      await rds.salvar({
        ...(editandoRd ? { id: editandoRd.id, created_at: editandoRd.created_at } : {}),
        protocolo,
        paciente_id: pac.id,
        paciente_nome: pac.nome,
        categoria,
        status: novoStatus,
        data_prevista: dataPrevista,
        prescricao_ref: prescricaoRef.trim(),
        prescricao_arquivo_nome: prescNome,
        prescricao_arquivo_url: prescUrl,
        prescricao_arquivo_path: prescPath,
        itens: itensNova,
        volumes: editandoRd?.volumes || 1,
        lacre: editandoRd?.lacre || "",
        responsavel_separacao: editandoRd?.responsavel_separacao || "",
        responsavel_conferencia: editandoRd?.responsavel_conferencia || "",
        responsavel_entrega: editandoRd?.responsavel_entrega || "",
        recebedor_nome: editandoRd?.recebedor_nome || "",
        recebedor_documento: editandoRd?.recebedor_documento || "",
        entregue_em: editandoRd?.entregue_em || "",
        reserva_ativa: editandoRd?.reserva_ativa || false,
        baixa_estoque_feita: editandoRd?.baixa_estoque_feita || false,
        motivo_devolucao: "",
        origem_reuso_protocolo: origemReuso,
        observacoes: observacoes.trim(),
      });
      await registrarAuditoria({
        setor: "Administrativo",
        modulo: "Reposição Domiciliar (RD)",
        acao: enviarParaFarmacia ? "RD enviada à Farmácia" : "Rascunho de RD salvo",
        protocolo,
        detalhe: `Paciente: ${pac.nome} · ${itensNova.length} item(ns)${origemReuso ? ` · Reaproveitada de ${origemReuso}` : ""}`,
      });
      setModalNova(false);
    } finally {
      setSalvando(false);
    }
  };

  const liberarReservasRd = async (rd: HcRd) => {
    if (!rd.reserva_ativa || rd.baixa_estoque_feita) return;
    for (const item of rd.itens || []) {
      const qtdRes = Number(item.qtd_reservada || 0);
      if (item.estoque_id && qtdRes > 0) {
        const est = estoque.items.find((e) => e.id === item.estoque_id);
        if (est) {
          await estoque.salvar({
            ...est,
            quantidade_reservada: Math.max(0, Number(est.quantidade_reservada || 0) - qtdRes),
          });
        }
      }
    }
  };

  const abrirEntrega = (rd: HcRd) => {
    setRdDetalhe(null);
    setRdEntrega(rd);
    setRecebedorNome(rd.recebedor_nome || "");
    setRecebedorDoc(rd.recebedor_documento || "");
    setRespEntrega(rd.responsavel_entrega || "");
    setArquivoComprovante(null);
  };

  const confirmarEntregaFinal = async () => {
    if (!rdEntrega) return;
    setEnviandoEntrega(true);
    try {
      let compNome = rdEntrega.comprovante_nome || "";
      let compUrl = rdEntrega.comprovante_url || "";
      let compPath = rdEntrega.comprovante_path || "";

      if (arquivoComprovante) {
        const path = `adscontrol/rd-comprovantes/${rdEntrega.protocolo}-${Date.now()}-${arquivoComprovante.name}`;
        const r = storageRef(firebaseStorage, path);
        await uploadBytes(r, arquivoComprovante);
        compUrl = await getDownloadURL(r);
        compNome = arquivoComprovante.name;
        compPath = path;
      }

      if (!rdEntrega.baixa_estoque_feita) {
        for (const item of rdEntrega.itens || []) {
          const qtd = Number(item.qtd_separada || item.qtd_reservada || 0);
          if (item.estoque_id && qtd > 0) {
            const est = estoque.items.find((e) => e.id === item.estoque_id);
            if (est) {
              const novaQtd = Math.max(0, Number(est.quantidade || 0) - qtd);
              const novaRes = Math.max(
                0,
                Number(est.quantidade_reservada || 0) - Number(item.qtd_reservada || qtd),
              );
              await estoque.salvar({ ...est, quantidade: novaQtd, quantidade_reservada: novaRes });
              await movs.salvar({
                estoque_id: est.id,
                item_nome: est.nome,
                lote: est.lote,
                tipo: "saida",
                quantidade: qtd,
                motivo: `Entrega confirmada ${rdEntrega.protocolo} (${CATEGORIA_RD_LABEL[rdEntrega.categoria]})`,
                paciente_nome: rdEntrega.paciente_nome,
                responsavel: respEntrega.trim() || "Administrativo",
              });
            }
          }
        }
      }

      await rds.salvar({
        ...rdEntrega,
        status: "entregue",
        recebedor_nome: recebedorNome.trim(),
        recebedor_documento: recebedorDoc.trim(),
        responsavel_entrega: respEntrega.trim(),
        entregue_em: new Date().toISOString(),
        comprovante_nome: compNome,
        comprovante_url: compUrl,
        comprovante_path: compPath,
        reserva_ativa: false,
        baixa_estoque_feita: true,
      });

      await registrarAuditoria({
        setor: "Administrativo",
        modulo: "Reposição Domiciliar (RD)",
        acao: "Entrega confirmada + baixa definitiva de estoque",
        protocolo: rdEntrega.protocolo,
        detalhe: `Recebedor: ${recebedorNome.trim() || "—"} · Comprovante: ${compNome || "Sem anexo"}`,
      });

      setRdEntrega(null);
    } finally {
      setEnviandoEntrega(false);
    }
  };

  const devolverParaFarmacia = async () => {
    if (!rdDevolver || !motivoDevolucao.trim()) return;
    setSalvando(true);
    try {
      await rds.salvar({
        ...rdDevolver,
        status: "devolvida_farmacia",
        motivo_devolucao: motivoDevolucao.trim(),
      });
      await registrarAuditoria({
        setor: "Administrativo",
        modulo: "Reposição Domiciliar (RD)",
        acao: "RD devolvida à Farmácia",
        protocolo: rdDevolver.protocolo,
        detalhe: motivoDevolucao.trim(),
      });
      setRdDevolver(null);
      setMotivoDevolucao("");
    } finally {
      setSalvando(false);
    }
  };

  const cancelarRd = async (rd: HcRd) => {
    if (!window.confirm(`Cancelar a ${rd.protocolo}? Se houver lotes reservados, voltarão ao estoque disponível.`)) {
      return;
    }
    await liberarReservasRd(rd);
    await rds.salvar({ ...rd, status: "cancelada", reserva_ativa: false });
    await registrarAuditoria({
      setor: "Administrativo",
      modulo: "Reposição Domiciliar (RD)",
      acao: "RD cancelada (reservas liberadas)",
      protocolo: rd.protocolo,
      detalhe: `Paciente: ${rd.paciente_nome}`,
    });
    setRdDetalhe(null);
  };

  const excluirRd = async (rd: HcRd) => {
    if (
      !window.confirm(
        `Excluir definitivamente a ${rd.protocolo} de ${rd.paciente_nome}?\nSe houver lotes reservados, eles serão liberados no estoque. Esta ação não pode ser desfeita.`,
      )
    ) {
      return;
    }
    await liberarReservasRd(rd);
    await rds.remover(rd.id);
    await registrarAuditoria({
      setor: "Administrativo",
      modulo: "Reposição Domiciliar (RD)",
      acao: "RD excluída definitivamente",
      protocolo: rd.protocolo,
      detalhe: `Paciente: ${rd.paciente_nome} · Status anterior: ${rd.status}`,
    });
    if (rdDetalhe?.id === rd.id) setRdDetalhe(null);
  };

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Home Care / Ordem de Reposição Domiciliar
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
            Ordem de Reposição Domiciliar
          </h1>
        </div>

        <button
          type="button"
          onClick={abrirNova}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#0A182D] shadow-sm transition hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Nova Ordem de Reposição
        </button>
      </header>

      {/* 4 Cards KPI clicáveis (idênticos ao modelo) */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setFiltro(filtro === "aguardando" ? "todas" : "aguardando")}
          className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
            filtro === "aguardando"
              ? "border-blue-400 bg-blue-50/90 ring-2 ring-blue-200"
              : "border-blue-100 bg-blue-50/50 hover:border-blue-300"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/80 text-blue-700 shadow-2xs">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xl font-bold tabular-nums text-[#0F2747]">{contadores.aguardando}</div>
              <div className="text-[11px] font-medium text-slate-600">Aguardando Farmácia</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-blue-400" />
        </button>

        <button
          type="button"
          onClick={() => setFiltro(filtro === "separacao" ? "todas" : "separacao")}
          className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
            filtro === "separacao"
              ? "border-sky-400 bg-sky-50/90 ring-2 ring-sky-200"
              : "border-sky-100 bg-sky-50/50 hover:border-sky-300"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/80 text-sky-700 shadow-2xs">
              <Pill className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xl font-bold tabular-nums text-[#0F2747]">{contadores.separacao}</div>
              <div className="text-[11px] font-medium text-slate-600">Em separação</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-sky-400" />
        </button>

        <button
          type="button"
          onClick={() => setFiltro(filtro === "prontas" ? "todas" : "prontas")}
          className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
            filtro === "prontas"
              ? "border-[#C8A96A] bg-[#FAF3E0] ring-2 ring-[#C8A96A]/30"
              : "border-[#E8DEC5] bg-[#FAF3E0]/55 hover:border-[#C8A96A]"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/85 text-[#8C6D2E] shadow-2xs">
              <Package className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xl font-bold tabular-nums text-[#0F2747]">{contadores.prontas}</div>
              <div className="text-[11px] font-medium text-slate-600">Prontas para entrega</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#B8924A]" />
        </button>

        <button
          type="button"
          onClick={() => setFiltro(filtro === "entregues" ? "todas" : "entregues")}
          className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
            filtro === "entregues"
              ? "border-emerald-400 bg-emerald-50 ring-2 ring-emerald-200"
              : "border-emerald-100 bg-emerald-50/55 hover:border-emerald-300"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/85 text-emerald-700 shadow-2xs">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xl font-bold tabular-nums text-[#0F2747]">{contadores.entregues}</div>
              <div className="text-[11px] font-medium text-slate-600">Entregues</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-emerald-400" />
        </button>
      </section>

      {/* Busca + Abas horizontais */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs">
        <div className="relative min-w-[220px] flex-1 max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por RD ou paciente..."
            className="w-full rounded-xl border border-slate-200 py-1.5 pr-3 pl-9 text-xs outline-none focus:border-[#C8A96A]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1 text-xs">
          {[
            { k: "todas", l: "Todas" },
            { k: "aguardando", l: "Aguardando Farmácia" },
            { k: "separacao", l: "Em separação" },
            { k: "prontas", l: "Prontas para entrega" },
            { k: "entregues", l: "Entregues" },
            { k: "correcao", l: `Correção adm${contadores.correcao ? ` (${contadores.correcao})` : ""}` },
            { k: "canceladas", l: `Canceladas (${contadores.canceladas})` },
          ].map((f) => (
            <button
              key={f.k}
              type="button"
              onClick={() => setFiltro(f.k as typeof filtro)}
              className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
                filtro === f.k ? "bg-[#0F2747] text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {f.l}
            </button>
          ))}
        </div>
      </div>

      {/* Cabeçalho da lista */}
      <div className="flex items-center justify-between px-1">
        <h2 className="text-sm font-bold text-[#0F2747]">Ordens de reposição</h2>
        <span className="text-xs font-medium text-slate-400">{filtrados.length} RDs</span>
      </div>

      {/* Lista limpa de cards (1 linha executiva por RD) */}
      {filtrados.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
          Nenhuma Ordem de Reposição neste filtro.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtrados.map((rd) => {
            const s = normalizarStatusRd(rd.status);
            const pill = estiloPillStatus(s);
            const totalItens = (rd.itens || []).length;
            const separados = (rd.itens || []).filter((i) => Number(i.qtd_separada || 0) > 0).length;
            const pendentes = Math.max(0, totalItens - separados);
            const pronta = s === "aguardando_saida" || s === "em_rota";
            const podeEditarAdm = s === "rascunho" || s === "devolvida_administrativo";
            const podeExcluir = [
              "rascunho",
              "devolvida_administrativo",
              "cancelada",
              "em_separacao",
              "separada",
              "conferida",
              "devolvida_farmacia",
            ].includes(s);
            const dataCriacaoBr = rd.created_at
              ? rd.created_at.slice(0, 10).split("-").reverse().join("/")
              : "—";

            return (
              <div
                key={rd.id}
                className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 border-l-4 bg-white px-4 py-3.5 shadow-2xs transition hover:border-[#C8A96A]/70 ${corBordaLateral(s)}`}
              >
                {/* Esquerda: Protocolo + Status + Paciente + Resumo de itens */}
                <div className="min-w-[230px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#0F2747]">{rd.protocolo}</span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${pill.bg}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${pill.dot}`} />
                      {pill.texto}
                    </span>
                    <span className="text-[10.5px] font-medium text-slate-400">
                      Criada em {dataCriacaoBr}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-sm font-bold uppercase text-[#0F2747]">
                    {rd.paciente_nome}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    <strong className="text-slate-700">{totalItens}</strong> itens ·{" "}
                    <strong className="text-emerald-700">{separados}</strong> separados ·{" "}
                    <strong className={pendentes > 0 ? "text-amber-700" : "text-slate-500"}>{pendentes}</strong> pendentes
                  </div>
                </div>

                {/* Centro: Trilha de 4 bolinhas */}
                <TrilhaQuatroPassos status={s} />

                {/* Direita: Próxima Ação + Botões */}
                <div className="flex flex-col items-end gap-1.5">
                  <div className="text-right leading-tight">
                    <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                      Próxima ação
                    </div>
                    <div className="text-[11px] font-semibold text-slate-700">
                      {pronta
                        ? "Comprovante pendente"
                        : s === "aprovada"
                          ? "Aguardando análise da Farmácia"
                          : PROXIMA_ETAPA_RD[s]}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {pronta && (
                      <button
                        type="button"
                        onClick={() => abrirEntrega(rd)}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold text-[#0A182D] shadow-2xs transition hover:brightness-105"
                        style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
                      >
                        <Paperclip className="h-3 w-3" />
                        Anexar comprovante
                      </button>
                    )}

                    {podeEditarAdm && (
                      <button
                        type="button"
                        onClick={() => abrirEditar(rd)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                      >
                        Editar
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        gerarPdfRd(rd, "duas_vias", {
                          paciente: pacientes.items.find((p) => p.id === rd.paciente_id),
                          estoque: estoque.items,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#C8A96A]"
                    >
                      <FileText className="h-3 w-3 text-[#B8924A]" />
                      PDF
                    </button>

                    <button
                      type="button"
                      onClick={() => setRdDetalhe(rd)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-[#0F2747] hover:bg-slate-100"
                    >
                      Abrir RD →
                    </button>

                    {podeExcluir && (
                      <button
                        type="button"
                        onClick={() => void excluirRd(rd)}
                        title="Excluir RD definitivamente"
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        Excluir
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Detalhe da RD ("Abrir RD →") — somente leitura para RDs passadas + botão Reaproveitar */}
      {rdDetalhe && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-[2px]"
          onClick={() => setRdDetalhe(null)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#0F2747] px-5 py-4 text-white">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#D6B776]">{rdDetalhe.protocolo}</span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-semibold">
                    {STATUS_REPOSICAO_LABEL[normalizarStatusRd(rdDetalhe.status)]}
                  </span>
                </div>
                <div className="mt-0.5 text-sm font-bold uppercase">{rdDetalhe.paciente_nome}</div>
              </div>
              <button type="button" onClick={() => setRdDetalhe(null)} className="rounded-lg p-1 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
                <div>
                  <span className="text-[10px] font-semibold uppercase text-slate-400">Categoria</span>
                  <div className="font-semibold text-[#0F2747]">{CATEGORIA_RD_LABEL[rdDetalhe.categoria]}</div>
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase text-slate-400">Previsão</span>
                  <div className="font-semibold text-[#0F2747]">
                    {rdDetalhe.data_prevista ? rdDetalhe.data_prevista.split("-").reverse().join("/") : "—"}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase text-slate-400">Volumes / Lacre</span>
                  <div className="font-semibold text-[#0F2747]">
                    {rdDetalhe.volumes || 1} vol · {rdDetalhe.lacre || "—"}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase text-slate-400">Separação</span>
                  <div className="font-semibold text-[#0F2747]">{rdDetalhe.responsavel_separacao || "—"}</div>
                </div>
              </div>

              {rdDetalhe.motivo_devolucao && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
                  <strong>Motivo / Observação:</strong> {rdDetalhe.motivo_devolucao}
                </div>
              )}

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Produto</th>
                      <th className="px-3 py-2 text-center">Solicitado</th>
                      <th className="px-3 py-2 text-center">Separado</th>
                      <th className="px-3 py-2">Lote</th>
                      <th className="px-3 py-2">Validade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(rdDetalhe.itens || []).map((it) => (
                      <tr key={it.id}>
                        <td className="px-3 py-2 font-semibold text-[#0F2747]">{it.nome}</td>
                        <td className="px-3 py-2 text-center">
                          {it.qtd_solicitada} {it.unidade}
                        </td>
                        <td className="px-3 py-2 text-center font-semibold text-emerald-700">
                          {it.qtd_separada || 0}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px]">{it.lote || "—"}</td>
                        <td className="px-3 py-2">
                          {it.validade ? it.validade.split("-").reverse().join("/") : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => iniciarReusoDeRd(rdDetalhe)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A96A] bg-[#FAF3E0] px-3.5 py-2 font-semibold text-[#7A5E24] hover:bg-[#F3E5BF]"
                  >
                    <ClipboardCopy className="h-3.5 w-3.5" />
                    Reaproveitar esta RD (editar quantidades)
                  </button>

                  {rdDetalhe.prescricao_arquivo_url && (
                    <a
                      href={rdDetalhe.prescricao_arquivo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 font-semibold text-blue-700"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Ver Prescrição Médica
                    </a>
                  )}

                  {rdDetalhe.comprovante_url && (
                    <a
                      href={rdDetalhe.comprovante_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 font-semibold text-emerald-700"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Ver comprovante
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {(rdDetalhe.status === "aguardando_saida" || rdDetalhe.status === "em_rota") && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRdDevolver(rdDetalhe);
                          setRdDetalhe(null);
                          setMotivoDevolucao("");
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 font-semibold text-orange-700"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        Devolver à Farmácia
                      </button>
                      <button
                        type="button"
                        onClick={() => abrirEntrega(rdDetalhe)}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 font-semibold text-white"
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                        Anexar Comprovante & Entregar
                      </button>
                    </>
                  )}

                  {rdDetalhe.status !== "entregue" &&
                    rdDetalhe.status !== "finalizada" &&
                    rdDetalhe.status !== "cancelada" && (
                      <button
                        type="button"
                        onClick={() => void cancelarRd(rdDetalhe)}
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-200 px-3 py-2 font-semibold text-amber-700 hover:bg-amber-50"
                      >
                        Cancelar RD
                      </button>
                    )}

                  {[
                    "rascunho",
                    "devolvida_administrativo",
                    "cancelada",
                    "em_separacao",
                    "separada",
                    "conferida",
                    "devolvida_farmacia",
                  ].includes(normalizarStatusRd(rdDetalhe.status)) && (
                    <button
                      type="button"
                      onClick={() => void excluirRd(rdDetalhe)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir RD
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nova / Reaproveitar RD (com edição direta de quantidade por linha!) */}
      {modalNova && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-[2px]">
          <div className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#0F2747] px-5 py-4 text-white">
              <div>
                <h2 className="text-sm font-bold">
                  {editandoRd ? `Editar ${editandoRd.protocolo}` : "Nova Ordem de Reposição Domiciliar"}
                </h2>
                <p className="text-[11px] text-white/70">
                  Monte ou reaproveite a última RD e ajuste as quantidades antes de enviar para a Farmácia.
                </p>
              </div>
              <button type="button" onClick={() => setModalNova(false)} className="rounded-lg p-1 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="block">
                  <span className="font-semibold text-slate-700">Paciente *</span>
                  <div className="mt-1">
                    <CampoBuscaSelect
                      value={pacienteId}
                      onChange={(val) => setPacienteId(val)}
                      placeholder="Selecionar paciente..."
                      searchPlaceholder="Digite o nome do paciente..."
                      options={[...pacientes.items]
                        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }))
                        .map((p) => ({
                          value: p.id,
                          label: p.nome,
                          sublabel: p.convenio ? `Convênio: ${p.convenio}` : undefined,
                        }))}
                    />
                  </div>
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={!pacienteId}
                    onClick={reaproveitarUltimaRd}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#C8A96A]/60 bg-[#FAF3E0] px-3 py-2 font-semibold text-[#7A5E24] transition hover:bg-[#F3E5BF] disabled:opacity-40"
                  >
                    <ClipboardCopy className="h-3.5 w-3.5" />
                    Reaproveitar última RD do paciente
                  </button>
                </div>
              </div>

              {origemReuso && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                  Itens copiados de <strong>{origemReuso}</strong> (sem lotes/reservas antigas). Altere as quantidades abaixo conforme a necessidade atual antes de enviar.
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="font-semibold text-slate-700">Categoria</span>
                  <select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value as CategoriaRd)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  >
                    {(Object.keys(CATEGORIA_RD_LABEL) as CategoriaRd[]).map((k) => (
                      <option key={k} value={k}>
                        {CATEGORIA_RD_LABEL[k]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Previsão de entrega</span>
                  <input
                    type="date"
                    value={dataPrevista}
                    onChange={(e) => setDataPrevista(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Ref. Prescrição</span>
                  <input
                    value={prescricaoRef}
                    onChange={(e) => setPrescricaoRef(e.target.value)}
                    placeholder="Ex: Presc. 12/2026"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </label>
              </div>

              {/* Anexo da Prescrição Médica */}
              <div
                className={`rounded-xl border p-3 space-y-2 ${
                  bloqueadoSemPrescricao
                    ? "border-rose-300 bg-rose-50/70"
                    : "border-[#C8A96A]/50 bg-[#FAF3E0]/40"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#0F2747]">
                    Prescrição Médica Anexada (PDF, JPG ou PNG){" "}
                    {precisaPrescricaoObrigatoria && (
                      <span className="ml-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        OBRIGATÓRIA
                      </span>
                    )}
                  </span>
                  {editandoRd?.prescricao_arquivo_url && !arquivoPrescricao && (
                    <a
                      href={editandoRd.prescricao_arquivo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-semibold text-blue-700 hover:underline"
                    >
                      Anexo atual: {editandoRd.prescricao_arquivo_nome || "Prescrição"}
                    </a>
                  )}
                </div>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => setArquivoPrescricao(e.target.files?.[0] || null)}
                  className="w-full rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-[11px]"
                />
                {bloqueadoSemPrescricao && (
                  <div className="text-[11px] font-semibold text-rose-700">
                    Envio bloqueado: esta RD contém{" "}
                    {itensExigemPrescricao.length > 0
                      ? itensExigemPrescricao
                          .slice(0, 4)
                          .map((x) => `${x.nome} (${x.motivo})`)
                          .join(", ")
                      : "itens Controlados"}{" "}
                    — anexe a prescrição médica para liberar o envio à Farmácia.
                  </div>
                )}
              </div>

              {/* Adicionar item novo */}
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F2747]">Adicionar item à RD</span>
                  <span className="text-[10.5px] text-slate-500">Lista ordenada de A → Z</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <CampoBuscaSelect
                    value={catalogoSel}
                    onChange={(val) => {
                      setCatalogoSel(val);
                      const found = catalogoNomes.find((c) => c.nome === val);
                      if (found) {
                        setItemNome(found.nome);
                        setItemUnidade(found.unidade);
                      }
                    }}
                    placeholder="Buscar no catálogo oficial (A → Z)..."
                    searchPlaceholder="Digite o nome do medicamento ou insumo..."
                    className="sm:col-span-7"
                    options={catalogoNomes.map((c) => ({
                      value: c.nome,
                      label: c.nome,
                      badge: c.unidade,
                    }))}
                  />
                  <input
                    value={itemNome}
                    onChange={(e) => setItemNome(e.target.value)}
                    placeholder="Ou digite o nome *"
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 sm:col-span-5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-12 items-end">
                  <label className="block sm:col-span-2">
                    <span className="text-[10.5px] font-semibold text-slate-600">Unidade</span>
                    <select
                      value={itemUnidade}
                      onChange={(e) => setItemUnidade(e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-2"
                    >
                      {UNIDADES.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="text-[10.5px] font-semibold text-slate-600">Qtd *</span>
                    <input
                      type="number"
                      min={1}
                      value={itemQtd}
                      onChange={(e) => setItemQtd(e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2"
                    />
                  </label>
                  <label className="block sm:col-span-3">
                    <span className="text-[10.5px] font-semibold text-slate-600">Lote (opcional)</span>
                    <input
                      value={itemLote}
                      onChange={(e) => setItemLote(e.target.value)}
                      placeholder="Ex: LT2026A"
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2"
                    />
                  </label>
                  <label className="block sm:col-span-3">
                    <span className="text-[10.5px] font-semibold text-slate-600">Validade (opcional)</span>
                    <input
                      type="date"
                      value={itemValidade}
                      onChange={(e) => setItemValidade(e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-2"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={adicionarItemLista}
                    className="col-span-2 inline-flex h-[36px] items-center justify-center gap-1 rounded-lg bg-[#0F2747] px-3 font-semibold text-white hover:bg-[#16345C] sm:col-span-2"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#D6B776]" />
                    Incluir
                  </button>
                </div>

                {/* Lista com Quantidade Editável em cada linha */}
                {itensNova.length > 0 && (
                  <div className="max-h-[260px] overflow-y-auto rounded-lg border border-slate-200 bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Item ({itensNova.length})</th>
                          <th className="px-2 py-2 text-center">Quantidade</th>
                          <th className="px-2 py-2">Lote</th>
                          <th className="px-2 py-2">Validade</th>
                          <th className="px-2 py-2 text-right">Rem.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {[...itensNova]
                          .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }))
                          .map((it) => {
                          const cat = catalogoNomes.find((c) => c.nome.toLowerCase() === it.nome.trim().toLowerCase());
                          const rx = exigePrescricaoItem(it.nome, cat?.controlado);
                          return (
                            <tr key={it.id} className="hover:bg-slate-50/70">
                              <td className="px-3 py-2 font-semibold text-[#0F2747]">
                                {it.nome}
                                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-normal text-slate-500">
                                  <span>Unid.: {it.unidade}</span>
                                  {rx.exige && (
                                    <span className="rounded bg-rose-100 px-1.5 py-0.5 font-bold text-rose-700">
                                      {rx.motivo} · Exige receita
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-2 py-2">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => atualizarQtdItemNova(it.id, it.qtd_solicitada - 1)}
                                    className="grid h-6 w-6 place-items-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <input
                                    type="number"
                                    min={1}
                                    value={it.qtd_solicitada}
                                    onChange={(e) => atualizarQtdItemNova(it.id, Number(e.target.value))}
                                    className="h-6 w-12 rounded border border-slate-200 text-center font-bold text-[#0F2747]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => atualizarQtdItemNova(it.id, it.qtd_solicitada + 1)}
                                    className="grid h-6 w-6 place-items-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>
                              </td>
                              <td className="px-2 py-2">
                                <input
                                  value={it.lote || ""}
                                  onChange={(e) => atualizarCampoItemNova(it.id, { lote: e.target.value })}
                                  placeholder="Opcional"
                                  className="w-24 rounded border border-slate-200 px-2 py-1 text-[11px]"
                                />
                              </td>
                              <td className="px-2 py-2">
                                <input
                                  type="date"
                                  value={it.validade || ""}
                                  onChange={(e) => atualizarCampoItemNova(it.id, { validade: e.target.value })}
                                  className="w-28 rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                                />
                              </td>
                              <td className="px-2 py-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => setItensNova((prev) => prev.filter((x) => x.id !== it.id))}
                                  className="text-rose-500 hover:text-rose-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <label className="block">
                <span className="font-semibold text-slate-700">Observações para a Farmácia</span>
                <textarea
                  rows={2}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </label>

              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setModalNova(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={salvando || !pacienteId || itensNova.length === 0}
                  onClick={() => salvarRd(false)}
                  className="rounded-xl border border-[#C8A96A] bg-[#FAF3E0] px-4 py-2 font-semibold text-[#7A5E24] disabled:opacity-40"
                >
                  Salvar Rascunho
                </button>
                <button
                  type="button"
                  disabled={salvando || !pacienteId || itensNova.length === 0 || bloqueadoSemPrescricao}
                  onClick={() => salvarRd(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2747] px-4 py-2 font-semibold text-white disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5 text-[#D6B776]" />
                  {salvando ? "Enviando..." : "Enviar para Fila da Farmácia"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Comprovante Assinado + Confirmação de Entrega */}
      {rdEntrega && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#0F2747] px-5 py-4 text-white">
              <div>
                <h2 className="text-sm font-bold">Anexar Comprovante & Entregar · {rdEntrega.protocolo}</h2>
                <p className="text-[11px] text-white/70">
                  Anexe o comprovante assinado. Ao confirmar, os lotes reservados terão baixa definitiva.
                </p>
              </div>
              <button type="button" onClick={() => setRdEntrega(null)} className="rounded-lg p-1 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-5 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-700">
                <strong>Paciente:</strong> {rdEntrega.paciente_nome} · <strong>Volumes:</strong> {rdEntrega.volumes} ·{" "}
                <strong>Lacre:</strong> {rdEntrega.lacre || "—"}
              </div>
              <label className="block">
                <span className="font-semibold text-slate-700">Nome de quem recebeu no domicílio *</span>
                <input
                  value={recebedorNome}
                  onChange={(e) => setRecebedorNome(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-700">CPF / RG do recebedor</span>
                  <input
                    value={recebedorDoc}
                    onChange={(e) => setRecebedorDoc(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Entregador / Responsável</span>
                  <input
                    value={respEntrega}
                    onChange={(e) => setRespEntrega(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </label>
              </div>
              <label className="block">
                <span className="font-semibold text-slate-700">Comprovante assinado (PDF, JPG ou PNG)</span>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => setArquivoComprovante(e.target.files?.[0] || null)}
                  className="mt-1 w-full rounded-xl border border-dashed border-[#C8A96A] bg-[#FAF3E0]/40 px-3 py-2 text-[11px]"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRdEntrega(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={enviandoEntrega || !recebedorNome.trim()}
                  onClick={confirmarEntregaFinal}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {enviandoEntrega ? "Confirmando..." : "Confirmar Entrega"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Devolver à Farmácia */}
      {rdDevolver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5 text-xs shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F2747]">Devolver {rdDevolver.protocolo} à Farmácia</h2>
              <button type="button" onClick={() => setRdDevolver(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <textarea
              rows={3}
              value={motivoDevolucao}
              onChange={(e) => setMotivoDevolucao(e.target.value)}
              placeholder="Descreva a divergência ou pendência para a Farmácia corrigir..."
              className="w-full rounded-xl border border-slate-200 p-2.5"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRdDevolver(null)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!motivoDevolucao.trim() || salvando}
                onClick={devolverParaFarmacia}
                className="inline-flex items-center gap-1 rounded-xl bg-orange-600 px-4 py-1.5 font-semibold text-white disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Devolver à Farmácia
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
