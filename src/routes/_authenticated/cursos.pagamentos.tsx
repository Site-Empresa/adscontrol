import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  MessageCircle,
  Receipt,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { Button, Field, Select } from "@/components/ui-kit";
import { ExportButtons } from "@/components/export-buttons";
import { hoje, moeda } from "@/components/financeiro/fin-shared-utils";
import { useAuthContext } from "@/lib/auth-store";
import { gerarPdfFichaAlunoAnrc } from "@/lib/cursos-ficha-pdf";
import {
  criarParcelasPadrao,
  PARCELAS_POR_CURSO,
  TIPO_CURSO_LABEL,
  useRealtimeCollection,
  type CurParcela,
  type CurPessoa,
  type CurTurma,
  type TipoCursoAnrc,
} from "@/lib/corp-store";

export const Route = createFileRoute("/_authenticated/cursos/pagamentos")({
  component: CursosPagamentosPage,
});

const FORMA_LABEL: Record<string, string> = {
  boleto_mensal: "Mensalidade (PIX / Boleto)",
  boleto_pix: "Mensalidade (PIX / Boleto)",
  cartao_mensal: "Mensalidade (Cartão de Crédito)",
  pix: "PIX (À vista)",
  cartao_credito: "Cartão de Crédito (Valor Total)",
  avista_5: "À vista (5% desc.)",
};

const BADGE_CURSO: Record<TipoCursoAnrc, string> = {
  socorrista_aph: "bg-emerald-50 text-emerald-700 border-emerald-200",
  bombeiro_civil: "bg-rose-50 text-rose-700 border-rose-200",
  reciclagem_aph: "bg-blue-50 text-blue-700 border-blue-200",
};

type TipoMensagemCobranca = "amanha" | "hoje" | "atrasado";

function isAlunoMensalidade(a: CurPessoa): boolean {
  return (
    a.forma_pagamento === "boleto_mensal" ||
    a.forma_pagamento === "boleto_pix" ||
    a.forma_pagamento === "cartao_mensal"
  );
}

function calcularResumoAluno(a: CurPessoa) {
  const tipo: TipoCursoAnrc = a.tipo_curso || "socorrista_aph";
  const qtdAtiva = Math.max(1, Number(a.qtd_parcelas || PARCELAS_POR_CURSO[tipo]));
  const todasParcelas = criarParcelasPadrao(tipo, a.parcelas);
  const parcelas = todasParcelas.slice(0, qtdAtiva);
  const totalCurso = Number(a.valor_total_curso || 0);
  const valorPadraoParcela =
    qtdAtiva > 0 && totalCurso > 0 ? Math.round((totalCurso / qtdAtiva) * 100) / 100 : 0;

  const recebido = isAlunoMensalidade(a)
    ? parcelas
        .filter((p) => p.pago)
        .reduce((acc, p) => acc + (Number(p.valor || 0) || valorPadraoParcela), 0)
    : a.situacao_pagamento === "quitado"
      ? totalCurso
      : 0;

  const pendente = a.situacao_pagamento === "quitado" ? 0 : Math.max(0, totalCurso - recebido);
  const pagasCount = parcelas.filter((p) => p.pago).length;
  const pct = parcelas.length > 0 ? Math.round((pagasCount / parcelas.length) * 100) : 0;
  const proximaAberta = parcelas.find((p) => !p.pago) || parcelas[parcelas.length - 1];
  return { tipo, parcelas, recebido, totalCurso, pendente, pagasCount, pct, valorPadraoParcela, proximaAberta };
}

function calcularStatusCobranca(a: CurPessoa): {
  estado: "normal" | TipoMensagemCobranca;
  diasAtraso: number;
  dataVencMes: string;
} {
  const now = new Date();
  const mesAtual = String(now.getMonth() + 1).padStart(2, "0");
  const anoMes = `${now.getFullYear()}-${mesAtual}`;
  const diaVenc = Number(a.dia_vencimento || 0);
  const dataVencMes = diaVenc > 0 ? `${String(diaVenc).padStart(2, "0")}/${mesAtual}` : "";

  if (!isAlunoMensalidade(a) || a.situacao_pagamento === "quitado" || !diaVenc) {
    return { estado: "normal", diasAtraso: 0, dataVencMes };
  }

  // Se já existe parcela paga neste mês atual, não sinaliza cobrança pendente no mês
  const r = calcularResumoAluno(a);
  const pagouNoMes = r.parcelas.some((p) => p.pago && p.data?.startsWith(anoMes));
  if (pagouNoMes) {
    return { estado: "normal", diasAtraso: 0, dataVencMes };
  }

  const diaHoje = now.getDate();
  const diff = diaVenc - diaHoje;
  if (diff === 1) return { estado: "amanha", diasAtraso: 0, dataVencMes };
  if (diff === 0) return { estado: "hoje", diasAtraso: 0, dataVencMes };
  if (diff < 0) return { estado: "atrasado", diasAtraso: Math.abs(diff), dataVencMes };
  return { estado: "normal", diasAtraso: 0, dataVencMes };
}

function montarMensagemCobranca(aluno: CurPessoa, tipoMsg: TipoMensagemCobranca): string {
  const r = calcularResumoAluno(aluno);
  const cob = calcularStatusCobranca(aluno);
  const primeiroNome = (aluno.nome || "Aluno").trim().split(/\s+/)[0];
  const curso = TIPO_CURSO_LABEL[r.tipo];
  const numParc = r.proximaAberta ? `${r.proximaAberta.numero}ª` : "";
  const valNum = Number(r.proximaAberta?.valor || 0) || r.valorPadraoParcela;
  const valTxt = valNum > 0 ? ` (${moeda(valNum)})` : "";
  const dataTxt = cob.dataVencMes ? `dia ${cob.dataVencMes}` : `dia ${aluno.dia_vencimento || "de vencimento"}`;

  if (tipoMsg === "amanha") {
    return `Olá, ${primeiroNome}! Passando para lembrar que amanhã (${dataTxt}) vence a ${numParc} mensalidade do seu curso de ${curso} na ANRC${valTxt}. O pagamento pode ser feito via PIX. Qualquer dúvida estamos à disposição!`;
  }
  if (tipoMsg === "hoje") {
    return `Olá, ${primeiroNome}! Hoje (${dataTxt}) é o vencimento da ${numParc} mensalidade do seu curso de ${curso} na ANRC${valTxt}. Assim que efetuar o PIX, por favor nos envie o comprovante por aqui para darmos baixa. Obrigado!`;
  }
  return `Olá, ${primeiroNome}! Identificamos que a ${numParc} mensalidade do seu curso de ${curso} na ANRC (venc. ${dataTxt}${valTxt}) ainda consta em aberto. Caso já tenha efetuado o pagamento via PIX, por favor nos encaminhe o comprovante; se precisar de ajuda para regularizar, estamos à disposição!`;
}

function formatarWhatsAppBr(telefone?: string): string | null {
  const digits = String(telefone || "").replace(/\D/g, "");
  if (digits.length < 10) return null;
  return digits.startsWith("55") ? digits : `55${digits}`;
}

function CursosPagamentosPage() {
  const { perfil } = useAuthContext();
  const { items, loading, salvar } = useRealtimeCollection<CurPessoa>("cur_pessoas");
  const turmas = useRealtimeCollection<CurTurma>("cur_turmas");

  const [abaModo, setAbaModo] = useState<"mensalidades" | "outros">("mensalidades");
  const [cursoFiltro, setCursoFiltro] = useState<"todos" | TipoCursoAnrc>("todos");
  const [turmaFiltro, setTurmaFiltro] = useState("todas");
  const [situacaoFiltro, setSituacaoFiltro] = useState<"todos" | "pendente" | "quitado">("todos");
  const [cobrancaFiltro, setCobrancaFiltro] = useState<"todos" | TipoMensagemCobranca>("todos");
  const [vencFiltro, setVencFiltro] = useState<"todos" | "05" | "10" | "15">("todos");
  const [busca, setBusca] = useState("");
  const [atualizandoParcelaKey, setAtualizandoParcelaKey] = useState<string | null>(null);

  // Modal de edição detalhada das parcelas
  const [alunoEdit, setAlunoEdit] = useState<CurPessoa | null>(null);
  const [parcelasEdit, setParcelasEdit] = useState<CurParcela[]>([]);
  const [situacaoEdit, setSituacaoEdit] = useState<"pendente" | "quitado">("pendente");
  const [anotacoesEdit, setAnotacoesEdit] = useState("");
  const [salvando, setSalvando] = useState(false);

  // Modal de mensagem pronta (1 dia antes / no dia / em atraso)
  const [alunoMsg, setAlunoMsg] = useState<CurPessoa | null>(null);
  const [tipoMsgAtivo, setTipoMsgAtivo] = useState<TipoMensagemCobranca>("hoje");
  const [textoMsg, setTextoMsg] = useState("");

  const alunos = useMemo(() => items.filter((p) => p.papel === "aluno"), [items]);
  const alunosMensalidade = useMemo(() => alunos.filter(isAlunoMensalidade), [alunos]);
  const alunosOutros = useMemo(() => alunos.filter((a) => !isAlunoMensalidade(a)), [alunos]);

  const baseLista = abaModo === "mensalidades" ? alunosMensalidade : alunosOutros;

  const contadoresCobranca = useMemo(() => {
    let amanha = 0;
    let hojeCount = 0;
    let atrasado = 0;
    for (const a of alunosMensalidade) {
      const c = calcularStatusCobranca(a);
      if (c.estado === "amanha") amanha++;
      else if (c.estado === "hoje") hojeCount++;
      else if (c.estado === "atrasado") atrasado++;
    }
    return { amanha, hoje: hojeCount, atrasado };
  }, [alunosMensalidade]);

  const contadoresCurso = useMemo(() => {
    let socorrista = 0;
    let bombeiro = 0;
    let reciclagem = 0;
    for (const a of baseLista) {
      const t = a.tipo_curso || "socorrista_aph";
      if (t === "bombeiro_civil") bombeiro++;
      else if (t === "reciclagem_aph") reciclagem++;
      else socorrista++;
    }
    return { todos: baseLista.length, socorrista, bombeiro, reciclagem };
  }, [baseLista]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return baseLista.filter((a) => {
      const tipo = a.tipo_curso || "socorrista_aph";
      if (cursoFiltro !== "todos" && tipo !== cursoFiltro) return false;
      if (turmaFiltro !== "todas" && a.turma_id !== turmaFiltro && a.turma_nome !== turmaFiltro) {
        return false;
      }
      const sit = a.situacao_pagamento || "pendente";
      if (situacaoFiltro !== "todos" && sit !== situacaoFiltro) return false;
      if (abaModo === "mensalidades") {
        if (vencFiltro !== "todos" && a.dia_vencimento !== vencFiltro) return false;
        if (cobrancaFiltro !== "todos" && calcularStatusCobranca(a).estado !== cobrancaFiltro) {
          return false;
        }
      }
      if (!q) return true;
      return `${a.nome} ${a.cpf} ${a.turma_nome} ${a.telefone}`.toLowerCase().includes(q);
    });
  }, [baseLista, cursoFiltro, turmaFiltro, situacaoFiltro, cobrancaFiltro, vencFiltro, abaModo, busca]);

  const kpis = useMemo(() => {
    let totalRecebido = 0;
    let totalPendente = 0;
    let quitados = 0;
    let pendentes = 0;
    for (const a of filtrados) {
      const r = calcularResumoAluno(a);
      totalRecebido += r.recebido;
      totalPendente += r.pendente;
      if (a.situacao_pagamento === "quitado") quitados++;
      else pendentes++;
    }
    return { totalRecebido, totalPendente, quitados, pendentes };
  }, [filtrados]);

  const abrirModalMensagem = (aluno: CurPessoa) => {
    const cob = calcularStatusCobranca(aluno);
    const inicial: TipoMensagemCobranca = cob.estado === "normal" ? "hoje" : cob.estado;
    setAlunoMsg(aluno);
    setTipoMsgAtivo(inicial);
    setTextoMsg(montarMensagemCobranca(aluno, inicial));
  };

  const trocarModeloMensagem = (novoTipo: TipoMensagemCobranca) => {
    if (!alunoMsg) return;
    setTipoMsgAtivo(novoTipo);
    setTextoMsg(montarMensagemCobranca(alunoMsg, novoTipo));
  };

  // Baixa rápida em 1 clique direto no botão da parcela
  const alternarParcelaRapida = async (aluno: CurPessoa, numeroParcela: number) => {
    const key = `${aluno.id}-${numeroParcela}`;
    setAtualizandoParcelaKey(key);
    try {
      const r = calcularResumoAluno(aluno);
      const tipo = aluno.tipo_curso || "socorrista_aph";
      const todas = criarParcelasPadrao(tipo, aluno.parcelas);
      const atualizadas = todas.map((p) => {
        if (p.numero !== numeroParcela) return p;
        const novoPago = !p.pago;
        return {
          ...p,
          pago: novoPago,
          valor: novoPago ? p.valor || r.valorPadraoParcela : p.valor,
          data: novoPago ? p.data || hoje() : "",
          recebido_por: novoPago ? p.recebido_por || perfil?.nome || "Financeiro" : "",
        };
      });
      const ativas = atualizadas.slice(0, r.parcelas.length);
      const todasPagas = ativas.every((p) => p.pago);
      await salvar({
        ...aluno,
        parcelas: atualizadas,
        situacao_pagamento: todasPagas ? "quitado" : "pendente",
      });
      const alvo = atualizadas.find((p) => p.numero === numeroParcela);
      toast.success(
        alvo?.pago
          ? `${numeroParcela}ª mensalidade de ${aluno.nome} marcada como PAGA${todasPagas ? " · Aluno QUITADO!" : "!"}`
          : `${numeroParcela}ª mensalidade de ${aluno.nome} reaberta.`,
      );
    } catch {
      toast.error("Erro ao atualizar parcela.");
    } finally {
      setAtualizandoParcelaKey(null);
    }
  };

  const abrirParcelas = (a: CurPessoa) => {
    const r = calcularResumoAluno(a);
    setAlunoEdit(a);
    setParcelasEdit(r.parcelas);
    setSituacaoEdit(a.situacao_pagamento || "pendente");
    setAnotacoesEdit(a.anotacoes_financeiro || "");
  };

  const salvarParcelas = async () => {
    if (!alunoEdit) return;
    setSalvando(true);
    try {
      const todasPagas = parcelasEdit.length > 0 && parcelasEdit.every((p) => p.pago);
      await salvar({
        ...alunoEdit,
        parcelas: parcelasEdit,
        situacao_pagamento: todasPagas ? "quitado" : situacaoEdit,
        anotacoes_financeiro: anotacoesEdit.trim(),
      });
      toast.success(`Pagamentos de ${alunoEdit.nome} atualizados em tempo real!`);
      setAlunoEdit(null);
    } catch {
      toast.error("Erro ao salvar pagamentos.");
    } finally {
      setSalvando(false);
    }
  };

  const exportCols = useMemo(
    () => [
      { header: "Aluno", accessor: (a: CurPessoa) => a.nome },
      { header: "Curso", accessor: (a: CurPessoa) => TIPO_CURSO_LABEL[a.tipo_curso || "socorrista_aph"] },
      { header: "Turma", accessor: (a: CurPessoa) => a.turma_nome || "—" },
      { header: "Forma", accessor: (a: CurPessoa) => FORMA_LABEL[a.forma_pagamento || ""] || "—" },
      { header: "Dia Venc.", accessor: (a: CurPessoa) => a.dia_vencimento || "—" },
      { header: "Total Curso", accessor: (a: CurPessoa) => moeda(Number(a.valor_total_curso || 0)) },
      { header: "Recebido", accessor: (a: CurPessoa) => moeda(calcularResumoAluno(a).recebido) },
      { header: "Pendente", accessor: (a: CurPessoa) => moeda(calcularResumoAluno(a).pendente) },
      { header: "Situação", accessor: (a: CurPessoa) => (a.situacao_pagamento === "quitado" ? "Quitado" : "Pendente") },
    ],
    [],
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <Receipt className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Controle de Pagamentos · Cursos ANRC
            </h1>
            <p className="text-xs text-slate-500">
              Mensalidades parceladas, lembretes de cobrança prontos no WhatsApp e baixa rápida em tempo real
            </p>
          </div>
        </div>
        <ExportButtons
          rows={filtrados}
          cols={exportCols}
          filename={`controle-pagamentos-cursos-${hoje()}`}
          title="Controle de Pagamentos — Cursos ANRC"
        />
      </header>

      {/* Abas principais: Mensalidades (Parcelado) vs Pagamento Único */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAbaModo("mensalidades")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              abaModo === "mensalidades"
                ? "bg-[#0F2747] text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-[#C8A96A]"
            }`}
          >
            Mensalidades (Parcelado) ({alunosMensalidade.length})
          </button>
          <button
            type="button"
            onClick={() => setAbaModo("outros")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              abaModo === "outros"
                ? "bg-[#0F2747] text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-[#C8A96A]"
            }`}
          >
            Pagamento Único (À vista / Cartão) ({alunosOutros.length})
          </button>
        </div>

        {/* Atalhos de lembrete / cobrança do dia */}
        {abaModo === "mensalidades" && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setCobrancaFiltro(cobrancaFiltro === "amanha" ? "todos" : "amanha")}
              className={`rounded-full border px-3 py-1 font-bold transition ${
                cobrancaFiltro === "amanha"
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
              }`}
            >
              Vence amanhã ({contadoresCobranca.amanha})
            </button>
            <button
              type="button"
              onClick={() => setCobrancaFiltro(cobrancaFiltro === "hoje" ? "todos" : "hoje")}
              className={`rounded-full border px-3 py-1 font-bold transition ${
                cobrancaFiltro === "hoje"
                  ? "border-amber-600 bg-amber-600 text-white"
                  : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              Vence hoje ({contadoresCobranca.hoje})
            </button>
            <button
              type="button"
              onClick={() => setCobrancaFiltro(cobrancaFiltro === "atrasado" ? "todos" : "atrasado")}
              className={`rounded-full border px-3 py-1 font-bold transition ${
                cobrancaFiltro === "atrasado"
                  ? "border-rose-600 bg-rose-600 text-white"
                  : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
              }`}
            >
              Em atraso ({contadoresCobranca.atrasado})
            </button>
          </div>
        )}
      </div>

      {/* Separação pelos 3 cursos */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {(
          [
            { k: "todos", label: "Todos os Cursos", count: contadoresCurso.todos, desc: "Visão consolidada" },
            { k: "socorrista_aph", label: "Socorrista APH", count: contadoresCurso.socorrista, desc: "Alunos matriculados" },
            { k: "bombeiro_civil", label: "Bombeiro Civil", count: contadoresCurso.bombeiro, desc: "Alunos matriculados" },
            { k: "reciclagem_aph", label: "Reciclagem APH", count: contadoresCurso.reciclagem, desc: "Alunos matriculados" },
          ] as const
        ).map((tab) => {
          const ativa = cursoFiltro === tab.k;
          return (
            <button
              key={tab.k}
              type="button"
              onClick={() => setCursoFiltro(tab.k)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                ativa
                  ? "border-[#0F2747] bg-[#0F2747] text-white shadow-sm"
                  : "border-slate-200 bg-white hover:border-[#C8A96A]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${ativa ? "text-[#D6B776]" : "text-[#0F2747]"}`}>
                  {tab.label}
                </span>
                <span className={`text-lg font-extrabold ${ativa ? "text-white" : "text-[#0F2747]"}`}>
                  {tab.count}
                </span>
              </div>
              <p className={`mt-0.5 text-[10.5px] ${ativa ? "text-white/70" : "text-slate-400"}`}>
                {tab.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* 4 KPIs em tempo real */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <Wallet className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Recebido</p>
            <p className="text-lg font-extrabold text-emerald-700">{moeda(kpis.totalRecebido)}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600">
            <Clock className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Pendente</p>
            <p className="text-lg font-extrabold text-amber-700">{moeda(kpis.totalPendente)}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Alunos Quitados</p>
            <p className="text-xl font-extrabold text-[#0F2747]">{kpis.quitados}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-600">
            <Receipt className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Alunos Pendentes</p>
            <p className="text-xl font-extrabold text-rose-700">{kpis.pendentes}</p>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar aluno por nome, CPF ou turma..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A] focus:bg-white"
          />
        </div>
        {turmas.items.length > 0 && (
          <div className="w-44">
            <Select value={turmaFiltro} onChange={(e) => setTurmaFiltro(e.target.value)}>
              <option value="todas">Turma: Todas</option>
              {turmas.items.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome || t.codigo}
                </option>
              ))}
            </Select>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              ["todos", "Todos"],
              ["pendente", "Pendentes"],
              ["quitado", "Quitados"],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setSituacaoFiltro(k)}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                situacaoFiltro === k
                  ? "bg-[#0F2747] text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        {abaModo === "mensalidades" && (
          <div className="w-36">
            <Select
              value={vencFiltro}
              onChange={(e) => setVencFiltro(e.target.value as typeof vencFiltro)}
            >
              <option value="todos">Venc.: Todos</option>
              <option value="05">Dia 05</option>
              <option value="10">Dia 10</option>
              <option value="15">Dia 15</option>
            </Select>
          </div>
        )}
      </div>

      {/* Painel de Controle de Mensalidades / Comprovantes */}
      <div className="space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
            Carregando controle de pagamentos...
          </div>
        ) : filtrados.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
            {abaModo === "mensalidades"
              ? "Nenhum aluno em Mensalidade (Parcelado) neste filtro."
              : "Nenhum aluno em Pagamento Único neste filtro."}
          </div>
        ) : (
          filtrados.map((a) => {
            const r = calcularResumoAluno(a);
            const cob = calcularStatusCobranca(a);
            const quitado = a.situacao_pagamento === "quitado";
            const mensalidade = isAlunoMensalidade(a);
            return (
              <div
                key={a.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs hover:border-[#C8A96A]/70"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-[230px] flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#0F2747]">{a.nome}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${BADGE_CURSO[r.tipo]}`}
                      >
                        {TIPO_CURSO_LABEL[r.tipo]}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          quitado ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {quitado ? "Quitado" : "Pendente"}
                      </span>
                      {cob.estado === "amanha" && (
                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                          Vence amanhã
                        </span>
                      )}
                      {cob.estado === "hoje" && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          Vence hoje
                        </span>
                      )}
                      {cob.estado === "atrasado" && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          Em atraso ({cob.diasAtraso}d)
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {a.turma_nome ? `Turma: ${a.turma_nome} · ` : ""}
                      <strong>{FORMA_LABEL[a.forma_pagamento || ""] || "Não definida"}</strong>
                      {mensalidade && a.dia_vencimento ? ` · Vencimento todo dia ${a.dia_vencimento}` : ""}
                      {a.telefone ? ` · ${a.telefone}` : ""}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="text-right text-xs">
                      <div className="text-[10.5px] text-slate-400">
                        {mensalidade ? `Recebido / Total (${r.pagasCount}/${r.parcelas.length})` : "Valor do Curso"}
                      </div>
                      <div className="font-mono text-sm font-extrabold text-[#0F2747]">
                        <span className="text-emerald-700">{moeda(r.recebido)}</span>
                        <span className="text-slate-300"> / </span>
                        <span>{moeda(r.totalCurso)}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {mensalidade && !quitado && (
                        <button
                          type="button"
                          onClick={() => abrirModalMensagem(a)}
                          className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Cobrar / Lembrete
                        </button>
                      )}
                      {mensalidade ? (
                        <button
                          type="button"
                          onClick={() => abrirParcelas(a)}
                          className="rounded-xl bg-[#0F2747] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#16345C]"
                        >
                          Detalhar parcelas
                        </button>
                      ) : (
                        a.anexo_pagamento_url && (
                          <a
                            href={a.anexo_pagamento_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Ver comprovante
                          </a>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => void gerarPdfFichaAlunoAnrc(a)}
                        title="Baixar PDF da Ficha + Pagamentos + Contrato"
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#B8924A]" />
                        PDF
                      </button>
                    </div>
                  </div>
                </div>

                {/* Painel visual de controle de mensalidades */}
                {mensalidade && (
                  <div className="mt-3 border-t border-slate-100 pt-3 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-600">
                        Progresso de quitação: {r.pagasCount} de {r.parcelas.length} mensalidades pagas ({r.pct}%)
                      </span>
                      <span className="text-slate-400">Clique na parcela para dar baixa rápida</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${r.pct}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {r.parcelas.map((p) => {
                        const busy = atualizandoParcelaKey === `${a.id}-${p.numero}`;
                        return (
                          <button
                            key={p.numero}
                            type="button"
                            disabled={busy}
                            onClick={() => void alternarParcelaRapida(a, p.numero)}
                            title={
                              p.pago
                                ? `Paga em ${p.data ? p.data.split("-").reverse().join("/") : "—"} (${p.recebido_por || "—"}) · Clique para reabrir`
                                : `Clique para dar baixa na ${p.numero}ª mensalidade`
                            }
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                              p.pago
                                ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                : "border-amber-200 bg-amber-50/60 text-amber-800 hover:bg-amber-100"
                            }`}
                          >
                            {p.numero}ª {p.pago ? "✓ Paga" : "· Em aberto"}
                            {p.valor > 0 && (
                              <span className="font-mono text-[10px] opacity-80">
                                ({moeda(p.valor)})
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal Mensagem Pronta de Lembrete / Cobrança (1 dia antes, no dia, em atraso) */}
      {alunoMsg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-[2px]"
          onClick={() => setAlunoMsg(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#0F2747] px-5 py-4 text-white">
              <div>
                <h2 className="text-sm font-bold">Mensagem de Lembrete / Cobrança</h2>
                <p className="text-[11px] text-white/75">
                  {alunoMsg.nome} · {alunoMsg.telefone || "Sem WhatsApp cadastrado"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlunoMsg(null)}
                className="rounded-lg p-1 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5 text-xs">
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { k: "amanha", l: "1 dia antes", cor: "border-blue-300 bg-blue-50 text-blue-800" },
                    { k: "hoje", l: "No dia", cor: "border-amber-300 bg-amber-50 text-amber-800" },
                    { k: "atrasado", l: "Em atraso", cor: "border-rose-300 bg-rose-50 text-rose-800" },
                  ] as { k: TipoMensagemCobranca; l: string; cor: string }[]
                ).map((m) => (
                  <button
                    key={m.k}
                    type="button"
                    onClick={() => trocarModeloMensagem(m.k)}
                    className={`rounded-xl border px-3 py-2 text-center font-bold transition ${
                      tipoMsgAtivo === m.k
                        ? `${m.cor} ring-2 ring-[#0F2747]/20`
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {m.l}
                  </button>
                ))}
              </div>

              <Field label="Mensagem pronta (você pode ajustar antes de enviar)">
                <textarea
                  rows={5}
                  value={textoMsg}
                  onChange={(e) => setTextoMsg(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed text-[#0F2747] outline-none focus:border-[#C8A96A]"
                />
              </Field>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    void navigator.clipboard.writeText(textoMsg);
                    toast.success("Mensagem copiada!");
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copiar texto
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    const num = formatarWhatsAppBr(alunoMsg.telefone);
                    const encoded = encodeURIComponent(textoMsg);
                    const url = num
                      ? `https://wa.me/${num}?text=${encoded}`
                      : `https://wa.me/?text=${encoded}`;
                    window.open(url, "_blank", "noopener,noreferrer");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  Abrir no WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Edição Detalhada de Parcelas */}
      {alunoEdit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-[2px]"
          onClick={() => setAlunoEdit(null)}
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#0F2747] px-5 py-4 text-white">
              <div>
                <h2 className="text-sm font-bold">
                  Controle de Mensalidades · {alunoEdit.nome}
                </h2>
                <p className="text-[11px] text-white/75">
                  {TIPO_CURSO_LABEL[alunoEdit.tipo_curso || "socorrista_aph"]} · Venc. todo dia{" "}
                  {alunoEdit.dia_vencimento || "—"} · Valor do curso:{" "}
                  {moeda(Number(alunoEdit.valor_total_curso || 0))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlunoEdit(null)}
                className="rounded-lg p-1 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Parcela</th>
                      <th className="px-3 py-2">Valor (R$)</th>
                      <th className="px-3 py-2">Data do Pagamento</th>
                      <th className="px-3 py-2">Recebido por</th>
                      <th className="px-3 py-2 text-center">Pago</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parcelasEdit.map((p, idx) => (
                      <tr key={p.numero} className={p.pago ? "bg-emerald-50/50" : ""}>
                        <td className="px-3 py-2 font-bold text-[#0F2747]">{p.numero}ª</td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            step="0.01"
                            value={p.valor || ""}
                            onChange={(e) =>
                              setParcelasEdit((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, valor: Number(e.target.value) || 0 } : x,
                                ),
                              )
                            }
                            placeholder="0,00"
                            className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="date"
                            value={p.data}
                            onChange={(e) =>
                              setParcelasEdit((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, data: e.target.value } : x)),
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            value={p.recebido_por}
                            onChange={(e) =>
                              setParcelasEdit((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, recebido_por: e.target.value } : x,
                                ),
                              )
                            }
                            placeholder={perfil?.nome || "Responsável"}
                            className="w-40 rounded-lg border border-slate-200 bg-white px-2 py-1"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={p.pago}
                            onChange={(e) => {
                              const marcado = e.target.checked;
                              setParcelasEdit((prev) =>
                                prev.map((x, i) =>
                                  i === idx
                                    ? {
                                        ...x,
                                        pago: marcado,
                                        data: marcado && !x.data ? hoje() : x.data,
                                        recebido_por:
                                          marcado && !x.recebido_por
                                            ? perfil?.nome || "Financeiro"
                                            : x.recebido_por,
                                      }
                                    : x,
                                ),
                              );
                            }}
                            className="h-4 w-4 accent-emerald-600"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Situação Geral do Aluno">
                  <Select
                    value={situacaoEdit}
                    onChange={(e) => setSituacaoEdit(e.target.value as "pendente" | "quitado")}
                  >
                    <option value="pendente">Pendente</option>
                    <option value="quitado">Quitado</option>
                  </Select>
                </Field>
              </div>

              <Field label="Anotações do Financeiro">
                <textarea
                  rows={3}
                  value={anotacoesEdit}
                  onChange={(e) => setAnotacoesEdit(e.target.value)}
                  placeholder="Observações que sairão na Página 2 do PDF..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#C8A96A]"
                />
              </Field>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <Button variant="ghost" onClick={() => setAlunoEdit(null)}>
                Cancelar
              </Button>
              <Button onClick={() => void salvarParcelas()} disabled={salvando}>
                {salvando ? "Salvando..." : "Salvar pagamentos"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
