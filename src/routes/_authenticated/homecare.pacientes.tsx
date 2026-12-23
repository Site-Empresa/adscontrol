import { useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Boxes,
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  FileText,
  FolderArchive,
  MapPin,
  Pencil,
  Phone,
  Plus,
  QrCode,
  Search,
  Siren,
  Stethoscope,
  Trash2,
  Truck,
  Upload,
  User,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { deleteObject, getDownloadURL, ref as storageRef, uploadBytes } from "firebase/storage";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { firebaseStorage } from "@/integrations/firebase/client";
import { useAuthContext } from "@/lib/auth-store";
import { hoje, moeda } from "@/components/financeiro/fin-shared-utils";
import { PadFormModal } from "@/components/homecare/pad-form-modal";
import { DocumentoFormModal } from "@/components/homecare/documento-form-modal";
import {
  CATEGORIA_DOC_LABEL,
  CATEGORIA_RD_LABEL,
  COMPLEXIDADE_LABEL,
  normalizarStatusRd,
  registrarAuditoria,
  STATUS_CHAMADO_LABEL,
  STATUS_EQUIPAMENTO_LABEL,
  STATUS_PACIENTE_LABEL,
  STATUS_PAD_LABEL,
  STATUS_REPOSICAO_LABEL,
  useHcCollection,
  type HcChamado,
  type HcDocumento,
  type HcEquipamento,
  type HcInventarioDomiciliar,
  type HcPaciente,
  type HcPad,
  type HcRd,
  type StatusPaciente,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/pacientes")({
  component: PacientesHomeCarePage,
});

type AbaDetalhe =
  | "resumo"
  | "pad"
  | "inventario"
  | "equipamentos"
  | "rds"
  | "chamados"
  | "documentos";

function fmtData(d?: string) {
  if (!d) return "—";
  return /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10).split("-").reverse().join("/") : d;
}

function calcularIdade(nasc?: string): number | null {
  if (!nasc || !/^\d{4}-\d{2}-\d{2}/.test(nasc)) return null;
  const [y, m, d] = nasc.slice(0, 10).split("-").map(Number);
  const now = new Date();
  let idade = now.getFullYear() - y;
  const mesDiff = now.getMonth() + 1 - m;
  if (mesDiff < 0 || (mesDiff === 0 && now.getDate() < d)) idade--;
  return idade >= 0 && idade < 130 ? idade : null;
}

function diasDesde(iso?: string): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return null;
  const a = new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${hoje()}T00:00:00Z`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.round((b - a) / 86400000));
}

function iniciais(nome: string) {
  return (
    nome
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "PC"
  );
}

function PacientesHomeCarePage() {
  const navigate = useNavigate();
  const { isMaster, perfil, temPermissao } = useAuthContext();
  const podeInativar = isMaster || temPermissao("homecare_adm");
  const pacientes = useHcCollection<HcPaciente>("pacientes");
  const pads = useHcCollection<HcPad>("pads");
  const rds = useHcCollection<HcRd>("rds");
  const inventario = useHcCollection<HcInventarioDomiciliar>("inventario_domiciliar");
  const equipamentos = useHcCollection<HcEquipamento>("equipamentos");
  const chamados = useHcCollection<HcChamado>("chamados");
  const documentos = useHcCollection<HcDocumento>("documentos");

  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState<"todos" | StatusPaciente>("ativo");
  const [pacienteAbertoId, setPacienteAbertoId] = useState<string | null>(null);
  const [abaDetalhe, setAbaDetalhe] = useState<AbaDetalhe>("resumo");
  const [buscaInv, setBuscaInv] = useState("");

  // Modal Novo / Editar Paciente
  const [modalAberto, setModalAberto] = useState(false);
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [editCreatedAt, setEditCreatedAt] = useState<string | undefined>(undefined);
  const [salvando, setSalvando] = useState(false);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const fotoInputRef = useRef<HTMLInputElement | null>(null);

  // Modal Anexar / Editar PAD do Paciente
  const [padModalAberto, setPadModalAberto] = useState(false);
  const [padEditando, setPadEditando] = useState<HcPad | null>(null);
  const [padPacienteAlvo, setPadPacienteAlvo] = useState<HcPaciente | null>(null);

  const abrirNovoPad = (pac: HcPaciente) => {
    setPadPacienteAlvo(pac);
    setPadEditando(null);
    setPadModalAberto(true);
  };

  const abrirEditarPad = (pac: HcPaciente, pad: HcPad) => {
    setPadPacienteAlvo(pac);
    setPadEditando(pad);
    setPadModalAberto(true);
  };

  // Modal Anexar / Editar Documento do Paciente
  const [docModalAberto, setDocModalAberto] = useState(false);
  const [docEditando, setDocEditando] = useState<HcDocumento | null>(null);
  const [docPacienteAlvo, setDocPacienteAlvo] = useState<HcPaciente | null>(null);

  const abrirNovoDoc = (pac: HcPaciente) => {
    setDocPacienteAlvo(pac);
    setDocEditando(null);
    setDocModalAberto(true);
  };

  const abrirEditarDoc = (pac: HcPaciente, doc: HcDocumento) => {
    setDocPacienteAlvo(pac);
    setDocEditando(doc);
    setDocModalAberto(true);
  };

  // Modal de Justificativa de Inativação (liberado para ADM Home Care e ADM Master)
  const [pacInativando, setPacInativando] = useState<HcPaciente | null>(null);
  const [motivoInativacao, setMotivoInativacao] = useState("");
  const [salvandoInativacao, setSalvandoInativacao] = useState(false);

  const abrirModalInativar = (p: HcPaciente) => {
    if (!podeInativar) {
      toast.error("Sem permissão para inativar pacientes.");
      return;
    }
    setPacInativando(p);
    setMotivoInativacao("");
  };

  const confirmarInativacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pacInativando) return;
    const motivoLimpo = motivoInativacao.trim();
    if (motivoLimpo.length < 5) {
      toast.error("Informe uma justificativa com pelo menos 5 caracteres para inativar o paciente.");
      return;
    }
    setSalvandoInativacao(true);
    try {
      const agora = new Date().toISOString();
      const operador = perfil?.nome || (isMaster ? "ADM Master" : "ADM Home Care");
      const { id, created_at, updated_at: _u, ...resto } = pacInativando;
      await pacientes.salvar({
        ...resto,
        status: "inativo",
        motivo_inativacao: motivoLimpo,
        inativado_em: agora,
        inativado_por: operador,
        id,
        created_at,
      });
      void registrarAuditoria({
        setor: "Home Care ADM",
        modulo: "Pacientes",
        acao: "Inativar paciente",
        protocolo: pacInativando.cpf || pacInativando.id,
        detalhe: `Paciente ${pacInativando.nome} inativado por ${operador}. Justificativa: ${motivoLimpo}`,
        usuario: operador,
      });
      toast.success(`Paciente "${pacInativando.nome}" inativado com justificativa registrada.`);
      setPacInativando(null);
      setMotivoInativacao("");
    } catch (err) {
      toast.error((err as Error).message || "Erro ao inativar paciente.");
    } finally {
      setSalvandoInativacao(false);
    }
  };

  // Reativar paciente (exclusivo ADM Master)
  const reativarPacienteMaster = async (p: HcPaciente) => {
    if (!isMaster) {
      toast.error("Apenas o ADM Master pode reativar pacientes.");
      return;
    }
    if (!window.confirm(`Deseja reativar o paciente "${p.nome}" para a lista de Ativos?`)) {
      return;
    }
    try {
      const { id, created_at, updated_at: _u, ...resto } = p;
      await pacientes.salvar({
        ...resto,
        status: "ativo",
        motivo_inativacao: "",
        inativado_em: "",
        inativado_por: "",
        id,
        created_at,
      });
      void registrarAuditoria({
        setor: "Home Care ADM",
        modulo: "Pacientes",
        acao: "Reativar paciente",
        protocolo: p.cpf || p.id,
        detalhe: `Paciente ${p.nome} reativado para Ativo pelo ADM Master.`,
        usuario: perfil?.nome || "ADM Master",
      });
      toast.success(`Paciente "${p.nome}" reativado com sucesso.`);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao reativar paciente.");
    }
  };

  const excluirPacienteMaster = async (p: HcPaciente) => {
    if (!isMaster) {
      toast.error("Apenas o ADM Master pode excluir pacientes.");
      return;
    }
    if (
      !window.confirm(
        `ATENÇÃO (ADM Master): Deseja excluir permanentemente o cadastro do paciente "${p.nome}"? Esta ação não pode ser desfeita.`
      )
    ) {
      return;
    }
    try {
      await pacientes.remover(p.id);
      if (pacienteAbertoId === p.id) setPacienteAbertoId(null);
      void registrarAuditoria({
        setor: "Home Care ADM",
        modulo: "Pacientes",
        acao: "Excluir paciente",
        protocolo: p.cpf || p.id,
        detalhe: `Cadastro do paciente ${p.nome} excluído permanentemente pelo ADM Master.`,
        usuario: perfil?.nome || "ADM Master",
      });
      toast.success(`Paciente "${p.nome}" excluído permanentemente.`);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao excluir paciente.");
    }
  };

  const [f, setF] = useState<Omit<HcPaciente, "id" | "created_at" | "updated_at">>({
    nome: "",
    cpf: "",
    data_nascimento: "",
    convenio: "",
    carteirinha: "",
    telefone: "",
    email: "",
    responsavel: "",
    responsavel_telefone: "",
    endereco: "",
    cidade: "NATAL",
    uf: "RN",
    foto_url: "",
    foto_path: "",
    status: "ativo",
    observacoes: "",
  });

  // Dados agregados por paciente
  const resumoPorPaciente = useMemo(() => {
    const mapa = new Map<
      string,
      {
        pads: HcPad[];
        padVigente: HcPad | null;
        rds: HcRd[];
        rdsAndamento: number;
        ultimaEntrega: string | null;
        invLotes: HcInventarioDomiciliar[];
        invTotalUnidades: number;
        equips: HcEquipamento[];
        chamados: HcChamado[];
        chamadosAbertos: number;
        docs: HcDocumento[];
        alertas: string[];
      }
    >();

    for (const p of pacientes.items) {
      const pPads = pads.items.filter((x) => x.paciente_id === p.id);
      const padVigente = pPads.find((x) => x.status === "ativo") || null;

      const pRds = rds.items.filter((x) => x.paciente_id === p.id);
      const rdsAndamento = pRds.filter((x) =>
        ["aprovada", "em_separacao", "separada", "conferida", "aguardando_saida", "em_rota"].includes(
          normalizarStatusRd(x.status),
        ),
      ).length;

      const entregues = pRds
        .filter((x) => ["entregue", "finalizada"].includes(normalizarStatusRd(x.status)))
        .map((x) => x.entregue_em || x.updated_at || x.created_at)
        .filter(Boolean)
        .sort((a, b) => b.localeCompare(a));
      const ultimaEntrega = entregues[0] || null;

      const invLotes = inventario.items.filter((x) => x.paciente_id === p.id);
      const invTotalUnidades = invLotes.reduce((acc, x) => acc + Number(x.quantidade || 0), 0);

      const pEquips = equipamentos.items.filter((x) => x.paciente_id === p.id);
      const pChamados = chamados.items.filter((x) => x.paciente_id === p.id);
      const chamadosAbertos = pChamados.filter(
        (x) => x.status === "aberto" || x.status === "em_andamento",
      ).length;
      const pDocs = documentos.items.filter((x) => x.paciente_id === p.id);

      const alertas: string[] = [];
      if (!padVigente) alertas.push("Sem PAD/PID vigente");
      if (rdsAndamento > 0) alertas.push(`${rdsAndamento} RD em andamento`);
      if (chamadosAbertos > 0) alertas.push(`${chamadosAbertos} chamado aberto`);

      mapa.set(p.id, {
        pads: pPads,
        padVigente,
        rds: pRds,
        rdsAndamento,
        ultimaEntrega,
        invLotes,
        invTotalUnidades,
        equips: pEquips,
        chamados: pChamados,
        chamadosAbertos,
        docs: pDocs,
        alertas,
      });
    }
    return mapa;
  }, [
    pacientes.items,
    pads.items,
    rds.items,
    inventario.items,
    equipamentos.items,
    chamados.items,
    documentos.items,
  ]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return pacientes.items
      .filter((p) => {
        if (statusFiltro !== "todos" && p.status !== statusFiltro) return false;
        if (!q) return true;
        return `${p.nome} ${p.cpf} ${p.responsavel} ${p.cidade} ${p.convenio}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
  }, [pacientes.items, busca, statusFiltro]);

  const pacienteAtivo = useMemo(
    () => pacientes.items.find((p) => p.id === pacienteAbertoId) || null,
    [pacientes.items, pacienteAbertoId],
  );

  const abrirNovo = () => {
    setEditId(undefined);
    setEditCreatedAt(undefined);
    setF({
      nome: "",
      cpf: "",
      data_nascimento: "",
      convenio: "",
      carteirinha: "",
      telefone: "",
      email: "",
      responsavel: "",
      responsavel_telefone: "",
      endereco: "",
      cidade: "NATAL",
      uf: "RN",
      foto_url: "",
      foto_path: "",
      status: "ativo",
      observacoes: "",
    });
    setModalAberto(true);
  };

  const abrirEditar = (p: HcPaciente) => {
    setEditId(p.id);
    setEditCreatedAt(p.created_at);
    setF({
      codigo: p.codigo,
      nome: p.nome,
      cpf: p.cpf || "",
      data_nascimento: p.data_nascimento || "",
      convenio: p.convenio || "",
      carteirinha: p.carteirinha || "",
      telefone: p.telefone || "",
      email: p.email || "",
      responsavel: p.responsavel || "",
      responsavel_telefone: p.responsavel_telefone || "",
      endereco: p.endereco || "",
      cidade: p.cidade || "",
      uf: p.uf || "RN",
      foto_url: p.foto_url || "",
      foto_path: p.foto_path || "",
      status: p.status || "ativo",
      observacoes: p.observacoes || "",
    });
    setModalAberto(true);
  };

  const enviarFotoPaciente = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("A foto deve ter no máximo 5 MB.");
      return;
    }
    setEnviandoFoto(true);
    try {
      const safe = file.name.replace(/[^\w.-]/g, "_");
      const path = `adscontrol/pacientes-fotos/${Date.now()}-${safe}`;
      const r = storageRef(firebaseStorage, path);
      await uploadBytes(r, file);
      const url = await getDownloadURL(r);
      setF((s) => ({ ...s, foto_url: url, foto_path: path }));
      toast.success("Foto do paciente anexada!");
    } catch {
      toast.error("Erro ao enviar foto. Tente novamente.");
    } finally {
      setEnviandoFoto(false);
    }
  };

  const aoSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.nome.trim()) {
      toast.error("Informe o nome completo do paciente.");
      return;
    }
    setSalvando(true);
    try {
      await pacientes.salvar({
        ...f,
        id: editId,
        created_at: editCreatedAt,
        nome: f.nome.trim(),
      });
      toast.success(editId ? "Paciente atualizado em tempo real!" : "Paciente cadastrado em tempo real!");
      setModalAberto(false);
    } catch {
      toast.error("Erro ao salvar paciente.");
    } finally {
      setSalvando(false);
    }
  };

  const baixarTodosJson = () => {
    const payload = {
      sistema: "ADS CONTROL · Pacientes Home Care",
      exportado_em: new Date().toISOString(),
      total_pacientes: pacientes.items.length,
      pacientes: pacientes.items.map((p) => {
        const res = resumoPorPaciente.get(p.id);
        return {
          cadastro: p,
          pads: res?.pads || [],
          inventario_domiciliar: res?.invLotes || [],
          rds: res?.rds || [],
          equipamentos: res?.equips || [],
          chamados: res?.chamados || [],
          documentos: res?.docs || [],
        };
      }),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ADS-CONTROL-Pacientes-${hoje()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("JSON completo de todos os pacientes baixado!");
  };

  // =========================================================================
  // BANNER AZUL-MARINHO REUTILIZÁVEL (usado nos cards da lista e no detalhe)
  // =========================================================================
  const renderCardEscuroPaciente = (p: HcPaciente, modoDetalhe = false) => {
    const res = resumoPorPaciente.get(p.id);
    const idade = calcularIdade(p.data_nascimento);
    const alertas = res?.alertas || [];
    return (
      <div
        key={p.id}
        className="overflow-hidden rounded-2xl border border-[#1E3A5F] shadow-md transition hover:border-[#C8A96A]/70"
        style={{
          background: "linear-gradient(135deg, #09172B 0%, #0F2747 65%, #163661 100%)",
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4 p-5 text-white">
          {/* Esquerda: Avatar + Nome + Dados */}
          <div
            onClick={() => {
              if (!modoDetalhe) {
                setPacienteAbertoId(p.id);
                setAbaDetalhe("resumo");
              }
            }}
            className={`flex min-w-[260px] flex-1 items-start gap-4 ${!modoDetalhe ? "cursor-pointer" : ""}`}
          >
            <div className="relative shrink-0">
              {p.foto_url ? (
                <img
                  src={p.foto_url}
                  alt={p.nome}
                  className="h-14 w-14 rounded-2xl border-2 border-white/20 object-cover"
                />
              ) : (
                <div className="grid h-14 w-14 place-items-center rounded-2xl border border-white/15 bg-white/10 text-lg font-bold text-white">
                  {iniciais(p.nome)}
                </div>
              )}
              <span
                className={`absolute -right-1 -bottom-1 h-3.5 w-3.5 rounded-full border-2 border-[#0F2747] ${
                  p.status === "ativo"
                    ? "bg-emerald-400"
                    : p.status === "internado"
                      ? "bg-amber-400"
                      : "bg-slate-400"
                }`}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold tracking-tight uppercase text-white hover:text-[#D8B978]">
                  {p.nome}
                </h2>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                {idade !== null && (
                  <span className="rounded-md bg-white/10 px-2 py-0.5 font-semibold text-white/90">
                    {idade} anos
                  </span>
                )}
                <span className="rounded-md bg-[#C8A96A]/20 px-2 py-0.5 font-semibold text-[#F1D596]">
                  {p.convenio || "Sem plano"}
                </span>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-white/75">
                  {STATUS_PACIENTE_LABEL[p.status]}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-slate-300">
                {p.cpf && (
                  <span className="inline-flex items-center gap-1 font-mono">
                    <User className="h-3 w-3 text-[#D6B776]" /> {p.cpf}
                  </span>
                )}
                {p.cidade && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-[#D6B776]" /> {p.cidade}
                    {p.uf ? `/${p.uf}` : ""}
                  </span>
                )}
                {p.telefone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 text-[#D6B776]" /> {p.telefone}
                  </span>
                )}
                {p.responsavel && (
                  <span className="text-slate-300">
                    Resp.: <strong className="text-white">{p.responsavel}</strong>
                  </span>
                )}
              </div>
              {p.observacoes?.trim() && (
                <div className="mt-2.5 max-w-2xl rounded-lg border-l-2 border-[#D6B776] bg-white/[0.06] px-2.5 py-1.5 text-[11.5px] leading-snug text-slate-200">
                  <span className="font-semibold text-[#D6B776]">Obs.: </span>
                  <span className="whitespace-pre-line">{p.observacoes.trim()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Direita: Atalhos rápidos + Editar */}
          <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => void navigate({ to: "/homecare/rd" })}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold text-[#0A182D] shadow-sm transition hover:brightness-105"
                style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
              >
                <Truck className="h-3.5 w-3.5" />
                Nova Reposição Domiciliar
              </button>
              <button
                type="button"
                onClick={() => void navigate({ to: "/homecare/chamados" })}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
              >
                <Siren className="h-3.5 w-3.5 text-[#D6B776]" />
                Novo Chamado Interno
              </button>
              <button
                type="button"
                onClick={() => {
                  setPacienteAbertoId(p.id);
                  setAbaDetalhe("inventario");
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
              >
                <Boxes className="h-3.5 w-3.5 text-[#D6B776]" />
                Inventário Domiciliar
              </button>
              <button
                type="button"
                onClick={() => abrirEditar(p)}
                title="Editar paciente"
                className="rounded-xl border border-white/15 bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              {podeInativar && p.status !== "inativo" && (
                <button
                  type="button"
                  onClick={() => abrirModalInativar(p)}
                  title="Inativar paciente (com justificativa)"
                  className="rounded-xl border border-amber-400/40 bg-amber-500/20 p-1.5 text-amber-200 transition hover:bg-amber-500/30"
                >
                  <UserX className="h-3.5 w-3.5" />
                </button>
              )}
              {isMaster && p.status === "inativo" && (
                <button
                  type="button"
                  onClick={() => void reativarPacienteMaster(p)}
                  title="Reativar paciente (Master)"
                  className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 p-1.5 text-emerald-200 transition hover:bg-emerald-500/30"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                </button>
              )}
              {isMaster && (
                <button
                  type="button"
                  onClick={() => void excluirPacienteMaster(p)}
                  title="Excluir paciente permanentemente (Master)"
                  className="rounded-xl border border-rose-400/40 bg-rose-500/20 p-1.5 text-rose-200 hover:bg-rose-500/35"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => void navigate({ to: "/homecare/rastreabilidade" })}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/15"
              >
                <QrCode className="h-3 w-3" />
                Rastreabilidade
              </button>
              <button
                type="button"
                onClick={() => {
                  setPacienteAbertoId(p.id);
                  setAbaDetalhe("pad");
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[#C8A96A]/40 bg-[#C8A96A]/20 px-2.5 py-1 text-[11px] font-bold text-[#F1D596] hover:bg-[#C8A96A]/30"
              >
                <ClipboardList className="h-3 w-3" />
                PAD ({res?.pads.length || 0})
              </button>
              <button
                type="button"
                onClick={() => {
                  setPacienteAbertoId(p.id);
                  setAbaDetalhe("documentos");
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/15"
              >
                <FolderArchive className="h-3 w-3" />
                Documentos ({res?.docs.length || 0})
              </button>
            </div>
          </div>
        </div>

        {/* Rodapé de Alertas Ativos */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#081529]/60 px-5 py-2.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-slate-400">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              Alertas ativos
            </span>
            {alertas.length === 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                Sem pendências
              </span>
            ) : (
              alertas.map((al) => (
                <span
                  key={al}
                  className="rounded-full border border-[#C8A96A]/40 bg-[#C8A96A]/15 px-2.5 py-0.5 font-semibold text-[#F1D596]"
                >
                  {al}
                </span>
              ))
            )}
            {p.status === "inativo" && p.motivo_inativacao && (
              <span className="rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 font-semibold text-amber-200">
                Inativado: {p.motivo_inativacao}
                {p.inativado_por ? ` (${p.inativado_por})` : ""}
              </span>
            )}
          </div>
          {!modoDetalhe && (
            <button
              type="button"
              onClick={() => {
                setPacienteAbertoId(p.id);
                setAbaDetalhe("resumo");
              }}
              className="text-[11px] font-bold text-[#D8B978] hover:underline"
            >
              Abrir dashboard do paciente →
            </button>
          )}
        </div>
      </div>
    );
  };

  // =========================================================================
  // MODO DETALHE: DASHBOARD INDIVIDUAL DO PACIENTE (PRINT 2)
  // =========================================================================
  if (pacienteAtivo) {
    const res = resumoPorPaciente.get(pacienteAtivo.id);
    const idade = calcularIdade(pacienteAtivo.data_nascimento);
    const diasEnt = diasDesde(res?.ultimaEntrega || undefined);
    const invFiltrado = (res?.invLotes || []).filter((i) => {
      const q = buscaInv.trim().toLowerCase();
      if (!q) return true;
      return `${i.produto} ${i.lote} ${i.codigo_interno || ""}`.toLowerCase().includes(q);
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setPacienteAbertoId(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0F2747] shadow-2xs hover:border-[#C8A96A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Pacientes
          </button>
          <div className="flex flex-wrap items-center gap-2">
            {podeInativar && pacienteAtivo.status !== "inativo" && (
              <button
                type="button"
                onClick={() => abrirModalInativar(pacienteAtivo)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
              >
                <UserX className="h-3.5 w-3.5" />
                Inativar paciente
              </button>
            )}
            {isMaster && pacienteAtivo.status === "inativo" && (
              <button
                type="button"
                onClick={() => void reativarPacienteMaster(pacienteAtivo)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Reativar paciente
              </button>
            )}
            {isMaster && (
              <button
                type="button"
                onClick={() => void excluirPacienteMaster(pacienteAtivo)}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Excluir paciente
              </button>
            )}
          </div>
        </div>

        {/* Banner escuro do paciente */}
        {renderCardEscuroPaciente(pacienteAtivo, true)}

        {/* 8 Cards KPI (2 linhas x 4 colunas) */}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Inventário Domiciliar
              </p>
              <Boxes className="h-4 w-4 text-[#0F2747]" />
            </div>
            <p className="mt-1.5 text-2xl font-extrabold text-[#0F2747]">
              {(res?.invTotalUnidades || 0).toLocaleString("pt-BR")}
            </p>
            <p className="text-[11px] text-slate-400">
              {res?.invLotes.length || 0} lote(s) em domicílio
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Equipamentos Ativos
              </p>
              <Stethoscope className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-1.5 text-2xl font-extrabold text-[#0F2747]">
              {res?.equips.length || 0}
            </p>
            <p className="text-[11px] text-slate-400">Em domicílio</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Reposições em Andamento
              </p>
              <Truck className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-1.5 text-2xl font-extrabold text-[#0F2747]">
              {res?.rdsAndamento || 0}
            </p>
            <p className="text-[11px] text-slate-400">{res?.rds.length || 0} RDs no histórico</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Chamados Internos Abertos
              </p>
              <Siren className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-1.5 text-2xl font-extrabold text-[#0F2747]">
              {res?.chamadosAbertos || 0}
            </p>
            <p className="text-[11px] text-slate-400">{res?.chamados.length || 0} no histórico</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Não Conformidades
              </p>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-1.5 text-2xl font-extrabold text-[#0F2747]">0</p>
            <p className="text-[11px] text-slate-400">0 no histórico</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Alertas Totais
              </p>
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-1.5 text-2xl font-extrabold text-[#0F2747]">
              {res?.alertas.length || 0}
            </p>
            <p className="text-[11px] text-slate-400">Reposição, PAD e chamados</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Última Entrega
              </p>
              <CalendarClock className="h-4 w-4 text-[#0F2747]" />
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-[#0F2747]">
              {res?.ultimaEntrega ? fmtData(res.ultimaEntrega) : "—"}
            </p>
            <p className="text-[11px] text-slate-400">
              {diasEnt !== null ? `Há ${diasEnt} dia(s)` : "Sem entrega registrada"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Próxima Revisão do PAD
              </p>
              <ClipboardList className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-[#0F2747]">
              {res?.padVigente?.data_renovacao ? fmtData(res.padVigente.data_renovacao) : "—"}
            </p>
            <p className="text-[11px] text-slate-400">
              {res?.padVigente ? `PAD ${res.padVigente.numero} vigente` : "Sem PAD vigente — cadastre"}
            </p>
          </div>
        </div>

        {/* Abas horizontais internas */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs text-xs">
          {(
            [
              { k: "resumo", l: "Resumo" },
              { k: "pad", l: `PAD (${res?.pads.length || 0})` },
              { k: "inventario", l: `Inventário Domiciliar (${res?.invLotes.length || 0})` },
              { k: "equipamentos", l: `Equipamentos (${res?.equips.length || 0})` },
              { k: "rds", l: `Reposição Domiciliar (${res?.rds.length || 0})` },
              { k: "chamados", l: `Chamados Internos (${res?.chamados.length || 0})` },
              { k: "documentos", l: `Documentos (${res?.docs.length || 0})` },
            ] as { k: AbaDetalhe; l: string }[]
          ).map((t) => (
            <button
              key={t.k}
              type="button"
              onClick={() => setAbaDetalhe(t.k)}
              className={`rounded-xl px-3.5 py-2 font-semibold transition ${
                abaDetalhe === t.k
                  ? "bg-[#0F2747] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t.l}
            </button>
          ))}
        </div>

        {/* Conteúdo da Aba Selecionada */}
        {abaDetalhe === "resumo" && (
          <div className="grid gap-4 md:grid-cols-3 text-xs">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Identificação
              </h3>
              <p className="font-mono text-sm font-bold text-[#0F2747]">{pacienteAtivo.cpf || "—"}</p>
              <p className="text-slate-600">
                {pacienteAtivo.cidade || "—"}
                {pacienteAtivo.uf ? ` / ${pacienteAtivo.uf}` : ""}
              </p>
              <p className="text-slate-500">
                Nasc.: {fmtData(pacienteAtivo.data_nascimento)}
                {idade !== null ? ` · ${idade} anos` : ""}
              </p>
              {pacienteAtivo.endereco && (
                <p className="pt-1 text-[11px] text-slate-500">{pacienteAtivo.endereco}</p>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Responsável
              </h3>
              <p className="text-sm font-bold text-[#0F2747]">
                {pacienteAtivo.responsavel || "Não informado"}
              </p>
              <p className="text-slate-600">
                {pacienteAtivo.responsavel_telefone || pacienteAtivo.telefone || "—"}
              </p>
              {pacienteAtivo.email && <p className="text-slate-500">{pacienteAtivo.email}</p>}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Plano + Inventário
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    res?.padVigente
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {res?.padVigente ? "PAD vigente" : "Plano pendente"}
                </span>
              </div>
              <div className="space-y-1.5 pt-1 text-[11.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Lotes em domicílio</span>
                  <strong className="text-[#0F2747]">{res?.invLotes.length || 0}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total de unidades</span>
                  <strong className="text-[#0F2747]">
                    {(res?.invTotalUnidades || 0).toLocaleString("pt-BR")}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">RDs registradas</span>
                  <strong className="text-[#0F2747]">{res?.rds.length || 0}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Equipamentos instalados</span>
                  <strong className="text-[#0F2747]">{res?.equips.length || 0}</strong>
                </div>
              </div>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => abrirNovoPad(pacienteAtivo)}
                  className="flex-1 rounded-xl bg-[#0F2747] py-2 text-center font-semibold text-white hover:bg-[#163661]"
                >
                  + Anexar PAD
                </button>
                <button
                  type="button"
                  onClick={() => setAbaDetalhe("pad")}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-center font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                >
                  Ver PADs
                </button>
              </div>
            </div>
          </div>
        )}

        {abaDetalhe === "inventario" && (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F2747]">
                Inventário Domiciliar ({invFiltrado.length} lote(s))
              </h3>
              <div className="relative w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={buscaInv}
                  onChange={(e) => setBuscaInv(e.target.value)}
                  placeholder="Filtrar produto ou lote..."
                  className="w-full rounded-xl border border-slate-200 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[#C8A96A]"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Produto</th>
                    <th className="px-3 py-2">Lote</th>
                    <th className="px-3 py-2">Validade</th>
                    <th className="px-3 py-2 text-right">Saldo Domiciliar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invFiltrado.map((it) => (
                    <tr key={it.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2 font-semibold text-[#0F2747]">{it.produto}</td>
                      <td className="px-3 py-2 font-mono text-slate-600">{it.lote || "—"}</td>
                      <td className="px-3 py-2 text-slate-600">{fmtData(it.validade)}</td>
                      <td className="px-3 py-2 text-right font-bold text-[#0F2747]">
                        {it.quantidade} {it.unidade}
                      </td>
                    </tr>
                  ))}
                  {invFiltrado.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-slate-400">
                        Nenhum item de inventário domiciliar encontrado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {abaDetalhe === "pad" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#0F2747]">
                  Planos Assistenciais Domiciliares (PAD)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Anexe o PDF do PAD para leitura automática e preenchimento do plano deste paciente.
                </p>
              </div>
              <button
                type="button"
                onClick={() => abrirNovoPad(pacienteAtivo)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#0A182D] shadow-sm transition hover:brightness-105"
                style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
              >
                <Upload className="h-3.5 w-3.5 stroke-[2.5]" />
                Anexar / Novo PAD
              </button>
            </div>

            {(res?.pads || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center">
                <p className="text-slate-500">Nenhum PAD vinculado a este paciente.</p>
                <button
                  type="button"
                  onClick={() => abrirNovoPad(pacienteAtivo)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#0F2747] px-4 py-2 text-xs font-bold text-white hover:bg-[#163661]"
                >
                  <Upload className="h-3.5 w-3.5 text-[#D8B978]" />
                  Anexar PDF do PAD agora
                </button>
              </div>
            ) : (
              (res?.pads || []).map((pad) => (
                <div
                  key={pad.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#0F2747]">
                        {pad.numero || "PAD"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          pad.status === "ativo"
                            ? "bg-emerald-100 text-emerald-800"
                            : pad.status === "em_reavaliacao"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {STATUS_PAD_LABEL[pad.status]}
                      </span>
                      <span className="rounded-full bg-[#0F2747]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#0F2747]">
                        {COMPLEXIDADE_LABEL[pad.complexidade]}
                      </span>
                      {pad.convenio && (
                        <span className="text-[11px] font-medium text-slate-600">
                          · {pad.convenio}
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500">
                      Início: <strong className="text-slate-700">{fmtData(pad.data_inicio)}</strong> · Renovação:{" "}
                      <strong className="text-slate-700">{fmtData(pad.data_renovacao)}</strong>
                      {pad.valor_mensal > 0 && (
                        <>
                          {" "}
                          · Valor mensal:{" "}
                          <strong className="text-[#0F2747]">{moeda(pad.valor_mensal)}</strong>
                        </>
                      )}
                    </p>

                    {pad.servicos && (
                      <p className="text-[11px] text-slate-600 line-clamp-2">
                        <strong className="text-slate-700">Serviços:</strong> {pad.servicos}
                      </p>
                    )}
                    {pad.observacoes && (
                      <p className="text-[11px] text-slate-500 line-clamp-2">{pad.observacoes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {pad.anexo_url && (
                      <a
                        href={pad.anexo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <ExternalLink className="h-3 w-3" />
                        PDF anexo
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => abrirEditarPad(pacienteAtivo, pad)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                    >
                      <Pencil className="h-3 w-3" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Remover o PAD "${pad.numero || pad.paciente_nome}"?`)) {
                          void pads.remover(pad.id);
                          toast.info("PAD removido.");
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                      title="Excluir PAD"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {abaDetalhe === "rds" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2 text-xs">
            {(res?.rds || []).length === 0 ? (
              <p className="py-8 text-center text-slate-400">Nenhuma RD para este paciente.</p>
            ) : (
              (res?.rds || []).map((rd) => (
                <div
                  key={rd.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3"
                >
                  <div>
                    <span className="font-mono font-bold text-[#0F2747]">{rd.protocolo}</span>
                    <span className="ml-2 rounded-full bg-[#FAF3E0] px-2 py-0.5 text-[10px] font-semibold text-[#7A5E24]">
                      {STATUS_REPOSICAO_LABEL[normalizarStatusRd(rd.status)]}
                    </span>
                    <p className="mt-0.5 text-slate-500">
                      {CATEGORIA_RD_LABEL[rd.categoria]} · {(rd.itens || []).length} item(ns) · Criada em{" "}
                      {fmtData(rd.created_at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {abaDetalhe === "equipamentos" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2 text-xs">
            {(res?.equips || []).length === 0 ? (
              <p className="py-8 text-center text-slate-400">Nenhum equipamento vinculado a este paciente.</p>
            ) : (
              (res?.equips || []).map((eq) => (
                <div key={eq.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                  <div>
                    <p className="font-bold text-[#0F2747]">{eq.nome}</p>
                    <p className="text-slate-500">
                      Patrimônio: {eq.patrimonio} · Série: {eq.numero_serie || "—"}
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-semibold">
                    {STATUS_EQUIPAMENTO_LABEL[eq.status]}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {abaDetalhe === "chamados" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2 text-xs">
            {(res?.chamados || []).length === 0 ? (
              <p className="py-8 text-center text-slate-400">Nenhum chamado interno para este paciente.</p>
            ) : (
              (res?.chamados || []).map((ch) => (
                <div key={ch.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                  <div>
                    <p className="font-bold text-[#0F2747]">
                      {ch.protocolo} · {ch.titulo}
                    </p>
                    <p className="text-slate-500">{ch.descricao}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-semibold">
                    {STATUS_CHAMADO_LABEL[ch.status]}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {abaDetalhe === "documentos" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#0F2747]">
                  Documentos do Paciente (GED)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Anexe prescrições, laudos, termos ou POPs em PDF/imagem com leitura automática.
                </p>
              </div>
              <button
                type="button"
                onClick={() => abrirNovoDoc(pacienteAtivo)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#0A182D] shadow-sm transition hover:brightness-105"
                style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
              >
                <Upload className="h-3.5 w-3.5 stroke-[2.5]" />
                Anexar / Novo documento
              </button>
            </div>

            {(res?.docs || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center">
                <p className="text-slate-500">Nenhum documento GED vinculado a este paciente.</p>
                <button
                  type="button"
                  onClick={() => abrirNovoDoc(pacienteAtivo)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#0F2747] px-4 py-2 text-xs font-bold text-white hover:bg-[#163661]"
                >
                  <Upload className="h-3.5 w-3.5 text-[#D8B978]" />
                  Anexar documento agora
                </button>
              </div>
            ) : (
              (res?.docs || []).map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5"
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#FAF3E0] text-[#8C6D2E]">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-[#0F2747]">{doc.titulo}</p>
                        <span className="rounded-full bg-[#0F2747]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0F2747]">
                          {CATEGORIA_DOC_LABEL[doc.categoria] || doc.categoria}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {doc.arquivo_nome || "Sem arquivo anexado"}
                        {doc.validade ? ` · Validade: ${fmtData(doc.validade)}` : ""}
                      </p>
                      {doc.observacoes && (
                        <p className="text-[11px] text-slate-500 line-clamp-2">{doc.observacoes}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {doc.arquivo_url && (
                      <a
                        href={doc.arquivo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Abrir arquivo
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => abrirEditarDoc(pacienteAtivo, doc)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                    >
                      <Pencil className="h-3 w-3" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Remover o documento "${doc.titulo}"?`)) {
                          void documentos.remover(doc.id);
                          if (doc.arquivo_path) {
                            void deleteObject(storageRef(firebaseStorage, doc.arquivo_path)).catch(() => {});
                          }
                          toast.info("Documento removido.");
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                      title="Excluir documento"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Modal Editar Paciente (também disponível no detalhe) */}
        {modalAberto && renderModalPaciente()}

        {/* Modal Anexar / Editar PAD com leitor automático de PDF */}
        <PadFormModal
          open={padModalAberto}
          onClose={() => setPadModalAberto(false)}
          pacienteFixo={padPacienteAlvo ?? pacienteAtivo}
          padInicial={padEditando}
          totalPads={pads.items.length}
          onSalvar={async (payload) => {
            await pads.salvar(payload);
          }}
        />

        {/* Modal Anexar / Editar Documento com leitor automático de PDF */}
        <DocumentoFormModal
          open={docModalAberto}
          onClose={() => setDocModalAberto(false)}
          pacienteFixo={docPacienteAlvo ?? pacienteAtivo}
          docInicial={docEditando}
          onSalvar={async (payload) => {
            await documentos.salvar(payload);
          }}
        />

        {/* Modal Justificativa de Inativação */}
        {renderModalInativar()}
      </div>
    );
  }

  // =========================================================================
  // MODAL NOVO / EDITAR PACIENTE (PRINT 3)
  // =========================================================================
  function renderModalPaciente() {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/65 p-4 backdrop-blur-[2px]"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setModalAberto(false);
        }}
      >
        <form
          onSubmit={aoSalvar}
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
            <h2 className="text-base font-bold text-[#0F2747]">
              {editId ? "Editar paciente" : "Novo paciente"}
            </h2>
            <button
              type="button"
              onClick={() => setModalAberto(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
            {/* Foto do paciente */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="mb-3 font-bold text-[#0F2747]">Foto do paciente</p>
              <div className="flex flex-wrap items-center gap-4">
                {f.foto_url ? (
                  <img
                    src={f.foto_url}
                    alt={f.nome || "Foto"}
                    className="h-16 w-16 rounded-2xl border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#0F2747] text-lg font-bold text-white">
                    {iniciais(f.nome || "PC")}
                  </div>
                )}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={fotoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void enviarFotoPaciente(file);
                      }}
                    />
                    <button
                      type="button"
                      disabled={enviandoFoto}
                      onClick={() => fotoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-[#0F2747] hover:bg-slate-50"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {enviandoFoto ? "Enviando..." : "Adicionar foto"}
                    </button>
                    {f.foto_url && (
                      <button
                        type="button"
                        onClick={() => setF((s) => ({ ...s, foto_url: "", foto_path: "" }))}
                        className="rounded-xl border border-rose-200 px-2.5 py-1.5 font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                  <p className="text-[10.5px] text-slate-400">
                    JPG, PNG ou WEBP · até 5 MB. Armazenamento privado na nuvem.
                  </p>
                </div>
              </div>
            </div>

            {/* Dados pessoais */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <p className="font-bold text-[#0F2747]">Dados pessoais</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nome completo *" required>
                  <Input
                    value={f.nome}
                    onChange={(e) => setF((s) => ({ ...s, nome: e.target.value }))}
                  />
                </Field>
                <Field label="CPF">
                  <Input
                    value={f.cpf}
                    onChange={(e) => setF((s) => ({ ...s, cpf: e.target.value }))}
                  />
                </Field>
                <Field label="Data de nascimento">
                  <Input
                    type="date"
                    value={f.data_nascimento}
                    onChange={(e) => setF((s) => ({ ...s, data_nascimento: e.target.value }))}
                  />
                </Field>
                <Field label="Situação">
                  <Select
                    value={f.status}
                    disabled={!isMaster && f.status === "inativo"}
                    onChange={(e) => setF((s) => ({ ...s, status: e.target.value as StatusPaciente }))}
                  >
                    <option value="ativo">Ativo</option>
                    <option value="internado">Internado</option>
                    <option value="alta">Alta assistencial</option>
                    {(isMaster || f.status === "inativo") && <option value="inativo">Inativo</option>}
                  </Select>
                </Field>
                <Field label="Telefone">
                  <Input
                    value={f.telefone}
                    onChange={(e) => setF((s) => ({ ...s, telefone: e.target.value }))}
                  />
                </Field>
                <Field label="E-mail">
                  <Input
                    type="email"
                    value={f.email || ""}
                    onChange={(e) => setF((s) => ({ ...s, email: e.target.value }))}
                  />
                </Field>
              </div>
            </div>

            {/* Endereço e Responsável */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <p className="font-bold text-[#0F2747]">Endereço, Responsável e Plano</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Endereço">
                  <Input
                    value={f.endereco}
                    onChange={(e) => setF((s) => ({ ...s, endereco: e.target.value }))}
                  />
                </Field>
                <Field label="Cidade">
                  <Input
                    value={f.cidade}
                    onChange={(e) => setF((s) => ({ ...s, cidade: e.target.value }))}
                  />
                </Field>
                <Field label="Responsável familiar">
                  <Input
                    value={f.responsavel}
                    onChange={(e) => setF((s) => ({ ...s, responsavel: e.target.value }))}
                  />
                </Field>
                <Field label="Telefone do responsável">
                  <Input
                    value={f.responsavel_telefone || ""}
                    onChange={(e) => setF((s) => ({ ...s, responsavel_telefone: e.target.value }))}
                  />
                </Field>
                <Field label="Convênio / Plano">
                  <Input
                    value={f.convenio}
                    onChange={(e) => setF((s) => ({ ...s, convenio: e.target.value }))}
                    placeholder="Ex: Unimed, Hapvida, Particular..."
                  />
                </Field>
                <Field label="Carteirinha">
                  <Input
                    value={f.carteirinha}
                    onChange={(e) => setF((s) => ({ ...s, carteirinha: e.target.value }))}
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Observações">
                    <Input
                      value={f.observacoes}
                      onChange={(e) => setF((s) => ({ ...s, observacoes: e.target.value }))}
                    />
                  </Field>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-white px-6 py-3.5">
            <Button type="button" variant="ghost" onClick={() => setModalAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando || enviandoFoto}>
              {salvando ? "Salvando..." : editId ? "Salvar alterações" : "Cadastrar paciente"}
            </Button>
          </div>
        </form>
      </div>
    );
  }

  // =========================================================================
  // MODO LISTA PRINCIPAL (PRINT 1)
  // =========================================================================
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F2747]">Pacientes</h1>
          <p className="text-xs text-slate-500">
            Cadastro central para vincular equipamentos e serviços domiciliares.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" onClick={baixarTodosJson}>
            <Download className="h-4 w-4" />
            Salvar todos os pacientes em JSON
          </Button>
          <Button onClick={abrirNovo}>
            <Plus className="h-4 w-4" />
            Novo paciente
          </Button>
        </div>
      </header>

      {/* Busca + Filtro */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, CPF, responsável ou cidade..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-3 pl-10 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A] focus:bg-white"
          />
        </div>
        <Select
          value={statusFiltro}
          onChange={(e) => setStatusFiltro(e.target.value as typeof statusFiltro)}
        >
          <option value="ativo">Ativos</option>
          <option value="todos">Todos os pacientes ({pacientes.items.length})</option>
          <option value="internado">Internados</option>
          <option value="alta">Alta assistencial</option>
          <option value="inativo">Inativos</option>
        </Select>
      </div>

      {/* Lista de Cards Executivos */}
      {pacientes.loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
          Carregando pacientes em tempo real...
        </div>
      ) : filtrados.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
          Nenhum paciente encontrado neste filtro.
        </div>
      ) : (
        <div className="space-y-4">
          {filtrados.map((p) => renderCardEscuroPaciente(p, false))}
        </div>
      )}

      {modalAberto && renderModalPaciente()}
      {renderModalInativar()}
    </div>
  );

  function renderModalInativar() {
    return (
      <Modal
        open={Boolean(pacInativando)}
        onClose={() => {
          setPacInativando(null);
          setMotivoInativacao("");
        }}
        closeOnBackdrop={false}
        title="Inativar paciente"
        description={
          pacInativando
            ? `Paciente: ${pacInativando.nome} · Todo o histórico (PADs, RDs e documentos) será preservado`
            : undefined
        }
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPacInativando(null);
                setMotivoInativacao("");
              }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="form-inativar-paciente"
              loading={salvandoInativacao}
              disabled={salvandoInativacao}
            >
              Confirmar inativação
            </Button>
          </>
        }
      >
        <form
          id="form-inativar-paciente"
          onSubmit={(e) => void confirmarInativacao(e)}
          className="space-y-3 text-xs"
        >
          <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-amber-900">
            O paciente sairá da aba <strong>Ativos</strong> e ficará arquivado no filtro{" "}
            <strong>Inativos</strong>. Apenas o ADM Master poderá reativá-lo ou excluí-lo.
          </div>
          <Field label="Justificativa obrigatória *" required>
            <textarea
              rows={3}
              required
              minLength={5}
              value={motivoInativacao}
              onChange={(e) => setMotivoInativacao(e.target.value)}
              placeholder="Descreva o motivo da inativação (ex.: alta definitiva, óbito, encerramento de contrato, transferência de operadora)…"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A]"
            />
          </Field>
        </form>
      </Modal>
    );
  }
}
