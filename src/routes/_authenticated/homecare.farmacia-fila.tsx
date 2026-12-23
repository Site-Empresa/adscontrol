import { createFileRoute } from "@tanstack/react-router";
import { CampoBuscaSelect } from "@/components/ui/campo-busca-select";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Barcode,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Lock,
  PackageCheck,
  Play,
  Plus,
  Search,
  Send,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { gerarPdfRd } from "@/lib/hc-rd-pdf";
import {
  CATEGORIA_RD_LABEL,
  STATUS_REPOSICAO_LABEL,
  normalizarStatusRd,
  registrarAuditoria,
  saldoDisponivelEstoque,
  useHcCollection,
  type HcEstoqueItem,
  type HcMovEstoque,
  type HcPaciente,
  type HcRd,
  type HcRdItem,
  type StatusReposicao,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/farmacia-fila")({
  component: FilaReposicaoFarmaciaPage,
});

const UNIDADES_GENERICAS = new Set(["un", "cx", "pct", "kit"]);

function FilaReposicaoFarmaciaPage() {
  const rds = useHcCollection<HcRd>("rds");
  const estoque = useHcCollection<HcEstoqueItem>("estoque");
  const movs = useHcCollection<HcMovEstoque>("mov_estoque");
  const pacientes = useHcCollection<HcPaciente>("pacientes");

  const [aba, setAba] = useState<"fila" | "liberadas">("fila");
  const [busca, setBusca] = useState("");

  // Modal de Separação / Conferência / Fechamento de Mala
  const [rdAtiva, setRdAtiva] = useState<HcRd | null>(null);
  const [itensEdit, setItensEdit] = useState<HcRdItem[]>([]);
  const [codigoBipado, setCodigoBipado] = useState("");
  const [msgBipagem, setMsgBipagem] = useState<string | null>(null);
  const [respSep, setRespSep] = useState("");
  const [respConf, setRespConf] = useState("");
  const [volumes, setVolumes] = useState("1");
  const [lacre, setLacre] = useState("");
  const [motivoDevAdm, setMotivoDevAdm] = useState("");
  const [mostrarDevAdm, setMostrarDevAdm] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // Incluir item já existente do estoque direto pela Farmácia
  const [mostrarIncluir, setMostrarIncluir] = useState(false);
  const [incluirEstId, setIncluirEstId] = useState("");
  const [incluirQtd, setIncluirQtd] = useState("1");

  // Entrada rápida no estoque direto da linha em falta
  const [entradaIdx, setEntradaIdx] = useState<number | null>(null);
  const [entradaLote, setEntradaLote] = useState("");
  const [entradaValidade, setEntradaValidade] = useState("");
  const [entradaQtd, setEntradaQtd] = useState("1");
  const [salvandoEntrada, setSalvandoEntrada] = useState(false);

  // Lotes ordenados por FEFO (menor validade primeiro)
  const estoqueFefo = useMemo(() => {
    return [...estoque.items].sort((a, b) =>
      String(a.validade || "9999-12-31").localeCompare(String(b.validade || "9999-12-31")),
    );
  }, [estoque.items]);

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return rds.items.filter((r) => {
      const s = normalizarStatusRd(r.status);
      const naFila = ["aprovada", "em_separacao", "separada", "conferida", "devolvida_farmacia"].includes(s);
      if (aba === "fila" && !naFila) return false;
      if (aba === "liberadas" && naFila) return false;
      if (s === "rascunho" || s === "devolvida_administrativo") return false;
      if (!q) return true;
      return r.protocolo.toLowerCase().includes(q) || r.paciente_nome.toLowerCase().includes(q);
    });
  }, [rds.items, aba, busca]);

  const abrirRdFarmacia = (rd: HcRd) => {
    setRdAtiva(rd);
    // Pré-sugere o lote FEFO para itens ainda não vinculados
    const sugeridos = (rd.itens || []).map((it) => {
      if (it.estoque_id) return { ...it };
      const match = estoqueFefo.find(
        (e) =>
          saldoDisponivelEstoque(e) > 0 &&
          e.nome.toLowerCase().includes(it.nome.toLowerCase().slice(0, 10)),
      );
      return {
        ...it,
        estoque_id: match?.id || "",
        lote: match?.lote || it.lote || "",
        validade: match?.validade || it.validade || "",
        qtd_separada: it.qtd_separada || it.qtd_solicitada,
      };
    });
    setItensEdit(sugeridos);
    setRespSep(rd.responsavel_separacao || "");
    setRespConf(rd.responsavel_conferencia || "");
    setVolumes(String(rd.volumes || 1));
    setLacre(rd.lacre || "");
    setCodigoBipado("");
    setMsgBipagem(null);
    setMostrarDevAdm(false);
    setMotivoDevAdm("");
  };

  // Leitor / Bipagem por código de barras (EAN/GTIN) ou número do lote
  const processarBipagem = () => {
    const cod = codigoBipado.trim().toLowerCase();
    if (!cod) return;
    const est = estoqueFefo.find(
      (e) =>
        (e.codigo_barras && e.codigo_barras.toLowerCase() === cod) ||
        e.lote.toLowerCase() === cod,
    );
    if (!est) {
      setMsgBipagem(`Código/lote "${codigoBipado}" não encontrado no estoque oficial.`);
      return;
    }
    const disp = saldoDisponivelEstoque(est);
    if (disp <= 0) {
      setMsgBipagem(`Lote ${est.lote} (${est.nome}) sem saldo disponível (total ${est.quantidade}, reservado ${est.quantidade_reservada || 0}).`);
      return;
    }
    // Vincula à primeira necessidade compatível (ou primeira pendente sem lote)
    let idx = itensEdit.findIndex(
      (i) => !i.conferido && est.nome.toLowerCase().includes(i.nome.toLowerCase().slice(0, 8)),
    );
    if (idx < 0) idx = itensEdit.findIndex((i) => !i.estoque_id);
    if (idx < 0) {
      setMsgBipagem(`Produto encontrado (${est.nome} · Lote ${est.lote}), mas todas as linhas já estão vinculadas.`);
      return;
    }
    setItensEdit((prev) =>
      prev.map((it, i) =>
        i === idx
          ? {
              ...it,
              estoque_id: est.id,
              lote: est.lote,
              validade: est.validade,
              qtd_separada: Math.min(it.qtd_solicitada, disp),
              codigo_bipado: codigoBipado.trim(),
              conferido: true,
            }
          : it,
      ),
    );
    setMsgBipagem(`Bipado com sucesso: ${est.nome} · Lote ${est.lote} vinculado à linha ${idx + 1}.`);
    setCodigoBipado("");
  };

  const vincularLote = (idx: number, estoqueId: string) => {
    const est = estoque.items.find((e) => e.id === estoqueId);
    setItensEdit((prev) =>
      prev.map((it, i) =>
        i === idx
          ? {
              ...it,
              estoque_id: est?.id || "",
              lote: est?.lote || "",
              validade: est?.validade || "",
            }
          : it,
      ),
    );
  };

  const iniciarSeparacao = async (rd: HcRd) => {
    await rds.salvar({ ...rd, status: "em_separacao" });
    await registrarAuditoria({
      setor: "Farmácia",
      modulo: "Fila de Reposição (RD)",
      acao: "Separação FEFO iniciada",
      protocolo: rd.protocolo,
      detalhe: `Paciente: ${rd.paciente_nome}`,
    });
    abrirRdFarmacia({ ...rd, status: "em_separacao" });
  };

  // Validação rígida de estoque real na Farmácia (sem saldo suficiente = não pode fechar/reservar a RD)
  const diagnosticoEstoque = useMemo(() => {
    const porLinha = itensEdit.map((it) => {
      const est = it.estoque_id ? estoque.items.find((e) => e.id === it.estoque_id) : undefined;
      // Soma de volta a reserva que já pertence a esta própria RD para não duplicar a subtração
      const dispEfetivo = est ? saldoDisponivelEstoque(est) + Number(it.qtd_reservada || 0) : 0;
      const qtdNec = Math.max(1, Number(it.qtd_separada || it.qtd_solicitada || 1));
      const ok = !!est && dispEfetivo >= qtdNec;
      return { ok, dispEfetivo, temLote: !!est };
    });
    const faltantes = porLinha.filter((x) => !x.ok).length;
    return { porLinha, faltantes, tudoOk: itensEdit.length > 0 && faltantes === 0 };
  }, [itensEdit, estoque.items]);

  // Reserva lotes FEFO no estoque (sem dar baixa definitiva ainda!) e envia para Conferência
  const reservarEEnviarConferencia = async () => {
    if (!rdAtiva) return;
    if (!diagnosticoEstoque.tudoOk) {
      window.alert(
        "Não é possível separar/reservar esta RD: há itens sem lote vinculado ou sem saldo disponível suficiente no estoque da Farmácia.",
      );
      return;
    }
    setSalvando(true);
    try {
      const novosItens: HcRdItem[] = [];
      for (const it of itensEdit) {
        const qtdNova = Math.max(0, Number(it.qtd_separada || 0));
        const qtdAntigaRes = Number(it.qtd_reservada || 0);
        const delta = qtdNova - qtdAntigaRes;

        if (it.estoque_id && delta !== 0) {
          const est = estoque.items.find((e) => e.id === it.estoque_id);
          if (est) {
            await estoque.salvar({
              ...est,
              quantidade_reservada: Math.max(0, Number(est.quantidade_reservada || 0) + delta),
            });
          }
        }
        novosItens.push({
          ...it,
          qtd_reservada: it.estoque_id ? qtdNova : 0,
        });
      }

      const atualizada: HcRd = {
        ...rdAtiva,
        status: "separada",
        itens: novosItens,
        responsavel_separacao: respSep.trim() || "Farmácia",
        reserva_ativa: true,
        motivo_devolucao: "",
      };
      await rds.salvar(atualizada);
      await registrarAuditoria({
        setor: "Farmácia",
        modulo: "Fila de Reposição (RD)",
        acao: "Lotes FEFO reservados · enviada para conferência",
        protocolo: rdAtiva.protocolo,
        detalhe: `${novosItens.length} item(ns) separados por ${atualizada.responsavel_separacao}`,
      });
      setRdAtiva(atualizada);
      setItensEdit(novosItens);
    } finally {
      setSalvando(false);
    }
  };

  // Conferir e fechar/lacrar mala
  const fecharMala = async () => {
    if (!rdAtiva) return;
    setSalvando(true);
    try {
      const atualizada: HcRd = {
        ...rdAtiva,
        status: "conferida",
        itens: itensEdit.map((i) => ({ ...i, conferido: true })),
        volumes: Math.max(1, Number(volumes) || 1),
        lacre: lacre.trim() || `LACRE-${rdAtiva.protocolo.slice(-4)}`,
        responsavel_conferencia: respConf.trim() || "Farmacêutico Conferente",
      };
      await rds.salvar(atualizada);
      await registrarAuditoria({
        setor: "Farmácia",
        modulo: "Fila de Reposição (RD)",
        acao: "Mala conferida e lacrada",
        protocolo: rdAtiva.protocolo,
        detalhe: `${atualizada.volumes} volume(s) · Lacre ${atualizada.lacre} · Conf.: ${atualizada.responsavel_conferencia}`,
      });
      setRdAtiva(atualizada);
    } finally {
      setSalvando(false);
    }
  };

  // Liberar mala fechada para o Administrativo realizar a entrega
  const liberarParaEntrega = async () => {
    if (!rdAtiva) return;
    setSalvando(true);
    try {
      await rds.salvar({
        ...rdAtiva,
        status: "aguardando_saida",
      });
      await registrarAuditoria({
        setor: "Farmácia",
        modulo: "Fila de Reposição (RD)",
        acao: "Mala liberada para entrega (Administrativo)",
        protocolo: rdAtiva.protocolo,
        detalhe: `Paciente: ${rdAtiva.paciente_nome} · Lacre ${rdAtiva.lacre || "—"}`,
      });
      setRdAtiva(null);
    } finally {
      setSalvando(false);
    }
  };

  // Devolver ao Administrativo (libera reservas feitas pela Farmácia)
  const devolverAoAdministrativo = async () => {
    if (!rdAtiva || !motivoDevAdm.trim()) return;
    setSalvando(true);
    try {
      if (rdAtiva.reserva_ativa && !rdAtiva.baixa_estoque_feita) {
        for (const it of rdAtiva.itens || []) {
          const qtdRes = Number(it.qtd_reservada || 0);
          if (it.estoque_id && qtdRes > 0) {
            const est = estoque.items.find((e) => e.id === it.estoque_id);
            if (est) {
              await estoque.salvar({
                ...est,
                quantidade_reservada: Math.max(0, Number(est.quantidade_reservada || 0) - qtdRes),
              });
            }
          }
        }
      }
      await rds.salvar({
        ...rdAtiva,
        status: "devolvida_administrativo",
        reserva_ativa: false,
        itens: (rdAtiva.itens || []).map((i) => ({ ...i, qtd_reservada: 0 })),
        motivo_devolucao: motivoDevAdm.trim(),
      });
      await registrarAuditoria({
        setor: "Farmácia",
        modulo: "Fila de Reposição (RD)",
        acao: "RD devolvida ao Administrativo (reservas liberadas)",
        protocolo: rdAtiva.protocolo,
        detalhe: motivoDevAdm.trim(),
      });
      setRdAtiva(null);
    } finally {
      setSalvando(false);
    }
  };

  const incluirItemDoEstoque = () => {
    if (!rdAtiva || !incluirEstId) {
      toast.error("Selecione um item/lote do estoque da Farmácia.");
      return;
    }
    const est = estoque.items.find((e) => e.id === incluirEstId);
    if (!est) return;
    const qtd = Math.max(1, Number(incluirQtd) || 1);
    const disp = saldoDisponivelEstoque(est);
    if (qtd > disp) {
      toast.error(`Saldo disponível insuficiente (${disp} ${est.unidade}).`);
      return;
    }
    const novoItem: HcRdItem = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      estoque_id: est.id,
      nome: est.nome,
      unidade: est.unidade || "un",
      qtd_solicitada: qtd,
      qtd_separada: qtd,
      lote: est.lote || "",
      validade: est.validade || "",
      conferido: true,
    };
    setItensEdit((prev) => [...prev, novoItem]);
    void registrarAuditoria({
      setor: "Farmácia",
      modulo: "Fila de Reposição (RD)",
      acao: "Item incluído na RD pela Farmácia",
      protocolo: rdAtiva.protocolo,
      detalhe: `${est.nome} · Lote ${est.lote || "—"} · Qtd: ${qtd} ${est.unidade}`,
    });
    toast.success(`"${est.nome}" incluído na RD (${qtd} ${est.unidade})!`);
    setIncluirEstId("");
    setIncluirQtd("1");
  };

  const removerLinhaRd = (idx: number) => {
    const alvo = itensEdit[idx];
    if (!alvo || !rdAtiva) return;
    if (!window.confirm(`Remover "${alvo.nome}" desta RD?`)) return;
    setItensEdit((prev) => prev.filter((_, i) => i !== idx));
    if (entradaIdx === idx) setEntradaIdx(null);
    void registrarAuditoria({
      setor: "Farmácia",
      modulo: "Fila de Reposição (RD)",
      acao: "Item removido da RD pela Farmácia",
      protocolo: rdAtiva.protocolo,
      detalhe: `${alvo.nome} (Solic.: ${alvo.qtd_solicitada} ${alvo.unidade})`,
    });
    toast.success(`"${alvo.nome}" removido da RD.`);
  };

  const abrirEntradaRapida = (idx: number) => {
    const it = itensEdit[idx];
    if (!it) return;
    setEntradaIdx(idx);
    setEntradaLote(it.lote || "");
    setEntradaValidade(it.validade || "");
    setEntradaQtd(String(Math.max(1, Number(it.qtd_separada || it.qtd_solicitada || 1))));
  };

  const confirmarEntradaRapida = async () => {
    if (entradaIdx === null || !rdAtiva) return;
    const it = itensEdit[entradaIdx];
    if (!it) return;
    const qtd = Math.max(1, Number(entradaQtd) || 1);
    setSalvandoEntrada(true);
    try {
      const loteFinal = entradaLote.trim() || "LOTE-ENTRADA";
      const valFinal = entradaValidade;
      let estoqueIdFinal = it.estoque_id || "";

      const existente = estoqueIdFinal
        ? estoque.items.find((e) => e.id === estoqueIdFinal)
        : undefined;

      if (existente) {
        const novaQtd = Number(existente.quantidade || 0) + qtd;
        await estoque.salvar({
          ...existente,
          lote: loteFinal || existente.lote,
          validade: valFinal || existente.validade,
          quantidade: novaQtd,
        });
      } else {
        estoqueIdFinal = await estoque.salvar({
          nome: it.nome,
          categoria: "MEDICAMENTO",
          lote: loteFinal,
          validade: valFinal,
          quantidade: qtd,
          quantidade_reservada: 0,
          estoque_minimo: 0,
          unidade: it.unidade || "un",
          almoxarifado: "Almoxarifado Central",
          localizacao: "Farmácia Central",
          controlado: false,
        });
      }

      await movs.salvar({
        estoque_id: estoqueIdFinal,
        item_nome: it.nome,
        lote: loteFinal,
        tipo: "entrada",
        quantidade: qtd,
        motivo: `Entrada rápida na separação ${rdAtiva.protocolo}`,
        paciente_nome: rdAtiva.paciente_nome,
        responsavel: respSep.trim() || "Farmácia",
      });

      await registrarAuditoria({
        setor: "Farmácia",
        modulo: "Fila de Reposição (RD)",
        acao: "Entrada rápida de estoque durante separação",
        protocolo: rdAtiva.protocolo,
        detalhe: `+${qtd} ${it.unidade} de ${it.nome} (Lote ${loteFinal})`,
      });

      setItensEdit((prev) =>
        prev.map((x, i) =>
          i === entradaIdx
            ? {
                ...x,
                estoque_id: estoqueIdFinal,
                lote: loteFinal,
                validade: valFinal,
                qtd_separada: x.qtd_separada || x.qtd_solicitada,
              }
            : x,
        ),
      );
      toast.success(`Entrada de +${qtd} ${it.unidade} registrada e vinculada à RD!`);
      setEntradaIdx(null);
    } finally {
      setSalvandoEntrada(false);
    }
  };

  const countFila = rds.items.filter((r) =>
    ["aprovada", "solicitada", "em_separacao", "separada", "conferida", "devolvida_farmacia"].includes(r.status),
  ).length;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <PackageCheck className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Fila de Reposição (RD) · Farmácia
            </h1>
            <p className="text-xs text-slate-500">
              Separação FEFO com bipagem, reserva de lotes, conferência, lacre de mala e liberação para entrega
            </p>
          </div>
        </div>

        <div className="flex gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setAba("fila")}
            className={`rounded-xl px-3.5 py-2 font-semibold ${
              aba === "fila" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            Fila da Farmácia ({countFila})
          </button>
          <button
            type="button"
            onClick={() => setAba("liberadas")}
            className={`rounded-xl px-3.5 py-2 font-semibold ${
              aba === "liberadas" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            Liberadas / Entregues
          </button>
        </div>
      </header>

      <div className="relative rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <Search className="pointer-events-none absolute top-1/2 left-6 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por protocolo ou paciente na fila..."
          className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-xs outline-none focus:border-[#C8A96A]"
        />
      </div>

      {lista.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
          {aba === "fila"
            ? "Nenhuma RD aguardando na Fila da Farmácia. As RDs chegam aqui quando o Administrativo envia."
            : "Nenhuma RD liberada ou entregue ainda."}
        </div>
      ) : (
        <div className="space-y-3">
          {lista.map((rd) => {
            const s = normalizarStatusRd(rd.status) as StatusReposicao;
            return (
              <div
                key={rd.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs hover:border-[#C8A96A]/60"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0F2747]">{rd.protocolo}</span>
                    <span className="rounded-full bg-[#FAF3E0] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#7A5E24]">
                      {STATUS_REPOSICAO_LABEL[s]}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] text-slate-600">
                      {CATEGORIA_RD_LABEL[rd.categoria]}
                    </span>
                    {rd.lacre && (
                      <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10.5px] font-semibold text-purple-700">
                        Lacre {rd.lacre}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#0F2747]">{rd.paciente_nome}</div>
                  <div className="text-[11px] text-slate-500">
                    {(rd.itens || []).length} item(ns) · Criada em{" "}
                    {rd.created_at ? rd.created_at.slice(0, 10).split("-").reverse().join("/") : "—"}
                  </div>
                  {rd.motivo_devolucao && (
                    <div className="mt-1 rounded-lg bg-orange-50 px-2 py-1 text-[11px] font-medium text-orange-700">
                      Devolvida: {rd.motivo_devolucao}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {s === "aprovada" && (
                    <button
                      type="button"
                      onClick={() => iniciarSeparacao(rd)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2747] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#16345C]"
                    >
                      <Play className="h-3.5 w-3.5 text-[#D6B776]" />
                      Iniciar Separação FEFO
                    </button>
                  )}
                  {(s === "em_separacao" || s === "separada" || s === "conferida" || s === "devolvida_farmacia") && (
                    <button
                      type="button"
                      onClick={() => abrirRdFarmacia(rd)}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#0A182D] shadow-xs"
                      style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      {s === "em_separacao" || s === "devolvida_farmacia"
                        ? "Continuar Separação"
                        : s === "separada"
                          ? "Conferir e Fechar Mala"
                          : "Liberar para Entrega"}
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
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#C8A96A]"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#B8924A]" />
                    PDF (2 vias)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Operacional Compacto da Farmácia */}
      {rdAtiva && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/65 p-4 backdrop-blur-[2px]">
          <div className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            {/* Faixa operacional compacta */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0F2747] px-5 py-3.5 text-white">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#D6B776]">{rdAtiva.protocolo}</span>
                  <span className="text-sm font-semibold">· {rdAtiva.paciente_nome}</span>
                  {rdAtiva.prescricao_arquivo_url && (
                    <a
                      href={rdAtiva.prescricao_arquivo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D6B776]/60 bg-[#D6B776]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#F2DFB2] hover:bg-[#D6B776]/30"
                    >
                      <FileText className="h-3 w-3" />
                      Ver Prescrição Médica
                    </a>
                  )}
                </div>
                <div className="text-[11px] text-white/70">
                  Etapa atual: <strong>{STATUS_REPOSICAO_LABEL[rdAtiva.status]}</strong> · {itensEdit.length} linha(s)
                </div>
              </div>
              <button type="button" onClick={() => setRdAtiva(null)} className="rounded-lg p-1 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5 text-xs">
              {!diagnosticoEstoque.tudoOk && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  Atenção: {diagnosticoEstoque.faltantes} item(ns) sem lote vinculado ou sem saldo suficiente no estoque. Não é possível concluir a RD sem estoque disponível — dê entrada no estoque ou devolva ao Administrativo.
                </div>
              )}
              {/* Scanner / Bipagem */}
              <div className="rounded-xl border border-[#C8A96A]/50 bg-[#FAF3E0]/50 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Barcode className="h-4 w-4 text-[#8C6D2E]" />
                  <span className="font-bold text-[#0F2747]">Leitor / Bipagem (Código de Barras ou Lote):</span>
                  <input
                    value={codigoBipado}
                    onChange={(e) => setCodigoBipado(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        processarBipagem();
                      }
                    }}
                    placeholder="Bipe ou digite o EAN/GTIN ou nº do lote e pressione Enter..."
                    className="min-w-[240px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#0F2747]"
                  />
                  <button
                    type="button"
                    onClick={processarBipagem}
                    className="rounded-lg bg-[#0F2747] px-3 py-1.5 font-semibold text-white"
                  >
                    Bipar
                  </button>
                </div>
                {msgBipagem && <div className="mt-1.5 text-[11px] font-medium text-[#7A5E24]">{msgBipagem}</div>}
              </div>

              {/* Botão + Barra rápida: Incluir item já existente do estoque direto pela Farmácia */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F2747]">
                    Itens da RD ({itensEdit.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setMostrarIncluir((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2747] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#16345C]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#D6B776]" />
                    {mostrarIncluir ? "Fechar inclusão" : "Incluir item do estoque"}
                  </button>
                </div>

                {mostrarIncluir && (
                  <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-200 pt-3 sm:grid-cols-12 items-end">
                    <div className="sm:col-span-8">
                      <span className="text-[10.5px] font-semibold text-slate-600">
                        Item / Lote disponível na Farmácia (A → Z)
                      </span>
                      <div className="mt-0.5">
                        <CampoBuscaSelect
                          value={incluirEstId}
                          onChange={(val) => setIncluirEstId(val)}
                          placeholder="Buscar item com saldo no estoque..."
                          searchPlaceholder="Digite produto, lote ou GTIN..."
                          options={estoqueFefo
                            .filter((e) => saldoDisponivelEstoque(e) > 0)
                            .map((e) => ({
                              value: e.id,
                              label: e.nome,
                              sublabel: `Lote ${e.lote || "—"} · Val ${e.validade ? e.validade.split("-").reverse().join("/") : "—"}`,
                              badge: `Disp: ${saldoDisponivelEstoque(e)} ${e.unidade}`,
                              searchText: `${e.codigo_barras || ""} ${e.codigo_interno || ""}`,
                            }))}
                        />
                      </div>
                    </div>
                    <label className="block sm:col-span-2">
                      <span className="text-[10.5px] font-semibold text-slate-600">Qtd</span>
                      <input
                        type="number"
                        min={1}
                        value={incluirQtd}
                        onChange={(e) => setIncluirQtd(e.target.value)}
                        className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={incluirItemDoEstoque}
                      className="inline-flex h-[34px] items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 sm:col-span-2"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Incluir
                    </button>
                  </div>
                )}

                {entradaIdx !== null && itensEdit[entradaIdx] && (
                  <div className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50/70 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-900">
                        Entrada rápida no estoque · {itensEdit[entradaIdx].nome}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEntradaIdx(null)}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                      >
                        Cancelar
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-12 items-end">
                      <label className="block sm:col-span-4">
                        <span className="text-[10.5px] font-semibold text-emerald-900">Lote</span>
                        <input
                          value={entradaLote}
                          onChange={(e) => setEntradaLote(e.target.value)}
                          placeholder="Nº do lote"
                          className="mt-0.5 w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </label>
                      <label className="block sm:col-span-3">
                        <span className="text-[10.5px] font-semibold text-emerald-900">Validade</span>
                        <input
                          type="date"
                          value={entradaValidade}
                          onChange={(e) => setEntradaValidade(e.target.value)}
                          className="mt-0.5 w-full rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-xs"
                        />
                      </label>
                      <label className="block sm:col-span-2">
                        <span className="text-[10.5px] font-semibold text-emerald-900">Qtd entrada</span>
                        <input
                          type="number"
                          min={1}
                          value={entradaQtd}
                          onChange={(e) => setEntradaQtd(e.target.value)}
                          className="mt-0.5 w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </label>
                      <button
                        type="button"
                        disabled={salvandoEntrada}
                        onClick={() => void confirmarEntradaRapida()}
                        className="col-span-2 inline-flex h-[32px] items-center justify-center rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 sm:col-span-3"
                      >
                        {salvandoEntrada ? "Salvando..." : "Salvar entrada"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Tabela compacta de separação FEFO */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Necessidade (ADM)</th>
                      <th className="px-3 py-2">Produto / Lote FEFO (Estoque)</th>
                      <th className="px-2 py-2">Lote / Validade</th>
                      <th className="px-2 py-2 text-center">Solic.</th>
                      <th className="px-2 py-2 text-center">Separar</th>
                      <th className="px-2 py-2">Equiv.</th>
                      <th className="px-2 py-2 text-center">Conf.</th>
                      <th className="px-2 py-2 text-center">Rem.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {itensEdit.map((it, idx) => {
                      const precisaEq = UNIDADES_GENERICAS.has((it.unidade || "").toLowerCase());
                      const diag = diagnosticoEstoque.porLinha[idx];
                      return (
                        <tr key={it.id} className={diag && !diag.ok ? "bg-rose-50/70" : "hover:bg-slate-50/60"}>
                          <td className="px-3 py-2 font-semibold text-[#0F2747]">
                            {it.nome}
                            <div className="text-[10.5px] font-normal text-slate-500">Unid.: {it.unidade}</div>
                            {diag && !diag.ok && (
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-bold text-rose-600">
                                  {diag.temLote
                                    ? `Sem saldo suficiente (Disp.: ${diag.dispEfetivo})`
                                    : "Sem lote no estoque"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => abrirEntradaRapida(idx)}
                                  className="rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                                >
                                  + Entrada
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2 min-w-[220px]">
                            <CampoBuscaSelect
                              value={it.estoque_id || ""}
                              onChange={(val) => vincularLote(idx, val)}
                              placeholder="Selecionar lote FEFO..."
                              searchPlaceholder="Digite produto, lote ou GTIN..."
                              className="max-w-[240px]"
                              options={estoqueFefo
                                .filter((e) => saldoDisponivelEstoque(e) > 0 || e.id === it.estoque_id)
                                .map((e) => ({
                                  value: e.id,
                                  label: e.nome,
                                  sublabel: `Lote ${e.lote || "—"} · Val ${e.validade ? e.validade.split("-").reverse().join("/") : "—"}`,
                                  badge: `Disp: ${saldoDisponivelEstoque(e)}`,
                                  searchText: `${e.codigo_barras || ""} ${e.codigo_interno || ""}`,
                                }))}
                            />
                          </td>
                          <td className="px-2 py-2">
                            <div className="flex flex-col gap-1">
                              <input
                                value={it.lote || ""}
                                onChange={(e) =>
                                  setItensEdit((prev) =>
                                    prev.map((x, i) => (i === idx ? { ...x, lote: e.target.value } : x)),
                                  )
                                }
                                placeholder="Lote"
                                className="w-24 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px]"
                              />
                              <input
                                type="date"
                                value={it.validade || ""}
                                onChange={(e) =>
                                  setItensEdit((prev) =>
                                    prev.map((x, i) => (i === idx ? { ...x, validade: e.target.value } : x)),
                                  )
                                }
                                className="w-28 rounded border border-slate-200 bg-white px-1 py-0.5 text-[10.5px]"
                              />
                            </div>
                          </td>
                          <td className="px-2 py-2 text-center font-bold">{it.qtd_solicitada}</td>
                          <td className="px-2 py-2 text-center">
                            <input
                              type="number"
                              min={0}
                              value={it.qtd_separada}
                              onChange={(e) =>
                                setItensEdit((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, qtd_separada: Number(e.target.value) || 0 } : x,
                                  ),
                                )
                              }
                              className="w-14 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center font-semibold"
                            />
                          </td>
                          <td className="px-2 py-2">
                            {precisaEq ? (
                              <input
                                value={it.equivalencia_nota || ""}
                                onChange={(e) =>
                                  setItensEdit((prev) =>
                                    prev.map((x, i) =>
                                      i === idx
                                        ? {
                                            ...x,
                                            equivalencia_nota: e.target.value,
                                            equivalencia_confirmada: !!e.target.value.trim(),
                                          }
                                        : x,
                                    ),
                                  )
                                }
                                placeholder="Ex: 1 cx = 10"
                                className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]"
                              />
                            ) : (
                              <span className="text-[10.5px] text-slate-400">Direta</span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={!!it.conferido}
                              onChange={(e) =>
                                setItensEdit((prev) =>
                                  prev.map((x, i) => (i === idx ? { ...x, conferido: e.target.checked } : x)),
                                )
                              }
                              className="h-4 w-4 accent-[#0F2747]"
                            />
                          </td>
                          <td className="px-2 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => removerLinhaRd(idx)}
                              title="Remover item desta RD"
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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

              {/* Dados de Separação / Conferência / Mala */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <label className="block">
                  <span className="font-semibold text-slate-700">Responsável Separação</span>
                  <input
                    value={respSep}
                    onChange={(e) => setRespSep(e.target.value)}
                    placeholder="Nome do técnico/farm."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Conferente (Mala)</span>
                  <input
                    value={respConf}
                    onChange={(e) => setRespConf(e.target.value)}
                    placeholder="Farmacêutico"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Volumes físicos</span>
                  <input
                    type="number"
                    min={1}
                    value={volumes}
                    onChange={(e) => setVolumes(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Nº do Lacre</span>
                  <input
                    value={lacre}
                    onChange={(e) => setLacre(e.target.value)}
                    placeholder="Ex: LAC-0042"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </label>
              </div>

              {/* Devolução ao Administrativo */}
              {mostrarDevAdm && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 space-y-2">
                  <div className="font-semibold text-rose-700">Motivo da devolução ao Administrativo:</div>
                  <div className="flex gap-2">
                    <input
                      value={motivoDevAdm}
                      onChange={(e) => setMotivoDevAdm(e.target.value)}
                      placeholder="Ex: Prescrição divergente ou item indisponível..."
                      className="flex-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5"
                    />
                    <button
                      type="button"
                      disabled={!motivoDevAdm.trim() || salvando}
                      onClick={devolverAoAdministrativo}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white disabled:opacity-40"
                    >
                      Confirmar devolução
                    </button>
                  </div>
                </div>
              )}

              {/* Ações progressivas da Farmácia */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setMostrarDevAdm((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Devolver ao ADM
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      gerarPdfRd(
                        { ...rdAtiva, itens: itensEdit, volumes: Number(volumes) || 1, lacre },
                        "duas_vias",
                        {
                          paciente: pacientes.items.find((p) => p.id === rdAtiva.paciente_id),
                          estoque: estoque.items,
                        },
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:border-[#C8A96A]"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#B8924A]" />
                    PDF 2 Vias
                  </button>

                  {(rdAtiva.status === "em_separacao" || rdAtiva.status === "devolvida_farmacia" || rdAtiva.status === "aprovada") && (
                    <button
                      type="button"
                      disabled={salvando || !diagnosticoEstoque.tudoOk}
                      onClick={reservarEEnviarConferencia}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2747] px-4 py-2 font-semibold text-white hover:bg-[#16345C] disabled:opacity-40"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#D6B776]" />
                      Reservar Lotes FEFO & Enviar p/ Conferência
                    </button>
                  )}

                  {rdAtiva.status === "separada" && (
                    <button
                      type="button"
                      disabled={salvando || !diagnosticoEstoque.tudoOk}
                      onClick={fecharMala}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-purple-700 px-4 py-2 font-semibold text-white hover:bg-purple-800 disabled:opacity-40"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Conferir e Fechar/Lacrar Mala
                    </button>
                  )}

                  {rdAtiva.status === "conferida" && (
                    <button
                      type="button"
                      disabled={salvando || !diagnosticoEstoque.tudoOk}
                      onClick={liberarParaEntrega}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Mala Pronta para Entrega
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
