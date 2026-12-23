import { useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { toast } from "sonner";
import {
  Award,
  BookOpen,
  Clock,
  CreditCard,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { CampoMoeda } from "@/components/financeiro/campo-moeda";
import { moeda } from "@/components/financeiro/fin-shared-utils";
import { firebaseStorage } from "@/integrations/firebase/client";
import { useRealtimeCollection, type CurCurso } from "@/lib/corp-store";

export const Route = createFileRoute("/_authenticated/cursos/catalogo")({
  component: CursosCatalogoPage,
});

type CursoFormState = Omit<CurCurso, "id" | "created_at" | "updated_at">;

const FORM_INICIAL: CursoFormState = {
  nome: "",
  categoria: "Resgate & Emergência · ANRC",
  carga_horaria: 40,
  modalidade: "presencial",
  valor: 0,
  ativo: true,
  descricao: "",
  capa_url: "",
  capa_path: "",
  publico_alvo: "",
  prerequisitos: "",
  certificacao: "",
  parcelamento: "",
  observacoes: "",
};

const MODALIDADE_LABEL: Record<CurCurso["modalidade"], string> = {
  presencial: "Presencial",
  online: "Online",
  hibrido: "Híbrido",
};

const MAX_CAPA_BYTES = 10 * 1024 * 1024; // 10 MB

function gerarGradientePadrao(seed: string): string {
  const s = seed.toLowerCase();
  if (s.includes("bombeiro") || s.includes("incêndio") || s.includes("incendio")) {
    return "radial-gradient(circle at 82% 20%, rgba(239,68,68,0.34), transparent 46%), radial-gradient(circle at 18% 82%, rgba(216,185,120,0.34), transparent 52%), linear-gradient(135deg, #091527 0%, #1B2742 52%, #2B1E2E 100%)";
  }
  if (s.includes("reciclagem")) {
    return "radial-gradient(circle at 80% 22%, rgba(56,189,248,0.30), transparent 48%), radial-gradient(circle at 20% 80%, rgba(216,185,120,0.34), transparent 52%), linear-gradient(135deg, #071426 0%, #0E2B4C 55%, #163C63 100%)";
  }
  return "radial-gradient(circle at 80% 18%, rgba(216,185,120,0.40), transparent 46%), radial-gradient(circle at 18% 82%, rgba(16,185,129,0.26), transparent 50%), linear-gradient(135deg, #071426 0%, #102B4F 52%, #1B3B66 100%)";
}

function CursosCatalogoPage() {
  const { items, loading, salvar, remover } = useRealtimeCollection<CurCurso>("cur_cursos");

  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | "ativos" | "inativos">("todos");
  const [filtroModalidade, setFiltroModalidade] = useState<"todas" | CurCurso["modalidade"]>("todas");

  const [aberto, setAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editandoCreatedAt, setEditandoCreatedAt] = useState<string | undefined>(undefined);
  const [salvando, setSalvando] = useState(false);
  const [enviandoCapa, setEnviandoCapa] = useState(false);
  const [f, setF] = useState<CursoFormState>(FORM_INICIAL);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const quickCoverInputRef = useRef<HTMLInputElement | null>(null);
  const [cursoCapaRapida, setCursoCapaRapida] = useState<CurCurso | null>(null);

  const cursosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return items.filter((c) => {
      if (filtroStatus === "ativos" && !c.ativo) return false;
      if (filtroStatus === "inativos" && c.ativo) return false;
      if (filtroModalidade !== "todas" && c.modalidade !== filtroModalidade) return false;
      if (!q) return true;
      const texto = [
        c.nome,
        c.categoria,
        c.descricao,
        c.publico_alvo,
        c.certificacao,
        c.prerequisitos,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return texto.includes(q);
    });
  }, [items, busca, filtroStatus, filtroModalidade]);

  const abrirNovo = () => {
    setEditandoId(null);
    setEditandoCreatedAt(undefined);
    setF({ ...FORM_INICIAL });
    setAberto(true);
  };

  const abrirEdicao = (c: CurCurso) => {
    setEditandoId(c.id);
    setEditandoCreatedAt(c.created_at);
    setF({
      nome: c.nome || "",
      categoria: c.categoria || "",
      carga_horaria: Number(c.carga_horaria || 0),
      modalidade: c.modalidade || "presencial",
      valor: Number(c.valor || 0),
      ativo: c.ativo ?? true,
      descricao: c.descricao || "",
      capa_url: c.capa_url || "",
      capa_path: c.capa_path || "",
      publico_alvo: c.publico_alvo || "",
      prerequisitos: c.prerequisitos || "",
      certificacao: c.certificacao || "",
      parcelamento: c.parcelamento || "",
      observacoes: c.observacoes || "",
    });
    setAberto(true);
  };

  const uploadImagemCapa = async (
    file: File,
    pastaId: string,
  ): Promise<{ url: string; path: string }> => {
    if (!file.type.startsWith("image/")) {
      throw new Error("Selecione um arquivo de imagem (JPG, PNG ou WebP).");
    }
    if (file.size > MAX_CAPA_BYTES) {
      throw new Error("A imagem de capa deve ter no máximo 10 MB.");
    }
    const nomeSeguro = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `adscontrol/cursos-capas/${pastaId}/${Date.now()}-${nomeSeguro}`;
    const storageRef = ref(firebaseStorage, path);
    await uploadBytes(storageRef, file, { contentType: file.type });
    const url = await getDownloadURL(storageRef);
    return { url, path };
  };

  const aoSelecionarCapaModal = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setEnviandoCapa(true);
    try {
      const pastaId = editandoId || "novo";
      const { url, path } = await uploadImagemCapa(file, pastaId);
      setF((s) => ({ ...s, capa_url: url, capa_path: path }));
      toast.success("Imagem de capa anexada! Clique em Salvar para aplicar.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar imagem de capa.");
    } finally {
      setEnviandoCapa(false);
    }
  };

  const aoTrocarCapaRapida = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    const alvo = cursoCapaRapida;
    setCursoCapaRapida(null);
    if (!file || !alvo) return;

    const toastId = toast.loading(`Enviando capa para "${alvo.nome}"...`);
    try {
      const { url, path } = await uploadImagemCapa(file, alvo.id);
      if (alvo.capa_path && alvo.capa_path !== path) {
        deleteObject(ref(firebaseStorage, alvo.capa_path)).catch(() => {});
      }
      await salvar({
        ...alvo,
        capa_url: url,
        capa_path: path,
      });
      toast.success("Imagem de fundo atualizada!", { id: toastId });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar capa.", { id: toastId });
    }
  };

  const aoRemoverCapaModal = () => {
    setF((s) => ({ ...s, capa_url: "", capa_path: "" }));
  };

  const aoSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.nome.trim()) {
      toast.error("Informe o nome do curso.");
      return;
    }
    setSalvando(true);
    try {
      const payload: Partial<CurCurso> & CursoFormState = {
        nome: f.nome.trim(),
        categoria: f.categoria.trim() || "Capacitação",
        carga_horaria: Math.max(0, Number(f.carga_horaria) || 0),
        modalidade: f.modalidade,
        valor: Math.max(0, Number(f.valor) || 0),
        ativo: Boolean(f.ativo),
        descricao: (f.descricao || "").trim(),
        capa_url: (f.capa_url || "").trim(),
        capa_path: (f.capa_path || "").trim(),
        publico_alvo: (f.publico_alvo || "").trim(),
        prerequisitos: (f.prerequisitos || "").trim(),
        certificacao: (f.certificacao || "").trim(),
        parcelamento: (f.parcelamento || "").trim(),
        observacoes: (f.observacoes || "").trim(),
      };

      if (editandoId) {
        await salvar({ ...payload, id: editandoId, created_at: editandoCreatedAt });
        toast.success("Curso atualizado com sucesso!");
      } else {
        await salvar(payload);
        toast.success("Curso cadastrado em tempo real!");
      }
      setAberto(false);
    } catch {
      toast.error("Erro ao salvar curso. Verifique suas permissões e tente novamente.");
    } finally {
      setSalvando(false);
    }
  };

  const aoExcluir = async (c: CurCurso) => {
    if (!window.confirm(`Remover o curso "${c.nome}" do catálogo?`)) return;
    try {
      if (c.capa_path) {
        deleteObject(ref(firebaseStorage, c.capa_path)).catch(() => {});
      }
      await remover(c.id);
      toast.success("Curso removido do catálogo.");
    } catch {
      toast.error("Erro ao remover curso.");
    }
  };

  const ativosCount = items.filter((c) => c.ativo).length;

  return (
    <div className="space-y-5">
      {/* Input oculto para troca rápida de capa direto no card */}
      <input
        ref={quickCoverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void aoTrocarCapaRapida(e)}
      />

      {/* Cabeçalho */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <BookOpen className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">Catálogo de Cursos</h1>
            <p className="text-xs text-slate-500">
              {items.length} curso(s) cadastrado(s) · {ativosCount} ativo(s) · atualização em tempo real
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={abrirNovo}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Novo curso
        </button>
      </header>

      {/* Barra de busca e filtros */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome do curso, área, certificação ou ementa..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none transition focus:border-[#0F2747] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["todos", "ativos", "inativos"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFiltroStatus(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition ${
                filtroStatus === st
                  ? "bg-[#0F2747] text-[#DFC487] shadow-2xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          value={filtroModalidade}
          onChange={(e) => setFiltroModalidade(e.target.value as "todas" | CurCurso["modalidade"])}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0F2747]"
        >
          <option value="todas">Todas modalidades</option>
          <option value="presencial">Presencial</option>
          <option value="online">Online</option>
          <option value="hibrido">Híbrido</option>
        </select>
      </div>

      {/* Grade de Cards Executivos */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-xs text-slate-400 shadow-2xs">
          Carregando catálogo de cursos…
        </div>
      ) : cursosFiltrados.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-2xs">
          <BookOpen className="mx-auto mb-2.5 h-8 w-8 text-slate-300" />
          <p className="text-sm font-semibold text-[#0F2747]">
            {items.length === 0 ? "Nenhum curso cadastrado ainda" : "Nenhum curso encontrado com esse filtro"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {items.length === 0
              ? "Clique em + Novo curso para criar o primeiro card com foto de capa e ementa completa."
              : "Tente limpar a busca ou alterar o filtro de status/modalidade."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {cursosFiltrados.map((c) => {
            const temCapa = Boolean(c.capa_url?.trim());
            return (
              <article
                key={c.id}
                className="group relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-[#C8A96A]/40 bg-[#0B1E38] shadow-md transition hover:-translate-y-0.5 hover:border-[#D8B978] hover:shadow-xl"
              >
                {/* Imagem de fundo ou gradiente executivo padrão */}
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.03]"
                  style={{
                    backgroundImage: temCapa
                      ? `url("${c.capa_url}")`
                      : gerarGradientePadrao(`${c.nome} ${c.categoria}`),
                  }}
                />
                {/* Camada escura degradê para leitura perfeita */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: temCapa
                      ? "linear-gradient(180deg, rgba(7,20,38,0.52) 0%, rgba(7,20,38,0.78) 48%, rgba(7,20,38,0.96) 100%)"
                      : "linear-gradient(180deg, rgba(7,20,38,0.35) 0%, rgba(7,20,38,0.75) 55%, rgba(7,20,38,0.95) 100%)",
                  }}
                />

                {/* Conteúdo do Card */}
                <div className="relative z-10 flex h-full flex-col justify-between gap-4 p-5">
                  {/* Topo: Badges + Ações rápidas */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-xs ${
                          c.ativo
                            ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                            : "border-slate-400/40 bg-slate-500/25 text-slate-200"
                        }`}
                      >
                        {c.ativo ? "Ativo" : "Inativo"}
                      </span>
                      <span className="rounded-full border border-[#D8B978]/45 bg-[#D8B978]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#F5E4BC] backdrop-blur-xs">
                        {MODALIDADE_LABEL[c.modalidade] || c.modalidade}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="Trocar imagem de fundo"
                        onClick={() => {
                          setCursoCapaRapida(c);
                          quickCoverInputRef.current?.click();
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/35 px-2 py-1.5 text-[11px] font-semibold text-white/90 backdrop-blur-xs transition hover:border-[#D8B978]/60 hover:bg-black/55 hover:text-[#F5E4BC]"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Editar curso"
                        onClick={() => abrirEdicao(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/35 px-2.5 py-1.5 text-[11px] font-semibold text-white/90 backdrop-blur-xs transition hover:border-[#D8B978]/60 hover:bg-black/55 hover:text-[#F5E4BC]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </button>
                      <button
                        type="button"
                        title="Excluir curso"
                        onClick={() => void aoExcluir(c)}
                        className="inline-flex items-center rounded-lg border border-rose-400/30 bg-rose-950/50 p-1.5 text-rose-200 backdrop-blur-xs transition hover:bg-rose-600/80 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Meio: Categoria, Nome, Descrição e Metadados */}
                  <div className="space-y-2.5">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#D8B978]">
                        {c.categoria || "Capacitação"}
                      </p>
                      <h2 className="mt-1 text-lg font-bold leading-snug text-white">
                        {c.nome}
                      </h2>
                    </div>

                    {c.descricao?.trim() && (
                      <p className="line-clamp-3 text-xs leading-relaxed text-slate-200/90">
                        {c.descricao.trim()}
                      </p>
                    )}

                    {(c.publico_alvo?.trim() || c.certificacao?.trim() || c.prerequisitos?.trim()) && (
                      <div className="space-y-1 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-[11px] text-slate-200 backdrop-blur-xs">
                        {c.publico_alvo?.trim() && (
                          <div className="flex items-start gap-1.5">
                            <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D8B978]" />
                            <span>
                              <strong className="text-white/90">Público:</strong> {c.publico_alvo.trim()}
                            </span>
                          </div>
                        )}
                        {c.certificacao?.trim() && (
                          <div className="flex items-start gap-1.5">
                            <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D8B978]" />
                            <span>
                              <strong className="text-white/90">Certificação:</strong> {c.certificacao.trim()}
                            </span>
                          </div>
                        )}
                        {c.prerequisitos?.trim() && (
                          <div className="text-slate-300/90">
                            <strong className="text-white/90">Pré-requisitos:</strong> {c.prerequisitos.trim()}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Rodapé: Carga Horária, Parcelamento e Investimento */}
                  <div className="flex items-end justify-between gap-3 border-t border-white/15 pt-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      <div>
                        <span className="flex items-center gap-1 text-[10.5px] text-slate-300/75">
                          <Clock className="h-3 w-3 text-[#D8B978]" /> Carga horária
                        </span>
                        <strong className="font-bold text-white">{c.carga_horaria}h</strong>
                      </div>
                      {c.parcelamento?.trim() && (
                        <div>
                          <span className="flex items-center gap-1 text-[10.5px] text-slate-300/75">
                            <CreditCard className="h-3 w-3 text-[#D8B978]" /> Condições
                          </span>
                          <strong className="font-semibold text-white">{c.parcelamento.trim()}</strong>
                        </div>
                      )}
                    </div>

                    <div className="text-right">
                      <span className="block text-[10.5px] text-slate-300/75">Investimento</span>
                      <strong className="text-base font-bold tabular-nums text-[#DFC487]">
                        {c.valor > 0 ? moeda(c.valor) : "Gratuito / Interno"}
                      </strong>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Completo (Criar e Editar) */}
      <Modal
        open={aberto}
        onClose={() => setAberto(false)}
        closeOnBackdrop={false}
        title={editandoId ? "Editar curso / capacitação" : "Novo curso / capacitação"}
        size="xl"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-cur-cat" loading={salvando} disabled={salvando || enviandoCapa}>
              {editandoId ? "Salvar alterações" : "Cadastrar curso"}
            </Button>
          </>
        }
      >
        <form id="form-cur-cat" onSubmit={(e) => void aoSalvar(e)} className="grid gap-5 lg:grid-cols-3">
          {/* Coluna Esquerda (2/3): Informações completas */}
          <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-2">
            <div className="sm:col-span-2">
              <Field label="Nome do curso" required>
                <Input
                  value={f.nome}
                  onChange={(e) => setF((s) => ({ ...s, nome: e.target.value }))}
                  placeholder="Ex: Socorrista APH, Bombeiro Profissional Civil, Reciclagem APH..."
                />
              </Field>
            </div>

            <Field label="Área / Categoria">
              <Input
                value={f.categoria}
                onChange={(e) => setF((s) => ({ ...s, categoria: e.target.value }))}
                placeholder="Ex: Resgate & Emergência · ANRC"
              />
            </Field>

            <Field label="Modalidade">
              <Select
                value={f.modalidade}
                onChange={(e) => setF((s) => ({ ...s, modalidade: e.target.value as CurCurso["modalidade"] }))}
              >
                <option value="presencial">Presencial</option>
                <option value="online">Online</option>
                <option value="hibrido">Híbrido</option>
              </Select>
            </Field>

            <Field label="Carga horária (horas)">
              <Input
                type="number"
                min={0}
                value={f.carga_horaria}
                onChange={(e) => setF((s) => ({ ...s, carga_horaria: Number(e.target.value) }))}
              />
            </Field>

            <Field label="Valor / Investimento (R$)">
              <CampoMoeda
                aria-label="Valor do curso"
                valor={f.valor}
                onValor={(v) => setF((s) => ({ ...s, valor: v ?? 0 }))}
              />
            </Field>

            <Field label="Parcelamento / Condições">
              <Input
                value={f.parcelamento || ""}
                onChange={(e) => setF((s) => ({ ...s, parcelamento: e.target.value }))}
                placeholder="Ex: Até 5x sem juros · PIX ou Cartão"
              />
            </Field>

            <Field label="Status no catálogo">
              <Select
                value={f.ativo ? "ativo" : "inativo"}
                onChange={(e) => setF((s) => ({ ...s, ativo: e.target.value === "ativo" }))}
              >
                <option value="ativo">Ativo (disponível para matrículas)</option>
                <option value="inativo">Inativo (arquivado)</option>
              </Select>
            </Field>

            <Field label="Público-alvo">
              <Input
                value={f.publico_alvo || ""}
                onChange={(e) => setF((s) => ({ ...s, publico_alvo: e.target.value }))}
                placeholder="Ex: Maiores de 18 anos, profissionais de saúde..."
              />
            </Field>

            <Field label="Certificação">
              <Input
                value={f.certificacao || ""}
                onChange={(e) => setF((s) => ({ ...s, certificacao: e.target.value }))}
                placeholder="Ex: Certificado + Carteirinha ANRC"
              />
            </Field>

            <div className="sm:col-span-2">
              <Field label="Pré-requisitos">
                <Input
                  value={f.prerequisitos || ""}
                  onChange={(e) => setF((s) => ({ ...s, prerequisitos: e.target.value }))}
                  placeholder="Ex: Ensino Fundamental completo, RG, CPF, foto 3x4..."
                />
              </Field>
            </div>

            <div className="sm:col-span-2">
              <Field label="Descrição / Ementa do curso">
                <textarea
                  rows={3}
                  value={f.descricao}
                  onChange={(e) => setF((s) => ({ ...s, descricao: e.target.value }))}
                  placeholder="Descreva o conteúdo programático, aulas práticas e diferenciais do curso..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-[#0F2747]"
                />
              </Field>
            </div>

            <div className="sm:col-span-2">
              <Field label="Observações internas (opcional)">
                <Input
                  value={f.observacoes || ""}
                  onChange={(e) => setF((s) => ({ ...s, observacoes: e.target.value }))}
                  placeholder="Notas internas da coordenação, material incluso, fardamento..."
                />
              </Field>
            </div>
          </div>

          {/* Coluna Direita (1/3): Imagem de Fundo do Card + Prévia ao Vivo */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="space-y-3">
              <div>
                <h3 className="text-xs font-bold text-[#0F2747]">Imagem de fundo do card</h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Anexe uma foto (JPG, PNG ou WebP até 10 MB) para personalizar o fundo do card no catálogo.
                </p>
              </div>

              {/* Prévia em tempo real do card */}
              <div className="relative h-48 overflow-hidden rounded-xl border border-[#C8A96A]/50 bg-[#0B1E38] shadow-sm">
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: f.capa_url?.trim()
                      ? `url("${f.capa_url}")`
                      : gerarGradientePadrao(`${f.nome} ${f.categoria}`),
                  }}
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(7,20,38,0.45) 0%, rgba(7,20,38,0.78) 55%, rgba(7,20,38,0.95) 100%)",
                  }}
                />
                <div className="relative z-10 flex h-full flex-col justify-between p-3.5 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-[#D8B978]/50 bg-[#D8B978]/20 px-2 py-0.5 text-[10px] font-semibold text-[#F5E4BC]">
                      {MODALIDADE_LABEL[f.modalidade]}
                    </span>
                    {f.capa_url && (
                      <button
                        type="button"
                        onClick={aoRemoverCapaModal}
                        title="Remover imagem de fundo"
                        className="rounded-md bg-black/50 p-1 text-white/80 hover:bg-rose-600 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#D8B978]">
                      {f.categoria || "Capacitação"}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug">
                      {f.nome.trim() || "Nome do curso"}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-[#DFC487]">
                      {f.carga_horaria || 0}h · {f.valor > 0 ? moeda(f.valor) : "Gratuito / Interno"}
                    </p>
                  </div>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void aoSelecionarCapaModal(e)}
              />

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={enviandoCapa}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#C8A96A]/60 bg-[#0F2747] px-3 py-2 text-xs font-semibold text-[#DFC487] transition hover:brightness-110 disabled:opacity-50"
                >
                  <ImagePlus className="h-4 w-4" />
                  {enviandoCapa ? "Enviando imagem..." : f.capa_url ? "Trocar imagem de fundo" : "Anexar imagem de fundo"}
                </button>
                {f.capa_url && (
                  <button
                    type="button"
                    onClick={aoRemoverCapaModal}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Remover imagem (usar padrão)
                  </button>
                )}
              </div>
            </div>

            <p className="mt-4 text-[10.5px] leading-relaxed text-slate-400">
              Dica: fotos horizontais (16:9) ficam ainda melhores no card. Aplicamos automaticamente um degradê azul-marinho para manter os textos sempre legíveis.
            </p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
