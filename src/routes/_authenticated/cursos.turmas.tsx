import { useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { deleteObject, getDownloadURL, ref as storageRef, uploadBytes } from "firebase/storage";
import { firebaseStorage } from "@/integrations/firebase/client";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { ExportButtons } from "@/components/export-buttons";
import { hoje } from "@/components/financeiro/fin-shared-utils";
import {
  TIPO_CURSO_LABEL,
  useRealtimeCollection,
  type CurCronogramaAula,
  type CurFrequencia,
  type CurPessoa,
  type CurTurma,
  type StatusPresenca,
  type TipoCursoAnrc,
} from "@/lib/corp-store";

export const Route = createFileRoute("/_authenticated/cursos/turmas")({
  component: CursosTurmasPage,
});

const fmtData = (d?: string) => (d ? d.split("-").reverse().join("/") : "—");

const BADGE_CURSO: Record<TipoCursoAnrc, string> = {
  socorrista_aph: "bg-emerald-50 text-emerald-700 border-emerald-200",
  bombeiro_civil: "bg-rose-50 text-rose-700 border-rose-200",
  reciclagem_aph: "bg-blue-50 text-blue-700 border-blue-200",
};

const STATUS_TURMA_LABEL: Record<CurTurma["status"], string> = {
  aberta: "Aberta para matrícula",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

const STATUS_TURMA_COR: Record<CurTurma["status"], string> = {
  aberta: "bg-emerald-100 text-emerald-800 border-emerald-200",
  em_andamento: "bg-amber-100 text-amber-800 border-amber-200",
  concluida: "bg-slate-100 text-slate-700 border-slate-200",
  cancelada: "bg-rose-100 text-rose-700 border-rose-200",
};

const MESES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function corFrequencia(pct: number | null): { pill: string; barra: string } {
  if (pct === null) {
    return { pill: "bg-slate-100 text-slate-500", barra: "bg-slate-300" };
  }
  if (pct >= 80) {
    return { pill: "bg-emerald-100 text-emerald-800", barra: "bg-emerald-500" };
  }
  if (pct >= 60) {
    return { pill: "bg-amber-100 text-amber-800", barra: "bg-amber-500" };
  }
  return { pill: "bg-rose-100 text-rose-700", barra: "bg-rose-500" };
}

function ehImagemNome(nome?: string, url?: string): boolean {
  const s = `${nome || ""} ${url || ""}`.toLowerCase();
  return /\.(png|jpe?g|webp|gif|bmp)(\?|$)/i.test(s);
}

function CursosTurmasPage() {
  const turmas = useRealtimeCollection<CurTurma>("cur_turmas");
  const pessoas = useRealtimeCollection<CurPessoa>("cur_pessoas");
  const frequencias = useRealtimeCollection<CurFrequencia>("cur_frequencias");

  const [filtroCurso, setFiltroCurso] = useState<"todos" | TipoCursoAnrc>("todos");

  // Modal Nova / Editar Turma
  const [aberto, setAberto] = useState(false);
  const [turmaEditId, setTurmaEditId] = useState<string | undefined>(undefined);
  const [turmaEditCreatedAt, setTurmaEditCreatedAt] = useState<string | undefined>(undefined);
  const [turmaEditCronograma, setTurmaEditCronograma] = useState<CurCronogramaAula[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [f, setF] = useState<Omit<CurTurma, "id" | "created_at" | "updated_at">>({
    codigo: "",
    nome: "",
    tipo_curso: "socorrista_aph",
    curso_id: "socorrista_aph",
    curso_nome: TIPO_CURSO_LABEL.socorrista_aph,
    instrutor: "",
    local: "",
    horario: "",
    observacoes: "",
    data_inicio: hoje(),
    data_fim: "",
    vagas: 25,
    inscritos: 0,
    status: "aberta",
  });

  // Modal Cronograma / Calendário da Turma
  const [turmaCronoId, setTurmaCronoId] = useState<string | null>(null);
  const [calAno, setCalAno] = useState(() => new Date().getFullYear());
  const [calMes, setCalMes] = useState(() => new Date().getMonth());
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(null);
  const [aulaEditId, setAulaEditId] = useState<string | null>(null);
  const [aulaForm, setAulaForm] = useState<{
    data: string;
    horario: string;
    tema: string;
    responsavel: string;
    observacoes: string;
    imagem_url: string;
    imagem_nome: string;
    imagem_path: string;
  }>({
    data: hoje(),
    horario: "08:00 às 17:00",
    tema: "",
    responsavel: "",
    observacoes: "",
    imagem_url: "",
    imagem_nome: "",
    imagem_path: "",
  });
  const [arquivoAula, setArquivoAula] = useState<File | null>(null);
  const [salvandoAula, setSalvandoAula] = useState(false);
  const aulaFileRef = useRef<HTMLInputElement | null>(null);

  // Modal Chamada / Frequência por turma
  const [turmaFreq, setTurmaFreq] = useState<CurTurma | null>(null);
  const [freqIdEdit, setFreqIdEdit] = useState<string | undefined>(undefined);
  const [freqCreatedAt, setFreqCreatedAt] = useState<string | undefined>(undefined);
  const [dataAula, setDataAula] = useState(hoje());
  const [temaAula, setTemaAula] = useState("");
  const [registrosDia, setRegistrosDia] = useState<Record<string, StatusPresenca>>({});
  const [salvandoFreq, setSalvandoFreq] = useState(false);

  const instrutoresCadastrados = useMemo(
    () =>
      pessoas.items
        .filter((p) => p.papel === "instrutor" && p.ativo !== false)
        .map((p) => p.nome)
        .sort((a, b) => a.localeCompare(b, "pt-BR")),
    [pessoas.items],
  );

  const alunosDaTurma = (t: CurTurma): CurPessoa[] => {
    const rotulo = t.nome || t.codigo;
    return pessoas.items
      .filter(
        (p) =>
          p.papel === "aluno" &&
          (p.turma_id === t.id || (rotulo && p.turma_nome === rotulo)),
      )
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
  };

  const aulasDaTurma = (turmaId: string): CurFrequencia[] =>
    frequencias.items
      .filter((fr) => fr.turma_id === turmaId)
      .sort((a, b) => b.data.localeCompare(a.data));

  const turmasFiltradas = useMemo(() => {
    return turmas.items.filter((t) => {
      if (filtroCurso === "todos") return true;
      return (t.tipo_curso || "socorrista_aph") === filtroCurso;
    });
  }, [turmas.items, filtroCurso]);

  const kpis = useMemo(() => {
    const abertas = turmas.items.filter((t) => t.status === "aberta" || t.status === "em_andamento").length;
    const totalAlunos = turmas.items.reduce(
      (s, t) => s + Math.max(alunosDaTurma(t).length, Number(t.inscritos || 0)),
      0,
    );
    const totalCrono = turmas.items.reduce((s, t) => s + (t.cronograma?.length || 0), 0);
    return { total: turmas.items.length, abertas, totalAlunos, totalCrono };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turmas.items, pessoas.items]);

  // ── Nova / Editar Turma ──
  const abrirNovaTurma = () => {
    setTurmaEditId(undefined);
    setTurmaEditCreatedAt(undefined);
    setTurmaEditCronograma([]);
    setF({
      codigo: `TUR-${new Date().getFullYear()}-${String(turmas.items.length + 1).padStart(3, "0")}`,
      nome: "",
      tipo_curso: "socorrista_aph",
      curso_id: "socorrista_aph",
      curso_nome: TIPO_CURSO_LABEL.socorrista_aph,
      instrutor: "",
      local: "",
      horario: "",
      observacoes: "",
      data_inicio: hoje(),
      data_fim: "",
      vagas: 25,
      inscritos: 0,
      status: "aberta",
    });
    setAberto(true);
  };

  const abrirEditarTurma = (t: CurTurma) => {
    setTurmaEditId(t.id);
    setTurmaEditCreatedAt(t.created_at);
    setTurmaEditCronograma(t.cronograma || []);
    setF({
      codigo: t.codigo || "",
      nome: t.nome || t.codigo || "",
      tipo_curso: t.tipo_curso || "socorrista_aph",
      curso_id: t.curso_id || t.tipo_curso || "socorrista_aph",
      curso_nome: t.curso_nome || TIPO_CURSO_LABEL[t.tipo_curso || "socorrista_aph"],
      instrutor: t.instrutor || "",
      local: t.local || "",
      horario: t.horario || "",
      observacoes: t.observacoes || "",
      data_inicio: t.data_inicio || "",
      data_fim: t.data_fim || "",
      vagas: Number(t.vagas || 25),
      inscritos: Number(t.inscritos || 0),
      status: t.status || "aberta",
    });
    setAberto(true);
  };

  const aoSalvarTurma = async (e: React.FormEvent) => {
    e.preventDefault();
    const nomeLimpo = (f.nome || "").trim();
    if (!nomeLimpo) {
      toast.error("Informe o nome da turma (ele aparecerá na matrícula dos alunos).");
      return;
    }
    setSalvando(true);
    try {
      const tipo = f.tipo_curso || "socorrista_aph";
      await turmas.salvar({
        ...f,
        id: turmaEditId,
        created_at: turmaEditCreatedAt,
        nome: nomeLimpo,
        tipo_curso: tipo,
        curso_id: tipo,
        curso_nome: TIPO_CURSO_LABEL[tipo],
        local: (f.local || "").trim(),
        horario: (f.horario || "").trim(),
        observacoes: (f.observacoes || "").trim(),
        cronograma: turmaEditCronograma,
      });
      toast.success(
        turmaEditId
          ? `Turma "${nomeLimpo}" atualizada em tempo real!`
          : `Turma "${nomeLimpo}" criada e já disponível na matrícula!`,
      );
      setAberto(false);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao salvar turma.");
    } finally {
      setSalvando(false);
    }
  };

  // ── Cronograma / Calendário da Turma ──
  const turmaCrono = useMemo(
    () => (turmaCronoId ? turmas.items.find((x) => x.id === turmaCronoId) || null : null),
    [turmaCronoId, turmas.items],
  );

  const cronogramaOrdenado = useMemo(() => {
    const lista = [...(turmaCrono?.cronograma || [])];
    return lista.sort((a, b) => a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario));
  }, [turmaCrono]);

  const aulasPorData = useMemo(() => {
    const m = new Map<string, CurCronogramaAula[]>();
    for (const a of cronogramaOrdenado) {
      const arr = m.get(a.data) || [];
      arr.push(a);
      m.set(a.data, arr);
    }
    return m;
  }, [cronogramaOrdenado]);

  const abrirCronograma = (t: CurTurma) => {
    setTurmaCronoId(t.id);
    const refData = t.data_inicio || hoje();
    const [ano, mes] = refData.split("-").map(Number);
    setCalAno(ano || new Date().getFullYear());
    setCalMes((mes ? mes - 1 : new Date().getMonth()));
    setDiaSelecionado(null);
    setAulaEditId(null);
    setArquivoAula(null);
    setAulaForm({
      data: refData,
      horario: t.horario || "08:00 às 17:00",
      tema: "",
      responsavel: t.instrutor || "",
      observacoes: "",
      imagem_url: "",
      imagem_nome: "",
      imagem_path: "",
    });
  };

  const limparFormAula = (dataBase?: string) => {
    setAulaEditId(null);
    setArquivoAula(null);
    if (aulaFileRef.current) aulaFileRef.current.value = "";
    setAulaForm({
      data: dataBase || diaSelecionado || hoje(),
      horario: turmaCrono?.horario || "08:00 às 17:00",
      tema: "",
      responsavel: turmaCrono?.instrutor || "",
      observacoes: "",
      imagem_url: "",
      imagem_nome: "",
      imagem_path: "",
    });
  };

  const editarAulaCrono = (a: CurCronogramaAula) => {
    setAulaEditId(a.id);
    setArquivoAula(null);
    if (aulaFileRef.current) aulaFileRef.current.value = "";
    setAulaForm({
      data: a.data,
      horario: a.horario || "",
      tema: a.tema || "",
      responsavel: a.responsavel || "",
      observacoes: a.observacoes || "",
      imagem_url: a.imagem_url || "",
      imagem_nome: a.imagem_nome || "",
      imagem_path: a.imagem_path || "",
    });
  };

  const salvarAulaCrono = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!turmaCrono) return;
    if (!aulaForm.data || !aulaForm.tema.trim()) {
      toast.error("Informe a data e o tema da aula.");
      return;
    }

    setSalvandoAula(true);
    try {
      let imagem_url = aulaForm.imagem_url;
      let imagem_nome = aulaForm.imagem_nome;
      let imagem_path = aulaForm.imagem_path;

      if (arquivoAula) {
        if (arquivoAula.size > 25 * 1024 * 1024) {
          toast.error("Arquivo muito grande. O limite é de 25 MB.");
          setSalvandoAula(false);
          return;
        }
        const safe = arquivoAula.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `adscontrol/cursos-cronograma/${turmaCrono.id}/${Date.now()}-${safe}`;
        const ref = storageRef(firebaseStorage, path);
        await uploadBytes(ref, arquivoAula, { contentType: arquivoAula.type || "application/octet-stream" });
        imagem_url = await getDownloadURL(ref);
        imagem_nome = arquivoAula.name;
        imagem_path = path;
      }

      const novaAula: CurCronogramaAula = {
        id: aulaEditId || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `aula-${Date.now()}`),
        data: aulaForm.data,
        horario: aulaForm.horario.trim(),
        tema: aulaForm.tema.trim(),
        responsavel: aulaForm.responsavel.trim(),
        observacoes: aulaForm.observacoes.trim(),
        ...(imagem_url ? { imagem_url, imagem_nome, imagem_path } : {}),
      };

      const atual = turmaCrono.cronograma || [];
      const proxLista = aulaEditId
        ? atual.map((x) => (x.id === aulaEditId ? novaAula : x))
        : [...atual, novaAula];

      const { id, created_at, updated_at: _u, ...resto } = turmaCrono;
      await turmas.salvar({
        ...resto,
        id,
        created_at,
        cronograma: proxLista,
      });

      toast.success(aulaEditId ? "Aula do cronograma atualizada!" : "Aula agendada no cronograma!");
      limparFormAula(aulaForm.data);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao salvar aula no cronograma.");
    } finally {
      setSalvandoAula(false);
    }
  };

  const removerAulaCrono = async (a: CurCronogramaAula) => {
    if (!turmaCrono) return;
    if (!window.confirm(`Remover a aula "${a.tema}" (${fmtData(a.data)}) do cronograma?`)) return;
    try {
      const proxLista = (turmaCrono.cronograma || []).filter((x) => x.id !== a.id);
      const { id, created_at, updated_at: _u, ...resto } = turmaCrono;
      await turmas.salvar({
        ...resto,
        id,
        created_at,
        cronograma: proxLista,
      });
      if (a.imagem_path) {
        void deleteObject(storageRef(firebaseStorage, a.imagem_path)).catch(() => {});
      }
      if (aulaEditId === a.id) limparFormAula();
      toast.info("Aula removida do cronograma.");
    } catch {
      toast.error("Erro ao remover aula do cronograma.");
    }
  };

  // Dias do mês atual no calendário
  const celulasCalendario = useMemo(() => {
    const primeiroDia = new Date(calAno, calMes, 1).getDay();
    const totalDias = new Date(calAno, calMes + 1, 0).getDate();
    const cells: Array<{ iso: string | null; dia: number | null }> = [];
    for (let i = 0; i < primeiroDia; i++) cells.push({ iso: null, dia: null });
    for (let d = 1; d <= totalDias; d++) {
      const iso = `${calAno}-${String(calMes + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ iso, dia: d });
    }
    return cells;
  }, [calAno, calMes]);

  const mudarMes = (delta: number) => {
    let novoMes = calMes + delta;
    let novoAno = calAno;
    if (novoMes < 0) {
      novoMes = 11;
      novoAno -= 1;
    } else if (novoMes > 11) {
      novoMes = 0;
      novoAno += 1;
    }
    setCalMes(novoMes);
    setCalAno(novoAno);
  };

  // ── Chamada / Frequência ──
  const alunosTurmaAtiva = useMemo(
    () => (turmaFreq ? alunosDaTurma(turmaFreq) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [turmaFreq, pessoas.items],
  );

  const aulasTurmaAtiva = useMemo(
    () => (turmaFreq ? aulasDaTurma(turmaFreq.id) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [turmaFreq, frequencias.items],
  );

  const statsPorAluno = useMemo(() => {
    const mapa = new Map<
      string,
      { presencas: number; faltas: number; justificadas: number; total: number; pct: number | null }
    >();
    for (const al of alunosTurmaAtiva) {
      let presencas = 0;
      let faltas = 0;
      let justificadas = 0;
      let total = 0;
      for (const aula of aulasTurmaAtiva) {
        const st = aula.registros?.[al.id];
        if (!st) continue;
        total++;
        if (st === "P") presencas++;
        else if (st === "F") faltas++;
        else if (st === "J") justificadas++;
      }
      const pct = total > 0 ? Math.round((presencas / total) * 100) : null;
      mapa.set(al.id, { presencas, faltas, justificadas, total, pct });
    }
    return mapa;
  }, [alunosTurmaAtiva, aulasTurmaAtiva]);

  const carregarChamadaDaData = (turma: CurTurma, dataAlvo: string) => {
    setDataAula(dataAlvo);
    const existente = frequencias.items.find(
      (fr) => fr.turma_id === turma.id && fr.data === dataAlvo,
    );
    if (existente) {
      setFreqIdEdit(existente.id);
      setFreqCreatedAt(existente.created_at);
      setTemaAula(existente.tema || "");
      setRegistrosDia({ ...(existente.registros || {}) });
    } else {
      setFreqIdEdit(undefined);
      setFreqCreatedAt(undefined);
      setTemaAula("");
      setRegistrosDia({});
    }
  };

  const abrirFrequenciaTurma = (t: CurTurma) => {
    setTurmaFreq(t);
    carregarChamadaDaData(t, hoje());
  };

  const marcarTodosPresentes = () => {
    const prox: Record<string, StatusPresenca> = {};
    for (const al of alunosTurmaAtiva) {
      prox[al.id] = "P";
    }
    setRegistrosDia(prox);
  };

  const salvarChamada = async () => {
    if (!turmaFreq) return;
    if (!dataAula) {
      toast.error("Informe a data da aula.");
      return;
    }
    if (Object.keys(registrosDia).length === 0) {
      toast.error("Marque ao menos um aluno (P, F ou J) antes de salvar.");
      return;
    }
    setSalvandoFreq(true);
    try {
      await frequencias.salvar({
        id: freqIdEdit,
        created_at: freqCreatedAt,
        turma_id: turmaFreq.id,
        turma_nome: turmaFreq.nome || turmaFreq.codigo,
        data: dataAula,
        tema: temaAula.trim(),
        registros: registrosDia,
      });
      toast.success(`Chamada de ${fmtData(dataAula)} salva em tempo real!`);
    } catch {
      toast.error("Erro ao salvar chamada.");
    } finally {
      setSalvandoFreq(false);
    }
  };

  const removerAula = async (aula: CurFrequencia) => {
    if (!window.confirm(`Excluir a chamada do dia ${fmtData(aula.data)}?`)) return;
    await frequencias.remover(aula.id);
    if (freqIdEdit === aula.id && turmaFreq) {
      carregarChamadaDaData(turmaFreq, hoje());
    }
    toast.success("Chamada excluída.");
  };

  const exportRowsFreq = useMemo(
    () =>
      alunosTurmaAtiva.map((al) => {
        const st = statsPorAluno.get(al.id) || {
          presencas: 0,
          faltas: 0,
          justificadas: 0,
          total: 0,
          pct: null,
        };
        return {
          nome: al.nome,
          cpf: al.cpf || "—",
          presencas: st.presencas,
          faltas: st.faltas,
          justificadas: st.justificadas,
          total: st.total,
          pct: st.pct !== null ? `${st.pct}%` : "—",
        };
      }),
    [alunosTurmaAtiva, statsPorAluno],
  );

  const exportColsFreq = useMemo(
    () => [
      { header: "Aluno", accessor: (r: (typeof exportRowsFreq)[number]) => r.nome },
      { header: "CPF", accessor: (r: (typeof exportRowsFreq)[number]) => r.cpf },
      { header: "Presenças", accessor: (r: (typeof exportRowsFreq)[number]) => r.presencas },
      { header: "Faltas", accessor: (r: (typeof exportRowsFreq)[number]) => r.faltas },
      { header: "Justificadas", accessor: (r: (typeof exportRowsFreq)[number]) => r.justificadas },
      { header: "Aulas", accessor: (r: (typeof exportRowsFreq)[number]) => r.total },
      { header: "Frequência", accessor: (r: (typeof exportRowsFreq)[number]) => r.pct },
    ],
    [],
  );

  const listaCronoVisivel = diaSelecionado
    ? cronogramaOrdenado.filter((a) => a.data === diaSelecionado)
    : cronogramaOrdenado;

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <CalendarDays className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Turmas, Cronograma & Frequência
            </h1>
            <p className="text-xs text-slate-500">
              Edite as turmas, organize o calendário de aulas com responsáveis e anexos e controle a frequência individual
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={abrirNovaTurma}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Nova turma
        </button>
      </header>

      {/* Indicadores Rápidos */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Total de Turmas</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F2747]">{kpis.total}</p>
          <p className="text-[11px] text-slate-500">{kpis.abertas} ativa(s) ou em andamento</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Alunos Matriculados</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F2747]">{kpis.totalAlunos}</p>
          <p className="text-[11px] text-slate-500">Distribuídos nas turmas</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Aulas no Cronograma</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F2747]">{kpis.totalCrono}</p>
          <p className="text-[11px] text-slate-500">Agendadas no calendário</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Chamadas Lançadas</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F2747]">{frequencias.items.length}</p>
          <p className="text-[11px] text-slate-500">Registros de frequência</p>
        </div>
      </div>

      {/* Filtro por Curso */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs text-xs">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Filtrar curso:
        </span>
        {(
          [
            { k: "todos", l: `Todas (${turmas.items.length})` },
            { k: "socorrista_aph", l: "Socorrista APH" },
            { k: "bombeiro_civil", l: "Bombeiro Civil" },
            { k: "reciclagem_aph", l: "Reciclagem APH" },
          ] as const
        ).map((op) => (
          <button
            key={op.k}
            type="button"
            onClick={() => setFiltroCurso(op.k)}
            className={`rounded-xl px-3 py-1.5 font-semibold transition ${
              filtroCurso === op.k
                ? "bg-[#0F2747] text-white"
                : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-[#C8A96A]"
            }`}
          >
            {op.l}
          </button>
        ))}
      </div>

      {/* Lista em Cards Explicativos */}
      {turmas.loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
          Carregando turmas em tempo real…
        </div>
      ) : turmasFiltradas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
          Nenhuma turma encontrada neste filtro. Clique em <strong>+ Nova turma</strong> para criar.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {turmasFiltradas.map((t) => {
            const tipo: TipoCursoAnrc = t.tipo_curso || "socorrista_aph";
            const alunosLista = alunosDaTurma(t);
            const aulasLista = aulasDaTurma(t.id);
            const cronoLista = [...(t.cronograma || [])].sort((a, b) => a.data.localeCompare(b.data));
            const proximaAula = cronoLista.find((a) => a.data >= hoje()) || cronoLista[cronoLista.length - 1];
            const inscritosAtuais = Math.max(alunosLista.length, Number(t.inscritos || 0));
            const vagasTotal = Math.max(1, Number(t.vagas || 1));
            const pctOcupacao = Math.min(100, Math.round((inscritosAtuais / vagasTotal) * 100));

            return (
              <div
                key={t.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition hover:border-[#C8A96A]/80"
              >
                {/* Topo escuro do Card */}
                <div
                  className="px-5 py-4 text-white"
                  style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 70%, #153560 100%)" }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${BADGE_CURSO[tipo]}`}
                        >
                          {t.curso_nome || TIPO_CURSO_LABEL[tipo]}
                        </span>
                        <span className="font-mono text-[10.5px] text-white/65">{t.codigo}</span>
                      </div>
                      <h2 className="mt-1.5 text-base font-extrabold tracking-tight text-white">
                        {t.nome || t.codigo}
                      </h2>
                    </div>

                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        STATUS_TURMA_COR[t.status] || STATUS_TURMA_COR.aberta
                      }`}
                    >
                      {STATUS_TURMA_LABEL[t.status] || t.status}
                    </span>
                  </div>
                </div>

                {/* Corpo explicativo */}
                <div className="flex-1 space-y-3.5 p-5 text-xs">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl bg-slate-50/90 p-2.5 border border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Período da Turma
                      </p>
                      <p className="mt-0.5 font-semibold text-[#0F2747]">
                        {fmtData(t.data_inicio)} → {fmtData(t.data_fim)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50/90 p-2.5 border border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Instrutor Responsável
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 font-semibold text-[#0F2747]">
                        <UserCheck className="h-3.5 w-3.5 text-[#B8924A]" />
                        {t.instrutor || "A definir"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50/90 p-2.5 border border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Horário das Aulas
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 font-semibold text-[#0F2747]">
                        <Clock className="h-3.5 w-3.5 text-[#B8924A]" />
                        {t.horario || "Não informado"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50/90 p-2.5 border border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Local / Cidade
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 font-semibold text-[#0F2747]">
                        <MapPin className="h-3.5 w-3.5 text-[#B8924A]" />
                        {t.local || "Não informado"}
                      </p>
                    </div>
                  </div>

                  {/* Barra de Ocupação de Vagas */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0F2747]">
                        <Users className="h-3.5 w-3.5 text-[#B8924A]" />
                        {inscritosAtuais} / {t.vagas} vagas preenchidas ({pctOcupacao}%)
                      </span>
                      <span className="text-slate-500">
                        {cronoLista.length} aula(s) no cronograma · {aulasLista.length} chamada(s)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pctOcupacao}%`,
                          background: "linear-gradient(90deg, #0F2747 0%, #C8A96A 100%)",
                        }}
                      />
                    </div>
                  </div>

                  {/* Resumo do Cronograma */}
                  {proximaAula ? (
                    <div className="rounded-xl border border-[#C8A96A]/40 bg-[#FAF3E0]/55 px-3 py-2 text-[11px]">
                      <span className="font-bold text-[#7A5E24]">
                        {proximaAula.data >= hoje() ? "Próxima aula:" : "Última aula agendada:"}
                      </span>{" "}
                      <strong className="text-[#0F2747]">
                        {fmtData(proximaAula.data)}
                        {proximaAula.horario ? ` (${proximaAula.horario})` : ""} — {proximaAula.tema}
                      </strong>
                      {proximaAula.responsavel && (
                        <span className="text-slate-600"> · Resp.: {proximaAula.responsavel}</span>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-3 py-2 text-[11px] text-slate-500">
                      Nenhuma aula agendada no cronograma ainda. Clique em <strong>Cronograma</strong> para montar o calendário.
                    </div>
                  )}

                  {t.observacoes && (
                    <p className="text-[11px] text-slate-500 line-clamp-2">{t.observacoes}</p>
                  )}
                </div>

                {/* Rodapé de Ações */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => abrirCronograma(t)}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold text-[#0A182D] shadow-2xs transition hover:brightness-105"
                      style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                      Cronograma ({cronoLista.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => abrirFrequenciaTurma(t)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2747] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#16345C]"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5 text-[#D6B776]" />
                      Chamada / Frequência
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => abrirEditarTurma(t)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Remover turma "${t.nome || t.codigo}"?`)) {
                          void turmas.remover(t.id);
                          toast.info("Turma removida.");
                        }
                      }}
                      title="Excluir turma"
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-2 py-1.5 text-[11px] text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Nova / Editar Turma */}
      <Modal
        open={aberto}
        onClose={() => setAberto(false)}
        closeOnBackdrop={false}
        title={turmaEditId ? `Editar turma · ${f.nome || f.codigo}` : "Nova turma"}
        description="Todas as informações podem ser atualizadas a qualquer momento em tempo real"
        size="lg"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-cur-tur" loading={salvando} disabled={salvando}>
              {turmaEditId ? "Salvar alterações" : "Salvar turma"}
            </Button>
          </>
        }
      >
        <form id="form-cur-tur" onSubmit={(e) => void aoSalvarTurma(e)} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Nome da Turma (aparecerá na matrícula) *" required>
              <Input
                value={f.nome || ""}
                onChange={(e) => setF((s) => ({ ...s, nome: e.target.value }))}
                placeholder="Ex: Turma 01 · Natal Sábado (Manhã)"
              />
            </Field>
          </div>
          <Field label="Curso ANRC *" required>
            <Select
              value={f.tipo_curso || "socorrista_aph"}
              onChange={(e) => {
                const tipo = e.target.value as TipoCursoAnrc;
                setF((s) => ({
                  ...s,
                  tipo_curso: tipo,
                  curso_id: tipo,
                  curso_nome: TIPO_CURSO_LABEL[tipo],
                }));
              }}
            >
              <option value="socorrista_aph">Socorrista APH</option>
              <option value="bombeiro_civil">Bombeiro Civil</option>
              <option value="reciclagem_aph">Reciclagem APH</option>
            </Select>
          </Field>
          <Field label="Status">
            <Select
              value={f.status}
              onChange={(e) => setF((s) => ({ ...s, status: e.target.value as CurTurma["status"] }))}
            >
              <option value="aberta">Aberta (disponível para matrícula)</option>
              <option value="em_andamento">Em andamento</option>
              <option value="concluida">Concluída</option>
              <option value="cancelada">Cancelada</option>
            </Select>
          </Field>
          <Field label="Código da turma">
            <Input value={f.codigo} onChange={(e) => setF((s) => ({ ...s, codigo: e.target.value }))} />
          </Field>
          <Field label="Instrutor / Responsável principal">
            <Input
              list="lista-instrutores-turma"
              value={f.instrutor}
              onChange={(e) => setF((s) => ({ ...s, instrutor: e.target.value }))}
              placeholder="Nome do instrutor"
            />
            <datalist id="lista-instrutores-turma">
              {instrutoresCadastrados.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </Field>
          <Field label="Local / Cidade">
            <Input
              value={f.local || ""}
              onChange={(e) => setF((s) => ({ ...s, local: e.target.value }))}
              placeholder="Ex: Sede ANRC · Natal/RN"
            />
          </Field>
          <Field label="Horário padrão das aulas">
            <Input
              value={f.horario || ""}
              onChange={(e) => setF((s) => ({ ...s, horario: e.target.value }))}
              placeholder="Ex: Sábados · 08:00 às 17:00"
            />
          </Field>
          <Field label="Data início">
            <Input
              type="date"
              value={f.data_inicio}
              onChange={(e) => setF((s) => ({ ...s, data_inicio: e.target.value }))}
            />
          </Field>
          <Field label="Data fim">
            <Input
              type="date"
              value={f.data_fim}
              onChange={(e) => setF((s) => ({ ...s, data_fim: e.target.value }))}
            />
          </Field>
          <Field label="Total de vagas">
            <Input
              type="number"
              min={1}
              value={f.vagas}
              onChange={(e) => setF((s) => ({ ...s, vagas: Number(e.target.value) || 1 }))}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Observações gerais da turma">
              <textarea
                rows={2}
                value={f.observacoes || ""}
                onChange={(e) => setF((s) => ({ ...s, observacoes: e.target.value }))}
                placeholder="Informações extras sobre material, fardamento, estágio prático…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A]"
              />
            </Field>
          </div>
        </form>
      </Modal>

      {/* Modal Cronograma / Calendário da Turma */}
      {turmaCrono && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/65 p-3 sm:p-5 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setTurmaCronoId(null);
          }}
        >
          <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] shadow-2xl">
            {/* Cabeçalho */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0F2747] px-6 py-4 text-white">
              <div>
                <h2 className="text-base font-bold">
                  Cronograma & Calendário · {turmaCrono.nome || turmaCrono.codigo}
                </h2>
                <p className="text-[11px] text-white/75">
                  {turmaCrono.curso_nome} · Clique em qualquer dia do calendário para agendar aula, definir responsável e anexar imagem
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTurmaCronoId(null)}
                className="rounded-lg p-1 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="grid gap-4 lg:grid-cols-12">
                {/* Calendário Mensal Interativo */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs lg:col-span-6">
                  <div className="mb-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => mudarMes(-1)}
                      className="rounded-lg border border-slate-200 p-1.5 text-[#0F2747] hover:border-[#C8A96A]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-sm font-extrabold text-[#0F2747]">
                      {MESES_PT[calMes]} de {calAno}
                    </span>
                    <button
                      type="button"
                      onClick={() => mudarMes(1)}
                      className="rounded-lg border border-slate-200 p-1.5 text-[#0F2747] hover:border-[#C8A96A]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase text-slate-400 mb-1">
                    {DIAS_SEMANA.map((d) => (
                      <div key={d} className="py-1">
                        {d}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {celulasCalendario.map((c, idx) => {
                      if (!c.iso || !c.dia) {
                        return <div key={`vazio-${idx}`} className="h-11 rounded-lg bg-slate-50/40" />;
                      }
                      const aulasDia = aulasPorData.get(c.iso) || [];
                      const temAula = aulasDia.length > 0;
                      const selecionado = diaSelecionado === c.iso;
                      const ehHoje = c.iso === hoje();

                      return (
                        <button
                          key={c.iso}
                          type="button"
                          onClick={() => {
                            const novoSel = selecionado ? null : c.iso;
                            setDiaSelecionado(novoSel);
                            setAulaForm((s) => ({ ...s, data: c.iso || s.data }));
                          }}
                          className={`relative flex h-11 flex-col items-center justify-center rounded-xl border text-xs font-bold transition ${
                            selecionado
                              ? "border-[#0F2747] bg-[#0F2747] text-white"
                              : temAula
                                ? "border-[#C8A96A] bg-[#FAF3E0] text-[#0F2747] hover:bg-[#F3E6C3]"
                                : ehHoje
                                  ? "border-blue-300 bg-blue-50 text-blue-800"
                                  : "border-slate-100 bg-white text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          <span>{c.dia}</span>
                          {temAula && (
                            <span
                              className={`mt-0.5 rounded-full px-1.5 text-[9px] font-extrabold ${
                                selecionado ? "bg-[#D8B978] text-[#0A182D]" : "bg-[#0F2747] text-white"
                              }`}
                            >
                              {aulasDia.length}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {diaSelecionado && (
                    <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[11px]">
                      <span className="text-slate-600">
                        Filtrando dia: <strong className="text-[#0F2747]">{fmtData(diaSelecionado)}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setDiaSelecionado(null)}
                        className="font-bold text-[#8C6D2E] hover:underline"
                      >
                        Mostrar todas as datas
                      </button>
                    </div>
                  )}
                </div>

                {/* Formulário Agendar / Editar Aula */}
                <form
                  onSubmit={(e) => void salvarAulaCrono(e)}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3 lg:col-span-6"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h3 className="text-sm font-bold text-[#0F2747]">
                      {aulaEditId ? "Editar aula do cronograma" : "Agendar nova aula no cronograma"}
                    </h3>
                    {aulaEditId && (
                      <button
                        type="button"
                        onClick={() => limparFormAula()}
                        className="text-[11px] font-semibold text-slate-500 hover:underline"
                      >
                        Cancelar edição
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Data da aula *" required>
                      <Input
                        type="date"
                        value={aulaForm.data}
                        onChange={(e) => setAulaForm((s) => ({ ...s, data: e.target.value }))}
                      />
                    </Field>
                    <Field label="Horário">
                      <Input
                        value={aulaForm.horario}
                        onChange={(e) => setAulaForm((s) => ({ ...s, horario: e.target.value }))}
                        placeholder="Ex: 08:00 às 17:00"
                      />
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="Tema / Conteúdo da aula *" required>
                        <Input
                          value={aulaForm.tema}
                          onChange={(e) => setAulaForm((s) => ({ ...s, tema: e.target.value }))}
                          placeholder="Ex: Aula 01 — Suporte Básico de Vida e RCP"
                        />
                      </Field>
                    </div>
                    <div className="sm:col-span-2">
                      <Field label="Responsável / Instrutor">
                        <Input
                          list="lista-instrutores-crono"
                          value={aulaForm.responsavel}
                          onChange={(e) => setAulaForm((s) => ({ ...s, responsavel: e.target.value }))}
                          placeholder="Quem ficará responsável por esta aula"
                        />
                        <datalist id="lista-instrutores-crono">
                          {instrutoresCadastrados.map((n) => (
                            <option key={n} value={n} />
                          ))}
                        </datalist>
                      </Field>
                    </div>
                    <div className="sm:col-span-2">
                      <Field label="Observações / Materiais">
                        <Input
                          value={aulaForm.observacoes}
                          onChange={(e) => setAulaForm((s) => ({ ...s, observacoes: e.target.value }))}
                          placeholder="Ex: Trazer farda, luvas, apostila módulo 2…"
                        />
                      </Field>
                    </div>
                  </div>

                  {/* Anexo de Imagem ou PDF */}
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 space-y-2">
                    <input
                      ref={aulaFileRef}
                      type="file"
                      accept="image/*,application/pdf,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setArquivoAula(file);
                      }}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[11px] text-slate-600">
                        <ImageIcon className="h-4 w-4 text-[#B8924A]" />
                        <span>Anexar imagem do cronograma, foto ou PDF (até 25 MB)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => aulaFileRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0F2747] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#163661]"
                      >
                        <Upload className="h-3 w-3 text-[#D8B978]" />
                        {arquivoAula || aulaForm.imagem_nome ? "Trocar anexo" : "Anexar imagem"}
                      </button>
                    </div>
                    {(arquivoAula || aulaForm.imagem_nome) && (
                      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]">
                        <span className="truncate font-semibold text-[#0F2747]">
                          {arquivoAula?.name || aulaForm.imagem_nome}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setArquivoAula(null);
                            if (aulaFileRef.current) aulaFileRef.current.value = "";
                            setAulaForm((s) => ({ ...s, imagem_url: "", imagem_nome: "", imagem_path: "" }));
                          }}
                          className="ml-2 text-rose-600 font-semibold hover:underline"
                        >
                          Remover
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" disabled={salvandoAula}>
                      {salvandoAula
                        ? "Salvando..."
                        : aulaEditId
                          ? "Atualizar aula"
                          : "Adicionar ao cronograma"}
                    </Button>
                  </div>
                </form>
              </div>

              {/* Lista Cronológica das Aulas */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-[#0F2747]">
                    {diaSelecionado
                      ? `Aulas agendadas para ${fmtData(diaSelecionado)} (${listaCronoVisivel.length})`
                      : `Cronograma completo da turma (${listaCronoVisivel.length} aula(s))`}
                  </h3>
                </div>

                {listaCronoVisivel.length === 0 ? (
                  <p className="py-6 text-center text-slate-400">
                    Nenhuma aula agendada {diaSelecionado ? "nesta data" : "para esta turma ainda"}.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {listaCronoVisivel.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5"
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div className="shrink-0 rounded-xl bg-[#0F2747] px-3 py-2 text-center text-white">
                            <p className="font-mono text-xs font-extrabold">{fmtData(a.data)}</p>
                            {a.horario && <p className="text-[10px] text-[#D8B978]">{a.horario}</p>}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-sm font-bold text-[#0F2747]">{a.tema}</p>
                            {a.responsavel && (
                              <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                                <UserCheck className="h-3.5 w-3.5 text-[#B8924A]" />
                                Responsável: {a.responsavel}
                              </p>
                            )}
                            {a.observacoes && <p className="text-[11px] text-slate-500">{a.observacoes}</p>}
                            {a.imagem_url && (
                              <div className="pt-1">
                                {ehImagemNome(a.imagem_nome, a.imagem_url) ? (
                                  <a
                                    href={a.imagem_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs hover:opacity-90"
                                  >
                                    <img
                                      src={a.imagem_url}
                                      alt={a.imagem_nome || a.tema}
                                      className="h-24 w-auto max-w-[220px] object-cover"
                                    />
                                  </a>
                                ) : (
                                  <a
                                    href={a.imagem_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    Abrir anexo ({a.imagem_nome || "arquivo"})
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => editarAulaCrono(a)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                          >
                            <Pencil className="h-3 w-3" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => void removerAulaCrono(a)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1.5 text-[11px] text-rose-600 hover:bg-rose-50"
                            title="Remover aula"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end border-t border-slate-200 bg-white px-5 py-3">
              <Button variant="ghost" onClick={() => setTurmaCronoId(null)}>
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Chamada & Frequência Individual por Turma */}
      {turmaFreq && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/65 p-3 sm:p-5 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setTurmaFreq(null);
          }}
        >
          <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] shadow-2xl">
            {/* Cabeçalho */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0F2747] px-6 py-4 text-white">
              <div>
                <h2 className="text-base font-bold">
                  Chamada & Frequência · {turmaFreq.nome || turmaFreq.codigo}
                </h2>
                <p className="text-[11px] text-white/75">
                  {turmaFreq.curso_nome} · {alunosTurmaAtiva.length} aluno(s) matriculado(s) ·{" "}
                  {aulasTurmaAtiva.length} aula(s) lançada(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTurmaFreq(null)}
                className="rounded-lg p-1 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Corpo rolável */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              {/* Controles da chamada do dia */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
                <div className="grid gap-3 sm:grid-cols-12 items-end">
                  <div className="sm:col-span-3">
                    <Field label="Data da Aula">
                      <Input
                        type="date"
                        value={dataAula}
                        onChange={(e) => carregarChamadaDaData(turmaFreq, e.target.value)}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-5">
                    <Field label="Tema / Aula (opcional)">
                      <Input
                        value={temaAula}
                        onChange={(e) => setTemaAula(e.target.value)}
                        placeholder="Ex: Aula 01 — RCP e Desobstrução"
                      />
                    </Field>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2 sm:col-span-4">
                    <button
                      type="button"
                      disabled={alunosTurmaAtiva.length === 0}
                      onClick={marcarTodosPresentes}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-40"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Todos presentes
                    </button>
                    <Button
                      onClick={() => void salvarChamada()}
                      disabled={salvandoFreq || alunosTurmaAtiva.length === 0}
                    >
                      {salvandoFreq ? "Salvando..." : "Salvar chamada"}
                    </Button>
                  </div>
                </div>

                {/* Histórico clicável de aulas lançadas */}
                {aulasTurmaAtiva.length > 0 && (
                  <div className="border-t border-slate-100 pt-2.5">
                    <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                      Aulas registradas (clique para revisar/editar):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {aulasTurmaAtiva.map((aula) => {
                        const selecionada = aula.data === dataAula;
                        return (
                          <div
                            key={aula.id}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                              selecionada
                                ? "border-[#0F2747] bg-[#0F2747] text-white"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#C8A96A]"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => carregarChamadaDaData(turmaFreq, aula.data)}
                            >
                              {fmtData(aula.data)}
                              {aula.tema ? ` · ${aula.tema}` : ""}
                            </button>
                            <button
                              type="button"
                              onClick={() => void removerAula(aula)}
                              title="Excluir chamada desta data"
                              className={`ml-1 rounded p-0.5 ${
                                selecionada
                                  ? "text-white/70 hover:text-white"
                                  : "text-slate-400 hover:text-rose-600"
                              }`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Tabela individual dos alunos da turma */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
                  <span className="font-bold text-[#0F2747]">
                    Frequência Individual — {fmtData(dataAula)}
                  </span>
                  {alunosTurmaAtiva.length > 0 && (
                    <ExportButtons
                      rows={exportRowsFreq}
                      cols={exportColsFreq}
                      filename={`frequencia-${(turmaFreq.nome || turmaFreq.codigo).replace(/[^\w-]+/g, "-")}`}
                      title={`Frequência Individual — ${turmaFreq.nome || turmaFreq.codigo}`}
                    />
                  )}
                </div>

                {alunosTurmaAtiva.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-400">
                    Nenhum aluno matriculado nesta turma ainda. Vincule os alunos na aba{" "}
                    <strong>Alunos & Instrutores</strong>.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5">Aluno</th>
                          <th className="px-3 py-2.5 text-center">Chamada ({fmtData(dataAula)})</th>
                          <th className="px-3 py-2.5 text-center">Presenças</th>
                          <th className="px-4 py-2.5">Frequência Individual</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {alunosTurmaAtiva.map((al) => {
                          const atual = registrosDia[al.id];
                          const st = statsPorAluno.get(al.id) || {
                            presencas: 0,
                            faltas: 0,
                            justificadas: 0,
                            total: 0,
                            pct: null,
                          };
                          const cores = corFrequencia(st.pct);
                          return (
                            <tr key={al.id} className="hover:bg-slate-50/60">
                              <td className="px-4 py-3">
                                <div className="font-bold text-[#0F2747]">{al.nome}</div>
                                <div className="text-[10.5px] text-slate-400">
                                  {al.cpf || "Sem CPF"}
                                  {al.telefone ? ` · ${al.telefone}` : ""}
                                </div>
                              </td>
                              <td className="px-3 py-3">
                                <div className="flex items-center justify-center gap-1.5">
                                  {(
                                    [
                                      { k: "P", ativo: "bg-emerald-600 text-white border-emerald-600", label: "Presente" },
                                      { k: "F", ativo: "bg-rose-600 text-white border-rose-600", label: "Falta" },
                                      { k: "J", ativo: "bg-blue-600 text-white border-blue-600", label: "Justificada" },
                                    ] as { k: StatusPresenca; ativo: string; label: string }[]
                                  ).map((btn) => (
                                    <button
                                      key={btn.k}
                                      type="button"
                                      title={btn.label}
                                      onClick={() =>
                                        setRegistrosDia((prev) => ({ ...prev, [al.id]: btn.k }))
                                      }
                                      className={`h-7 w-8 rounded-lg border text-xs font-extrabold transition ${
                                        atual === btn.k
                                          ? btn.ativo
                                          : "border-slate-200 bg-white text-slate-500 hover:bg-slate-100"
                                      }`}
                                    >
                                      {btn.k}
                                    </button>
                                  ))}
                                </div>
                              </td>
                              <td className="px-3 py-3 text-center font-mono font-semibold text-slate-700">
                                {st.presencas}/{st.total}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                      className={`h-full rounded-full transition-all ${cores.barra}`}
                                      style={{ width: `${st.pct ?? 0}%` }}
                                    />
                                  </div>
                                  <span
                                    className={`inline-block min-w-[46px] rounded-full px-2.5 py-0.5 text-center font-mono text-[11px] font-extrabold ${cores.pill}`}
                                  >
                                    {st.pct !== null ? `${st.pct}%` : "—"}
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end border-t border-slate-200 bg-white px-5 py-3">
              <Button variant="ghost" onClick={() => setTurmaFreq(null)}>
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
