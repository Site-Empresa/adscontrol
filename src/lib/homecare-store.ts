import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
} from "firebase/firestore";
import { adscontrolCollectionName, firestoreDb } from "@/integrations/firebase/client";

export type StatusPaciente = "ativo" | "internado" | "alta" | "inativo";
export type ComplexidadePad = "baixa" | "media" | "alta" | "internacao_domiciliar";
export type StatusPad = "ativo" | "em_reavaliacao" | "suspenso" | "encerrado";
export type StatusEquipamento = "disponivel" | "em_domicilio" | "manutencao" | "baixado";

export type StatusReposicao =
  | "rascunho"
  | "aprovada"
  | "solicitada"
  | "em_separacao"
  | "separada"
  | "conferida"
  | "aguardando_saida"
  | "em_rota"
  | "entregue"
  | "finalizada"
  | "devolvida_farmacia"
  | "devolvida_administrativo"
  | "cancelada";

export type SetorRd = "administrativo" | "farmacia" | "sistema";

export type TipoChamado = "domiciliar" | "administrativo" | "farmacia" | "equipamento";
export type PrioridadeChamado = "emergencia" | "alta" | "normal";
export type StatusChamado = "aberto" | "em_andamento" | "resolvido" | "cancelado";
export type CategoriaDocumento = "prescricao" | "pop" | "termo" | "laudo" | "outro";

export type HcPaciente = {
  id: string;
  codigo?: string;
  nome: string;
  cpf: string;
  data_nascimento: string;
  convenio: string;
  carteirinha: string;
  telefone: string;
  email?: string;
  responsavel: string;
  responsavel_telefone?: string;
  endereco: string;
  cidade: string;
  uf?: string;
  foto_url?: string;
  foto_path?: string;
  status: StatusPaciente;
  motivo_inativacao?: string;
  inativado_em?: string;
  inativado_por?: string;
  observacoes: string;
  created_at: string;
  updated_at: string;
};

export type HcInventarioDomiciliar = {
  id: string;
  paciente_id: string;
  paciente_nome: string;
  produto: string;
  codigo_interno?: string;
  lote: string;
  validade: string;
  quantidade: number;
  unidade: string;
  categoria?: string;
  created_at: string;
  updated_at: string;
};

export type HcPad = {
  id: string;
  paciente_id: string;
  paciente_nome: string;
  numero: string;
  convenio: string;
  complexidade: ComplexidadePad;
  status: StatusPad;
  data_inicio: string;
  data_renovacao: string;
  valor_mensal: number;
  servicos: string;
  observacoes: string;
  anexo_url?: string;
  anexo_nome?: string;
  anexo_path?: string;
  created_at: string;
  updated_at: string;
};

export type HcEquipamento = {
  id: string;
  patrimonio: string;
  nome: string;
  categoria: string;
  marca_modelo: string;
  numero_serie: string;
  status: StatusEquipamento;
  paciente_id: string;
  paciente_nome: string;
  ultima_calibracao: string;
  proxima_calibracao: string;
  observacoes: string;
  created_at: string;
  updated_at: string;
};

export type HcEstoqueItem = {
  id: string;
  item_id?: string;
  lote_id?: string;
  nome: string;
  codigo_interno?: string;
  apresentacao?: string;
  categoria: string;
  codigo_barras?: string;
  fabricante?: string;
  marca?: string;
  registro_anvisa?: string;
  status_cadastro?: "ativo" | "inativo";
  dominio_estoque?: "assistencial" | "administrativo";
  classificacao_farmacia?: string;
  principio_ativo?: string;
  concentracao?: string;
  forma_farmaceutica?: string;
  via_administracao?: string;
  antimicrobiano?: boolean;
  fracionavel?: boolean;
  fator_conversao?: number;
  unidade_compra?: string;
  unidade_dispensacao?: string;
  valor_embalagem?: number;
  controla_lote?: boolean;
  controla_validade?: boolean;
  controla_serie?: boolean;
  nota_fiscal?: string;
  fornecedor?: string;
  observacoes?: string;
  lote: string;
  data_fabricacao?: string;
  validade: string;
  quantidade: number;
  quantidade_reservada?: number;
  estoque_minimo: number;
  unidade: string;
  almoxarifado?: string;
  custo_unitario?: number;
  valor_total?: number;
  lote_status?: string;
  situacao?: string;
  excluido_admin?: boolean;
  excluido_em?: string;
  controlado: boolean;
  localizacao: string;
  created_at: string;
  updated_at: string;
};

export function saldoDisponivelEstoque(item: Pick<HcEstoqueItem, "quantidade" | "quantidade_reservada">): number {
  return Math.max(0, Number(item.quantidade || 0) - Number(item.quantidade_reservada || 0));
}

export type HcReposicao = {
  id: string;
  protocolo: string;
  paciente_id: string;
  paciente_nome: string;
  itens_resumo: string;
  status: StatusReposicao;
  data_prevista: string;
  responsavel: string;
  observacoes: string;
  created_at: string;
  updated_at: string;
};

export type HcChamado = {
  id: string;
  protocolo: string;
  tipo: TipoChamado;
  prioridade: PrioridadeChamado;
  paciente_id: string;
  paciente_nome: string;
  titulo: string;
  descricao: string;
  status: StatusChamado;
  responsavel: string;
  tratativa: string;
  created_at: string;
  updated_at: string;
};

export type HcDocumento = {
  id: string;
  titulo: string;
  categoria: CategoriaDocumento;
  codigo_pop?: string;
  versao?: string;
  setor?: string;
  paciente_id: string;
  paciente_nome: string;
  arquivo_nome: string;
  arquivo_url: string;
  arquivo_path: string;
  validade: string;
  observacoes: string;
  created_at: string;
  updated_at: string;
};

export type HcAuditoriaLog = {
  id: string;
  setor: string;
  modulo: string;
  acao: string;
  protocolo: string;
  detalhe: string;
  usuario: string;
  created_at: string;
  updated_at: string;
};

function uuid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function registrarAuditoria(params: {
  setor: string;
  modulo: string;
  acao: string;
  protocolo?: string;
  detalhe: string;
  usuario?: string;
}) {
  try {
    const now = new Date().toISOString();
    const id = uuid();
    const colRef = collection(firestoreDb, adscontrolCollectionName("hc_auditoria"));
    await setDoc(doc(colRef, id), {
      id,
      setor: params.setor,
      modulo: params.modulo,
      acao: params.acao,
      protocolo: params.protocolo || "",
      detalhe: params.detalhe,
      usuario: params.usuario || "Operador ADS Control",
      created_at: now,
      updated_at: now,
    } satisfies HcAuditoriaLog);
  } catch {
    // Auditoria não bloqueia operação principal
  }
}

export function useHcCollection<T extends { id: string; created_at?: string }>(
  tableName: string,
) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const colRef = collection(firestoreDb, adscontrolCollectionName(`hc_${tableName}`));
    const unsub = onSnapshot(
      colRef,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T)
          .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")));
        setItems(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return () => unsub();
  }, [tableName]);

  const salvar = async (
    data: Omit<T, "id" | "created_at" | "updated_at"> & { id?: string; created_at?: string },
  ) => {
    const now = new Date().toISOString();
    const id = data.id || uuid();
    const limpo: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      if (v !== undefined) limpo[k] = v;
    }
    const payload = {
      ...limpo,
      id,
      created_at: data.created_at || now,
      updated_at: now,
    };
    const colRef = collection(firestoreDb, adscontrolCollectionName(`hc_${tableName}`));
    await setDoc(doc(colRef, id), payload);
    return id;
  };

  const remover = async (id: string) => {
    const colRef = collection(firestoreDb, adscontrolCollectionName(`hc_${tableName}`));
    await deleteDoc(doc(colRef, id));
  };

  return { items, loading, error, salvar, remover };
}

export const COMPLEXIDADE_LABEL: Record<ComplexidadePad, string> = {
  baixa: "Baixa complexidade",
  media: "Média complexidade",
  alta: "Alta complexidade",
  internacao_domiciliar: "Internação Domiciliar (ID)",
};

export const STATUS_PACIENTE_LABEL: Record<StatusPaciente, string> = {
  ativo: "Ativo em domicílio",
  internado: "Internado (Hospital)",
  alta: "Alta assistencial",
  inativo: "Inativo",
};

export const STATUS_PAD_LABEL: Record<StatusPad, string> = {
  ativo: "Vigente",
  em_reavaliacao: "Em reavaliação",
  suspenso: "Suspenso",
  encerrado: "Encerrado",
};

export const STATUS_EQUIPAMENTO_LABEL: Record<StatusEquipamento, string> = {
  disponivel: "Disponível",
  em_domicilio: "Em domicílio",
  manutencao: "Em manutenção",
  baixado: "Baixado",
};

export function normalizarStatusRd(status: StatusReposicao): StatusReposicao {
  if (status === "solicitada") return "aprovada";
  return status;
}

export const STATUS_REPOSICAO_LABEL: Record<StatusReposicao, string> = {
  rascunho: "Rascunho (ADM)",
  aprovada: "Aguardando separação",
  solicitada: "Aguardando separação",
  em_separacao: "Em separação (Farmácia)",
  separada: "Em conferência (Farmácia)",
  conferida: "Mala fechada (Lacrada)",
  aguardando_saida: "Disponível para entrega",
  em_rota: "Entrega em andamento",
  entregue: "Entregue",
  finalizada: "Finalizada",
  devolvida_farmacia: "Devolvida à Farmácia",
  devolvida_administrativo: "Devolvida ao Administrativo",
  cancelada: "Cancelada",
};

export const SETOR_DONO_RD: Record<StatusReposicao, SetorRd> = {
  rascunho: "administrativo",
  aprovada: "farmacia",
  solicitada: "farmacia",
  em_separacao: "farmacia",
  separada: "farmacia",
  conferida: "farmacia",
  aguardando_saida: "administrativo",
  em_rota: "administrativo",
  entregue: "sistema",
  finalizada: "sistema",
  devolvida_farmacia: "farmacia",
  devolvida_administrativo: "administrativo",
  cancelada: "sistema",
};

export const PROXIMA_ETAPA_RD: Record<StatusReposicao, string> = {
  rascunho: "Enviar para a Farmácia",
  aprovada: "Farmácia iniciar separação FEFO",
  solicitada: "Farmácia iniciar separação FEFO",
  em_separacao: "Reservar lotes e enviar para conferência",
  separada: "Conferir itens e fechar/lacrar a mala",
  conferida: "Liberar mala para entrega",
  aguardando_saida: "Anexar comprovante assinado e confirmar entrega",
  em_rota: "Anexar comprovante assinado e confirmar entrega",
  entregue: "Concluída",
  finalizada: "Concluída",
  devolvida_farmacia: "Farmácia corrigir pendência e liberar novamente",
  devolvida_administrativo: "Administrativo revisar e reenviar para Farmácia",
  cancelada: "Cancelada",
};

export const TIPO_CHAMADO_LABEL: Record<TipoChamado, string> = {
  domiciliar: "Domiciliar",
  administrativo: "Administrativo",
  farmacia: "Farmácia",
  equipamento: "Equipamento",
};

export const PRIORIDADE_CHAMADO_LABEL: Record<PrioridadeChamado, string> = {
  emergencia: "Emergência",
  alta: "Alta",
  normal: "Normal",
};

export const STATUS_CHAMADO_LABEL: Record<StatusChamado, string> = {
  aberto: "Aberto",
  em_andamento: "Em andamento",
  resolvido: "Resolvido",
  cancelado: "Cancelado",
};

export const CATEGORIA_DOC_LABEL: Record<CategoriaDocumento, string> = {
  prescricao: "Prescrição Médica",
  pop: "POP / Protocolo",
  termo: "Termo / Consentimento",
  laudo: "Laudo / Exame",
  outro: "Outro Documento",
};

export type CategoriaRd =
  | "medicamentos"
  | "materiais"
  | "dietas"
  | "controlados"
  | "emergencial";

export type HcRdItem = {
  id: string;
  estoque_id?: string;
  nome: string;
  unidade: string;
  qtd_solicitada: number;
  qtd_separada: number;
  qtd_reservada?: number;
  lote?: string;
  validade?: string;
  codigo_bipado?: string;
  equivalencia_confirmada?: boolean;
  equivalencia_nota?: string;
  conferido?: boolean;
};

export type HcRd = {
  id: string;
  protocolo: string;
  paciente_id: string;
  paciente_nome: string;
  categoria: CategoriaRd;
  status: StatusReposicao;
  data_prevista: string;
  prescricao_ref: string;
  prescricao_arquivo_nome?: string;
  prescricao_arquivo_url?: string;
  prescricao_arquivo_path?: string;
  itens: HcRdItem[];
  volumes: number;
  lacre?: string;
  responsavel_separacao: string;
  responsavel_conferencia?: string;
  responsavel_entrega: string;
  recebedor_nome: string;
  recebedor_documento: string;
  entregue_em: string;
  comprovante_nome?: string;
  comprovante_url?: string;
  comprovante_path?: string;
  reserva_ativa?: boolean;
  baixa_estoque_feita: boolean;
  motivo_devolucao?: string;
  origem_reuso_protocolo?: string;
  observacoes: string;
  created_at: string;
  updated_at: string;
};

export type TipoMovEstoque = "entrada" | "saida" | "devolucao" | "perda" | "quarentena" | "ajuste";

export type HcMovEstoque = {
  id: string;
  estoque_id: string;
  item_nome: string;
  lote: string;
  tipo: TipoMovEstoque;
  quantidade: number;
  motivo: string;
  paciente_nome: string;
  responsavel: string;
  created_at: string;
  updated_at: string;
};

export type StatusRetirada = "solicitada" | "em_rota" | "recolhida" | "destinada" | "cancelada";
export type DestinacaoRetirada = "reintegrar_estoque" | "quarentena" | "descarte";

export type HcRetirada = {
  id: string;
  protocolo: string;
  paciente_id: string;
  paciente_nome: string;
  itens_resumo: string;
  motivo: string;
  status: StatusRetirada;
  destinacao: DestinacaoRetirada;
  data_prevista: string;
  responsavel: string;
  lote_devolvido?: string;
  validade_devolvida?: string;
  quantidade_devolvida?: number;
  estoque_id_reintegrado?: string;
  conferente_farmacia?: string;
  reintegrado_em?: string;
  observacoes: string;
  created_at: string;
  updated_at: string;
};

export const CATEGORIA_RD_LABEL: Record<CategoriaRd, string> = {
  medicamentos: "Medicamentos",
  materiais: "Materiais Hospitalares",
  dietas: "Dietas / Nutrição",
  controlados: "Controlados (Portaria 344)",
  emergencial: "Emergencial",
};

export const TIPO_MOV_LABEL: Record<TipoMovEstoque, string> = {
  entrada: "Entrada / Recebimento",
  saida: "Saída / Dispensação",
  devolucao: "Devolução de Paciente",
  perda: "Perda / Avaria / Vencido",
  quarentena: "Quarentena",
  ajuste: "Ajuste de Inventário",
};

export const STATUS_RETIRADA_LABEL: Record<StatusRetirada, string> = {
  solicitada: "Solicitada (ADM)",
  em_rota: "Em rota de coleta",
  recolhida: "Recolhida · Aguardando Farmácia",
  destinada: "Destinação concluída",
  cancelada: "Cancelada",
};

export const DESTINACAO_RETIRADA_LABEL: Record<DestinacaoRetirada, string> = {
  reintegrar_estoque: "Reintegrar ao estoque",
  quarentena: "Enviar para quarentena",
  descarte: "Descarte / Incineração",
};

const KEYWORDS_ANTIBIOTICOS = [
  "amoxicilina", "ampicilina", "azitromicina", "cefalexina", "cefazolina", "cefepime",
  "ceftriaxona", "cefuroxima", "ceftazidima", "ciprofloxacino", "claritromicina",
  "clindamicina", "doxiciclina", "ertapenem", "fosfomicina", "gentamicina", "imipenem",
  "levofloxacino", "linezolida", "meropenem", "metronidazol", "moxifloxacino",
  "nitrofurantoina", "norfloxacino", "oxacilina", "penicilina", "piperacilina",
  "polimixina", "sulfametoxazol", "trimetoprima", "tazobactam", "teicoplanina",
  "tigeciclina", "vancomicina", "amicacina", "clavulanato", "neomicina", "mupirocina",
  "tobramicina", "rifampicina", "antibiotico",
];

const KEYWORDS_PSICOTROPICOS = [
  "alprazolam", "amitriptilina", "biperideno", "bromazepam", "bupropiona", "carbamazepina",
  "citalopram", "clobazam", "clomipramina", "clonazepam", "clorpromazina", "codeina",
  "desvenlafaxina", "diazepam", "divalproato", "donepezila", "duloxetina", "escitalopram",
  "fenitoina", "fenobarbital", "fentanil", "fluoxetina", "gabapentina", "haloperidol",
  "imipramina", "lamotrigina", "levetiracetam", "levomepromazina", "litio", "lorazepam",
  "memantina", "metadona", "metilfenidato", "midazolam", "mirtazapina", "morfina",
  "nitrazepam", "nortriptilina", "olanzapina", "oxcarbazepina", "paroxetina", "periciazina",
  "pregabalina", "quetiapina", "risperidona", "ritalina", "rivastigmina", "sertralina",
  "topiramato", "tramadol", "trazodona", "valproato", "valproico", "venlafaxina",
  "zolpidem", "zopiclona", "psicotropico", "controlado", "rivotril", "gardenal", "haldol",
];

export function exigePrescricaoItem(
  nome: string,
  controladoCatalogo?: boolean,
): { exige: boolean; motivo: "Antibiótico" | "Psicotrópico / Controlado" | null } {
  const norm = (nome || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (KEYWORDS_ANTIBIOTICOS.some((k) => norm.includes(k))) {
    return { exige: true, motivo: "Antibiótico" };
  }
  if (controladoCatalogo || KEYWORDS_PSICOTROPICOS.some((k) => norm.includes(k))) {
    return { exige: true, motivo: "Psicotrópico / Controlado" };
  }
  return { exige: false, motivo: null };
}
