import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  FileText,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { getDownloadURL, ref as storageRef, uploadBytes } from "firebase/storage";
import { Button, Field, Input, Select } from "@/components/ui-kit";
import { firebaseStorage } from "@/integrations/firebase/client";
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

export const Route = createFileRoute("/_authenticated/cursos/pessoas")({
  component: CursosPessoasPage,
});

type FiltroAba = "todos" | TipoCursoAnrc | "instrutor";

const BADGE_CURSO: Record<TipoCursoAnrc, string> = {
  socorrista_aph: "bg-emerald-50 text-emerald-700 border-emerald-200",
  bombeiro_civil: "bg-rose-50 text-rose-700 border-rose-200",
  reciclagem_aph: "bg-blue-50 text-blue-700 border-blue-200",
};

const TAMANHOS_CAMISA = ["", "PP", "P", "M", "G", "GG", "XG", "EXG"];
const TIPOS_SANGUINEOS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Não informado"];

function criarFormInicial(
  papel: "aluno" | "instrutor",
  tipoCurso: TipoCursoAnrc = "socorrista_aph",
): Omit<CurPessoa, "id" | "created_at" | "updated_at"> {
  return {
    nome: "",
    papel,
    tipo_curso: papel === "aluno" ? tipoCurso : undefined,
    cidade_curso: "Natal",
    tamanho_camisa: "",
    dia_vencimento: "10",
    como_conheceu: "",
    como_conheceu_outro: "",
    profissao: "",
    data_nascimento: "",
    tipo_sanguineo: "",
    sexo: "",
    cpf: "",
    telefone: "",
    email: "",
    mae: "",
    pai: "",
    escolaridade: "",
    rua: "",
    numero: "",
    bairro: "",
    cep: "",
    cidade: "Natal",
    uf: "RN",
    certificado_anterior: "",
    foto_3x4_url: "",
    foto_3x4_nome: "",
    foto_3x4_path: "",
    anexo_certidao_url: "",
    anexo_certidao_nome: "",
    anexo_certidao_path: "",
    anexo_residencia_url: "",
    anexo_residencia_nome: "",
    anexo_residencia_path: "",
    anexo_rg_cpf_url: "",
    anexo_rg_cpf_nome: "",
    anexo_rg_cpf_path: "",
    anexo_outros_url: "",
    anexo_outros_nome: "",
    anexo_outros_path: "",
    anexo_pagamento_url: "",
    anexo_pagamento_nome: "",
    anexo_pagamento_path: "",
    forma_pagamento: "boleto_mensal",
    valor_total_curso: 0,
    qtd_parcelas: PARCELAS_POR_CURSO[tipoCurso],
    parcelas: criarParcelasPadrao(tipoCurso),
    situacao_pagamento: "pendente",
    anotacoes_financeiro: "",
    turma_id: "",
    turma_nome: "",
    ativo: true,
  };
}

function CursosPessoasPage() {
  const { items, loading, salvar, remover } = useRealtimeCollection<CurPessoa>("cur_pessoas");
  const turmas = useRealtimeCollection<CurTurma>("cur_turmas");
  const [busca, setBusca] = useState("");
  const [abaFiltro, setAbaFiltro] = useState<FiltroAba>("todos");

  // Modal seletor de curso + formulário
  const [seletorAberto, setSeletorAberto] = useState(false);
  const [formAberto, setFormAberto] = useState(false);
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [editCreatedAt, setEditCreatedAt] = useState<string | undefined>(undefined);
  const [salvando, setSalvando] = useState(false);
  const [enviandoAnexo, setEnviandoAnexo] = useState<string | null>(null);
  const [gerandoPdfId, setGerandoPdfId] = useState<string | null>(null);
  const [f, setF] = useState<Omit<CurPessoa, "id" | "created_at" | "updated_at">>(
    criarFormInicial("aluno", "socorrista_aph"),
  );

  const contadores = useMemo(() => {
    let socorrista = 0;
    let bombeiro = 0;
    let reciclagem = 0;
    let instrutores = 0;
    for (const p of items) {
      if (p.papel === "instrutor") instrutores++;
      else if (p.tipo_curso === "bombeiro_civil") bombeiro++;
      else if (p.tipo_curso === "reciclagem_aph") reciclagem++;
      else socorrista++;
    }
    return { total: items.length, socorrista, bombeiro, reciclagem, instrutores };
  }, [items]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return items.filter((p) => {
      if (abaFiltro === "instrutor" && p.papel !== "instrutor") return false;
      if (
        abaFiltro === "socorrista_aph" &&
        !(p.papel === "aluno" && (p.tipo_curso || "socorrista_aph") === "socorrista_aph")
      ) {
        return false;
      }
      if (abaFiltro === "bombeiro_civil" && !(p.papel === "aluno" && p.tipo_curso === "bombeiro_civil")) {
        return false;
      }
      if (abaFiltro === "reciclagem_aph" && !(p.papel === "aluno" && p.tipo_curso === "reciclagem_aph")) {
        return false;
      }
      if (!q) return true;
      return `${p.nome} ${p.cpf} ${p.email} ${p.turma_nome} ${p.telefone}`.toLowerCase().includes(q);
    });
  }, [items, busca, abaFiltro]);

  const abrirNovoComTipo = (papel: "aluno" | "instrutor", tipoCurso: TipoCursoAnrc = "socorrista_aph") => {
    setEditId(undefined);
    setEditCreatedAt(undefined);
    setF(criarFormInicial(papel, tipoCurso));
    setSeletorAberto(false);
    setFormAberto(true);
  };

  const abrirEditar = (p: CurPessoa) => {
    const tipo = p.tipo_curso || "socorrista_aph";
    setEditId(p.id);
    setEditCreatedAt(p.created_at);
    setF({
      ...criarFormInicial(p.papel, tipo),
      ...p,
      parcelas: p.papel === "aluno" ? criarParcelasPadrao(tipo, p.parcelas) : [],
    });
    setFormAberto(true);
  };

  const fazerUploadAnexo = async (
    campo:
      | "foto_3x4"
      | "anexo_certidao"
      | "anexo_residencia"
      | "anexo_rg_cpf"
      | "anexo_outros"
      | "anexo_pagamento",
    file: File,
  ) => {
    setEnviandoAnexo(campo);
    try {
      const safeName = file.name.replace(/[^\w.-]/g, "_");
      const path = `adscontrol/cursos-alunos/${Date.now()}-${campo}-${safeName}`;
      const r = storageRef(firebaseStorage, path);
      await uploadBytes(r, file);
      const url = await getDownloadURL(r);
      setF((s) => ({
        ...s,
        [`${campo}_url`]: url,
        [`${campo}_nome`]: file.name,
        [`${campo}_path`]: path,
      }));
      toast.success(`Anexo "${file.name}" enviado com sucesso!`);
    } catch {
      toast.error("Não foi possível enviar o anexo. Tente novamente.");
    } finally {
      setEnviandoAnexo(null);
    }
  };

  const atualizarParcela = (idx: number, patch: Partial<CurParcela>) => {
    setF((s) => {
      const tipo = s.tipo_curso || "socorrista_aph";
      const base = criarParcelasPadrao(tipo, s.parcelas);
      const prox = base.map((p, i) => (i === idx ? { ...p, ...patch } : p));
      return { ...s, parcelas: prox };
    });
  };

  const aoSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.nome.trim()) {
      toast.error("Informe o nome completo.");
      return;
    }
    setSalvando(true);
    try {
      await salvar({
        ...f,
        id: editId,
        created_at: editCreatedAt,
        nome: f.nome.trim(),
      });
      toast.success(editId ? "Cadastro atualizado em tempo real!" : "Cadastro salvo em tempo real!");
      setFormAberto(false);
    } catch {
      toast.error("Erro ao salvar cadastro.");
    } finally {
      setSalvando(false);
    }
  };

  const baixarPdf = async (p: CurPessoa) => {
    setGerandoPdfId(p.id);
    try {
      await gerarPdfFichaAlunoAnrc(p);
      toast.success("PDF da Ficha + Pagamentos + Contrato gerado!");
    } catch {
      toast.error("Erro ao gerar PDF da ficha.");
    } finally {
      setGerandoPdfId(null);
    }
  };

  const contarAnexos = (p: CurPessoa) =>
    [p.foto_3x4_url, p.anexo_certidao_url, p.anexo_residencia_url, p.anexo_rg_cpf_url].filter(Boolean)
      .length;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <Users className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Alunos & Instrutores · ANRC
            </h1>
            <p className="text-xs text-slate-500">
              Separado por Reciclagem APH, Bombeiro Civil e Socorrista APH com anexos e impressão oficial
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSeletorAberto(true)}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Novo cadastro
        </button>
      </header>

      {/* Abas separando os 3 cursos + Instrutores */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {(
          [
            { k: "todos", label: "Todos", count: contadores.total, cor: "text-[#0F2747]" },
            { k: "socorrista_aph", label: "Socorrista APH", count: contadores.socorrista, cor: "text-emerald-700" },
            { k: "bombeiro_civil", label: "Bombeiro Civil", count: contadores.bombeiro, cor: "text-rose-700" },
            { k: "reciclagem_aph", label: "Reciclagem APH", count: contadores.reciclagem, cor: "text-blue-700" },
            { k: "instrutor", label: "Instrutores", count: contadores.instrutores, cor: "text-amber-700" },
          ] as { k: FiltroAba; label: string; count: number; cor: string }[]
        ).map((tab) => {
          const ativa = abaFiltro === tab.k;
          return (
            <button
              key={tab.k}
              type="button"
              onClick={() => setAbaFiltro(tab.k)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                ativa
                  ? "border-[#0F2747] bg-[#0F2747] text-white shadow-sm"
                  : "border-slate-200 bg-white hover:border-[#C8A96A]"
              }`}
            >
              <p className={`text-[11px] font-bold uppercase tracking-wider ${ativa ? "text-[#D6B776]" : "text-slate-400"}`}>
                {tab.label}
              </p>
              <p className={`mt-1 text-2xl font-extrabold ${ativa ? "text-white" : tab.cor}`}>
                {tab.count}
              </p>
            </button>
          );
        })}
      </div>

      {/* Busca */}
      <div className="relative rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <Search className="pointer-events-none absolute top-1/2 left-6 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, CPF, telefone, e-mail ou turma..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A] focus:bg-white"
        />
      </div>

      {/* Lista de Alunos / Instrutores */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        {loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando cadastros...</p>
        ) : filtrados.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Nenhum cadastro encontrado neste curso. Clique em <strong>+ Novo cadastro</strong>.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtrados.map((p) => {
              const tipo = p.tipo_curso || "socorrista_aph";
              const qtdAnexos = contarAnexos(p);
              const quitado = p.situacao_pagamento === "quitado";
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-xs hover:bg-slate-50/60"
                >
                  <div className="flex items-center gap-3">
                    {p.foto_3x4_url ? (
                      <img
                        src={p.foto_3x4_url}
                        alt={p.nome}
                        className="h-11 w-9 rounded-lg border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="grid h-11 w-9 place-items-center rounded-lg bg-[#0F2747]/10 text-xs font-bold text-[#0F2747]">
                        {p.nome.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-[#0F2747]">{p.nome}</span>
                        {p.papel === "instrutor" ? (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Instrutor
                          </span>
                        ) : (
                          <>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${BADGE_CURSO[tipo]}`}
                            >
                              {TIPO_CURSO_LABEL[tipo]}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                quitado
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {quitado ? "Quitado" : "Pendente"}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                              {qtdAnexos}/4 anexos
                            </span>
                          </>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {p.cpf ? `CPF: ${p.cpf}` : "Sem CPF"}
                        {p.telefone ? ` · ${p.telefone}` : ""}
                        {p.turma_nome ? ` · Turma: ${p.turma_nome}` : ""}
                        {p.dia_vencimento && p.papel === "aluno" ? ` · Venc. dia ${p.dia_vencimento}` : ""}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {p.papel === "aluno" && (
                      <button
                        type="button"
                        disabled={gerandoPdfId === p.id}
                        onClick={() => void baixarPdf(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#C8A96A] bg-[#FAF3E0] px-2.5 py-1.5 text-[11px] font-bold text-[#7A5E24] hover:bg-[#F3E5BF]"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        {gerandoPdfId === p.id ? "Gerando..." : "PDF Ficha + Contrato"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => abrirEditar(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Remover "${p.nome}" definitivamente?`)) void remover(p.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Passo 1: Escolher tipo de curso / cadastro */}
      {seletorAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-[2px]"
          onClick={() => setSeletorAberto(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-bold text-[#0F2747]">Novo cadastro · Cursos ANRC</h2>
            <p className="mt-1 text-xs text-slate-500">
              Escolha o curso para abrir a ficha de inscrição específica (contrato e anexos).
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => abrirNovoComTipo("aluno", "socorrista_aph")}
                className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-left transition hover:border-emerald-400"
              >
                <p className="text-xs font-bold text-emerald-900">Socorrista APH</p>
                <p className="text-[10.5px] text-emerald-700">Ficha oficial ANRC</p>
              </button>
              <button
                type="button"
                onClick={() => abrirNovoComTipo("aluno", "bombeiro_civil")}
                className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-left transition hover:border-rose-400"
              >
                <p className="text-xs font-bold text-rose-900">Bombeiro Civil</p>
                <p className="text-[10.5px] text-rose-700">Ficha oficial ANRC</p>
              </button>
              <button
                type="button"
                onClick={() => abrirNovoComTipo("aluno", "reciclagem_aph")}
                className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-left transition hover:border-blue-400"
              >
                <p className="text-xs font-bold text-blue-900">Reciclagem APH</p>
                <p className="text-[10.5px] text-blue-700">Ficha de reciclagem ANRC</p>
              </button>
              <button
                type="button"
                onClick={() => abrirNovoComTipo("instrutor")}
                className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-left transition hover:border-amber-400"
              >
                <p className="text-xs font-bold text-amber-900">Instrutor / Docente</p>
                <p className="text-[10.5px] text-amber-700">Cadastro de instrutor</p>
              </button>
            </div>
            <div className="mt-4 flex justify-end">
              <Button variant="ghost" onClick={() => setSeletorAberto(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Passo 2: Ficha de Inscrição Completa + Anexos + Controle de Pagamentos */}
      {formAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/65 p-3 sm:p-5 backdrop-blur-[2px]"
          onClick={() => setFormAberto(false)}
        >
          <form
            onSubmit={aoSalvar}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-[#0F2747] px-6 py-4 text-white">
              <div>
                <h2 className="text-base font-bold">
                  {f.papel === "instrutor"
                    ? editId
                      ? "Editar Instrutor"
                      : "Novo Instrutor"
                    : `${editId ? "Editar Ficha" : "Ficha de Inscrição"} · ${TIPO_CURSO_LABEL[f.tipo_curso || "socorrista_aph"]}`}
                </h2>
                <p className="text-[11px] text-white/75">
                  ANJOS DA NOITE RESGATE E CURSOS LTDA-ME (ANRC) — todos os campos saem preenchidos no PDF
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormAberto(false)}
                className="rounded-lg p-1 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Corpo rolável */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              {/* 1. Curso & Turma (só aluno) */}
              {f.papel === "aluno" && (
                <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747]">
                    1. Curso, Turma e Inscrição
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-4">
                    <Field label="Curso *">
                      <Select
                        value={f.tipo_curso || "socorrista_aph"}
                        onChange={(e) => {
                          const novoTipo = e.target.value as TipoCursoAnrc;
                          setF((s) => ({
                            ...s,
                            tipo_curso: novoTipo,
                            qtd_parcelas: PARCELAS_POR_CURSO[novoTipo],
                            parcelas: criarParcelasPadrao(novoTipo, s.parcelas),
                          }));
                        }}
                      >
                        <option value="socorrista_aph">Socorrista APH</option>
                        <option value="bombeiro_civil">Bombeiro Civil</option>
                        <option value="reciclagem_aph">Reciclagem APH</option>
                      </Select>
                    </Field>
                    <Field label="Cidade do Curso">
                      <Input
                        value={f.cidade_curso || ""}
                        onChange={(e) => setF((s) => ({ ...s, cidade_curso: e.target.value }))}
                        placeholder="Natal"
                      />
                    </Field>
                    <Field label="Turma">
                      <Select
                        value={f.turma_id || ""}
                        onChange={(e) => {
                          const tid = e.target.value;
                          const t = turmas.items.find((x) => x.id === tid);
                          setF((s) => ({
                            ...s,
                            turma_id: tid,
                            turma_nome: t ? t.nome || t.codigo : "",
                          }));
                        }}
                      >
                        <option value="">
                          {turmas.items.length === 0
                            ? "Nenhuma turma criada ainda (crie em Turmas e Frequência)"
                            : "Selecionar turma..."}
                        </option>
                        {[...turmas.items]
                          .filter((t) => t.status !== "cancelada")
                          .sort((a, b) => {
                            const am = a.tipo_curso === f.tipo_curso ? 0 : 1;
                            const bm = b.tipo_curso === f.tipo_curso ? 0 : 1;
                            if (am !== bm) return am - bm;
                            return (a.nome || a.codigo).localeCompare(b.nome || b.codigo, "pt-BR");
                          })
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.nome || t.codigo}
                              {t.tipo_curso ? ` · ${TIPO_CURSO_LABEL[t.tipo_curso]}` : ""}
                              {t.data_inicio
                                ? ` (Início ${t.data_inicio.split("-").reverse().join("/")})`
                                : ""}
                            </option>
                          ))}
                      </Select>
                    </Field>
                    <Field label="Tamanho da Camisa">
                      <Select
                        value={f.tamanho_camisa || ""}
                        onChange={(e) => setF((s) => ({ ...s, tamanho_camisa: e.target.value }))}
                      >
                        {TAMANHOS_CAMISA.map((t) => (
                          <option key={t || "vazio"} value={t}>
                            {t || "Selecionar..."}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Conheci o curso através do">
                      <Select
                        value={f.como_conheceu || ""}
                        onChange={(e) =>
                          setF((s) => ({ ...s, como_conheceu: e.target.value as CurPessoa["como_conheceu"] }))
                        }
                      >
                        <option value="">Selecionar...</option>
                        <option value="instagram">Instagram</option>
                        <option value="indicacao">Indicação</option>
                        <option value="outro">Outro</option>
                      </Select>
                    </Field>
                    {f.como_conheceu === "outro" && (
                      <div className="sm:col-span-2">
                        <Field label="Qual outro canal?">
                          <Input
                            value={f.como_conheceu_outro || ""}
                            onChange={(e) => setF((s) => ({ ...s, como_conheceu_outro: e.target.value }))}
                          />
                        </Field>
                      </div>
                    )}
                    {f.tipo_curso === "reciclagem_aph" && (
                      <div className="sm:col-span-2">
                        <Field label="Certificado Anterior / Data da Formação (Reciclagem)">
                          <Input
                            value={f.certificado_anterior || ""}
                            onChange={(e) => setF((s) => ({ ...s, certificado_anterior: e.target.value }))}
                            placeholder="Ex: Cert. nº 1234 · 05/2024"
                          />
                        </Field>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* 2. Dados Pessoais & Endereço */}
              <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747]">
                  2. Dados Pessoais e Endereço
                </h3>
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <Field label="Nome Completo *">
                      <Input
                        value={f.nome}
                        onChange={(e) => setF((s) => ({ ...s, nome: e.target.value }))}
                        required
                      />
                    </Field>
                  </div>
                  <Field label="Profissão">
                    <Input
                      value={f.profissao || ""}
                      onChange={(e) => setF((s) => ({ ...s, profissao: e.target.value }))}
                    />
                  </Field>
                  <Field label="Data de Nascimento">
                    <Input
                      type="date"
                      value={f.data_nascimento || ""}
                      onChange={(e) => setF((s) => ({ ...s, data_nascimento: e.target.value }))}
                    />
                  </Field>
                  <Field label="CPF">
                    <Input
                      value={f.cpf}
                      onChange={(e) => setF((s) => ({ ...s, cpf: e.target.value }))}
                      placeholder="000.000.000-00"
                    />
                  </Field>
                  <Field label="Contatos (WhatsApp / Tel)">
                    <Input
                      value={f.telefone}
                      onChange={(e) => setF((s) => ({ ...s, telefone: e.target.value }))}
                      placeholder="(84) 99999-9999"
                    />
                  </Field>
                  <Field label="Tipo Sanguíneo">
                    <Select
                      value={f.tipo_sanguineo || ""}
                      onChange={(e) => setF((s) => ({ ...s, tipo_sanguineo: e.target.value }))}
                    >
                      {TIPOS_SANGUINEOS.map((ts) => (
                        <option key={ts || "vazio"} value={ts}>
                          {ts || "Selecionar..."}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Sexo">
                    <Select
                      value={f.sexo || ""}
                      onChange={(e) => setF((s) => ({ ...s, sexo: e.target.value as CurPessoa["sexo"] }))}
                    >
                      <option value="">Selecionar...</option>
                      <option value="masculino">Masculino</option>
                      <option value="feminino">Feminino</option>
                    </Select>
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="E-mail">
                      <Input
                        type="email"
                        value={f.email}
                        onChange={(e) => setF((s) => ({ ...s, email: e.target.value }))}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Nível de Escolaridade">
                      <Select
                        value={f.escolaridade || ""}
                        onChange={(e) =>
                          setF((s) => ({ ...s, escolaridade: e.target.value as CurPessoa["escolaridade"] }))
                        }
                      >
                        <option value="">Selecionar...</option>
                        <option value="fundamental">Fundamental</option>
                        <option value="medio">Médio</option>
                        <option value="superior">Superior</option>
                        <option value="incompleto">Incompleto</option>
                      </Select>
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Nome da Mãe">
                      <Input
                        value={f.mae || ""}
                        onChange={(e) => setF((s) => ({ ...s, mae: e.target.value }))}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Nome do Pai">
                      <Input
                        value={f.pai || ""}
                        onChange={(e) => setF((s) => ({ ...s, pai: e.target.value }))}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Rua">
                      <Input
                        value={f.rua || ""}
                        onChange={(e) => setF((s) => ({ ...s, rua: e.target.value }))}
                      />
                    </Field>
                  </div>
                  <Field label="Nº">
                    <Input
                      value={f.numero || ""}
                      onChange={(e) => setF((s) => ({ ...s, numero: e.target.value }))}
                    />
                  </Field>
                  <Field label="Bairro">
                    <Input
                      value={f.bairro || ""}
                      onChange={(e) => setF((s) => ({ ...s, bairro: e.target.value }))}
                    />
                  </Field>
                  <Field label="CEP">
                    <Input
                      value={f.cep || ""}
                      onChange={(e) => setF((s) => ({ ...s, cep: e.target.value }))}
                      placeholder="59000-000"
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Cidade">
                      <Input
                        value={f.cidade || ""}
                        onChange={(e) => setF((s) => ({ ...s, cidade: e.target.value }))}
                      />
                    </Field>
                  </div>
                  <Field label="UF">
                    <Input
                      value={f.uf || "RN"}
                      onChange={(e) => setF((s) => ({ ...s, uf: e.target.value.toUpperCase().slice(0, 2) }))}
                    />
                  </Field>
                </div>
              </section>

              {/* 3. Anexos (Foto 3x4, Certidão, Residência, RG/CPF, Outros) */}
              {f.papel === "aluno" && (
                <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747]">
                      3. Anexos do Aluno (Foto 3x4 sai automaticamente no PDF)
                    </h3>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {/* Foto 3x4 */}
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                      {f.foto_3x4_url ? (
                        <img
                          src={f.foto_3x4_url}
                          alt="Foto 3x4"
                          className="h-16 w-12 rounded-lg border border-slate-300 object-cover"
                        />
                      ) : (
                        <div className="grid h-16 w-12 shrink-0 place-items-center rounded-lg border border-dashed border-slate-300 bg-white text-slate-400">
                          <Camera className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-[#0F2747]">Foto 3x4</p>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={enviandoAnexo === "foto_3x4"}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void fazerUploadAnexo("foto_3x4", file);
                          }}
                          className="mt-1 w-full text-[11px]"
                        />
                        {f.foto_3x4_url && (
                          <a
                            href={f.foto_3x4_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 hover:underline"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Ver Foto ({f.foto_3x4_nome || "anexada"})
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Outros 4 documentos */}
                    {(
                      [
                        { k: "anexo_certidao", label: "Xerox: Registro de Nascimento ou Certidão de Casamento" },
                        { k: "anexo_residencia", label: "Xerox: Comprovante de Residência Atualizado" },
                        { k: "anexo_rg_cpf", label: "Xerox: CPF / RG" },
                        { k: "anexo_outros", label: "Outros Anexos (Certificado anterior, ASO, etc.)" },
                      ] as const
                    ).map((docItem) => {
                      const url = f[`${docItem.k}_url`];
                      const nomeArq = f[`${docItem.k}_nome`];
                      return (
                        <div
                          key={docItem.k}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                        >
                          <p className="flex items-center gap-1.5 font-bold text-[#0F2747]">
                            <Paperclip className="h-3.5 w-3.5 text-[#B8924A]" />
                            {docItem.label}
                          </p>
                          <input
                            type="file"
                            accept=".pdf,image/*"
                            disabled={enviandoAnexo === docItem.k}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) void fazerUploadAnexo(docItem.k, file);
                            }}
                            className="mt-1.5 w-full text-[11px]"
                          />
                          {url && (
                            <a
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" /> Ver anexo ({nomeArq || "arquivo"})
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 4. Pagamento (Mensalidade PIX/Boleto ou Cartão Mensal = parcelas + dia venc. | Pagamento único = só 1 caixa de comprovante) */}
              {f.papel === "aluno" && (() => {
                const isMensalidade =
                  f.forma_pagamento === "boleto_mensal" ||
                  f.forma_pagamento === "boleto_pix" ||
                  f.forma_pagamento === "cartao_mensal";
                return (
                  <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747]">
                      4. Pagamento
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-4">
                      <Field label="Forma de Pagamento">
                        <Select
                          value={f.forma_pagamento || "boleto_mensal"}
                          onChange={(e) => {
                            const forma = e.target.value as CurPessoa["forma_pagamento"];
                            const virouMensal =
                              forma === "boleto_mensal" ||
                              forma === "boleto_pix" ||
                              forma === "cartao_mensal";
                            setF((s) => ({
                              ...s,
                              forma_pagamento: forma,
                              dia_vencimento: virouMensal ? s.dia_vencimento || "10" : "",
                              situacao_pagamento: virouMensal ? s.situacao_pagamento || "pendente" : "quitado",
                            }));
                          }}
                        >
                          <option value="boleto_mensal">Mensalidade (PIX / Boleto)</option>
                          <option value="cartao_mensal">Mensalidade (Cartão de Crédito)</option>
                          <option value="cartao_credito">Cartão de Crédito (Valor Total)</option>
                          <option value="pix">PIX (À vista)</option>
                          <option value="avista_5">À vista com 5% de desconto</option>
                        </Select>
                      </Field>
                      <Field label="Valor Total do Curso (R$)">
                        <Input
                          type="number"
                          step="0.01"
                          value={f.valor_total_curso || 0}
                          onChange={(e) =>
                            setF((s) => ({ ...s, valor_total_curso: Number(e.target.value) || 0 }))
                          }
                        />
                      </Field>
                      {isMensalidade && (
                        <>
                          <Field label="Dia de Vencimento da Mensalidade">
                            <Select
                              value={f.dia_vencimento || "10"}
                              onChange={(e) =>
                                setF((s) => ({
                                  ...s,
                                  dia_vencimento: e.target.value as CurPessoa["dia_vencimento"],
                                }))
                              }
                            >
                              {Array.from({ length: 30 }, (_, idx) => {
                                const dia = String(idx + 1).padStart(2, "0");
                                return (
                                  <option key={dia} value={dia}>
                                    Dia {dia}
                                  </option>
                                );
                              })}
                            </Select>
                          </Field>
                          <Field label="Qtd. Parcelas">
                            <Input
                              type="number"
                              min={1}
                              max={PARCELAS_POR_CURSO[f.tipo_curso || "socorrista_aph"]}
                              value={f.qtd_parcelas || 1}
                              onChange={(e) =>
                                setF((s) => ({ ...s, qtd_parcelas: Number(e.target.value) || 1 }))
                              }
                            />
                          </Field>
                        </>
                      )}
                      <Field label="Situação Financeira">
                        <Select
                          value={f.situacao_pagamento || "pendente"}
                          onChange={(e) =>
                            setF((s) => ({
                              ...s,
                              situacao_pagamento: e.target.value as "pendente" | "quitado",
                            }))
                          }
                        >
                          <option value="pendente">Pendente</option>
                          <option value="quitado">Quitado</option>
                        </Select>
                      </Field>
                    </div>

                    {isMensalidade ? (
                      <>
                        <p className="rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-2 text-[11px] font-medium text-blue-800">
                          Alunos em <strong>Mensalidade (PIX / Boleto ou Cartão de Crédito)</strong> aparecem automaticamente na aba{" "}
                          <strong>Controle de Pagamentos</strong> para acompanhamento e baixa de cada parcela.
                        </p>
                        {/* Tabela de Parcelas (somente Boleto) */}
                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                          <table className="w-full text-left text-[11px]">
                            <thead className="bg-slate-50 font-bold uppercase text-slate-500">
                              <tr>
                                <th className="px-2.5 py-2">Parcela</th>
                                <th className="px-2.5 py-2">Valor (R$)</th>
                                <th className="px-2.5 py-2">Data</th>
                                <th className="px-2.5 py-2">Recebido por</th>
                                <th className="px-2.5 py-2 text-center">Pago</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {criarParcelasPadrao(f.tipo_curso || "socorrista_aph", f.parcelas)
                                .slice(0, Math.max(1, Number(f.qtd_parcelas) || PARCELAS_POR_CURSO[f.tipo_curso || "socorrista_aph"]))
                                .map((parc, idx) => (
                                  <tr key={parc.numero} className={parc.pago ? "bg-emerald-50/40" : ""}>
                                    <td className="px-2.5 py-1.5 font-bold text-[#0F2747]">{parc.numero}ª</td>
                                    <td className="px-2.5 py-1.5">
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={parc.valor || ""}
                                        onChange={(e) =>
                                          atualizarParcela(idx, { valor: Number(e.target.value) || 0 })
                                        }
                                        placeholder="0,00"
                                        className="w-24 rounded border border-slate-200 bg-white px-2 py-1"
                                      />
                                    </td>
                                    <td className="px-2.5 py-1.5">
                                      <input
                                        type="date"
                                        value={parc.data}
                                        onChange={(e) => atualizarParcela(idx, { data: e.target.value })}
                                        className="rounded border border-slate-200 bg-white px-2 py-1"
                                      />
                                    </td>
                                    <td className="px-2.5 py-1.5">
                                      <input
                                        value={parc.recebido_por}
                                        onChange={(e) =>
                                          atualizarParcela(idx, { recebido_por: e.target.value })
                                        }
                                        placeholder="Nome"
                                        className="w-36 rounded border border-slate-200 bg-white px-2 py-1"
                                      />
                                    </td>
                                    <td className="px-2.5 py-1.5 text-center">
                                      <input
                                        type="checkbox"
                                        checked={parc.pago}
                                        onChange={(e) => atualizarParcela(idx, { pago: e.target.checked })}
                                        className="h-4 w-4 accent-emerald-600"
                                      />
                                    </td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    ) : (
                      /* PIX / Cartão / À vista -> apenas 1 caixa limpa para anexar comprovante */
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                        <p className="flex items-center gap-1.5 font-bold text-[#0F2747]">
                          <Paperclip className="h-3.5 w-3.5 text-emerald-700" />
                          Comprovante de Pagamento (PIX / Cartão / Recibo)
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Anexe o comprovante do PIX ou recibo do cartão (PDF ou imagem).
                        </p>
                        <input
                          type="file"
                          accept=".pdf,image/*"
                          disabled={enviandoAnexo === "anexo_pagamento"}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void fazerUploadAnexo("anexo_pagamento", file);
                          }}
                          className="mt-2 w-full rounded-lg border border-dashed border-emerald-300 bg-white px-3 py-2 text-[11px]"
                        />
                        {f.anexo_pagamento_url && (
                          <a
                            href={f.anexo_pagamento_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Ver comprovante anexado ({f.anexo_pagamento_nome || "comprovante"})
                          </a>
                        )}
                      </div>
                    )}

                    <Field label="Anotações do Financeiro">
                      <textarea
                        rows={2}
                        value={f.anotacoes_financeiro || ""}
                        onChange={(e) => setF((s) => ({ ...s, anotacoes_financeiro: e.target.value }))}
                        placeholder="Observações sobre descontos, acordos ou pagamentos..."
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#C8A96A]"
                      />
                    </Field>
                  </section>
                );
              })()}
            </div>

            {/* Rodapé fixo */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-6 py-3.5">
              <div>
                {f.papel === "aluno" && editId && (
                  <button
                    type="button"
                    onClick={() =>
                      void baixarPdf({
                        ...f,
                        id: editId,
                        created_at: editCreatedAt || new Date().toISOString(),
                        updated_at: new Date().toISOString(),
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A96A] bg-[#FAF3E0] px-3.5 py-2 text-xs font-bold text-[#7A5E24] hover:bg-[#F3E5BF]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Imprimir / PDF Ficha + Contrato
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" onClick={() => setFormAberto(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={salvando || enviandoAnexo !== null}>
                  {salvando ? "Salvando..." : editId ? "Salvar alterações" : "Finalizar inscrição"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
