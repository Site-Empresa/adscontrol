import { useEffect, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, setDoc } from "firebase/firestore";
import { adscontrolCollectionName, firestoreDb } from "@/integrations/firebase/client";

export type SetorSistema = "financeiro" | "homecare" | "direcao" | "cursos";

// ── Home Care: Controlados & Recall + Gestão de Usuários ──
export type HcControlado = {
  id: string;
  medicamento: string;
  lote: string;
  validade: string;
  quantidade: number;
  tipo: "controlado" | "recall";
  status: "ativo" | "quarentena" | "recolhido";
  paciente_nome: string;
  observacoes: string;
  created_at: string;
  updated_at: string;
};

export type HcUsuarioSetor = {
  id: string;
  nome: string;
  email: string;
  setor: "financeiro" | "homecare_adm" | "homecare_farmacia" | "direcao" | "cursos";
  perfil: "gestor" | "operador" | "leitor";
  ativo: boolean;
  created_at: string;
  updated_at: string;
};

// ── Direção Geral ──
export type DirTarefa = {
  id: string;
  titulo: string;
  setor: string;
  responsavel: string;
  prazo: string;
  prioridade: "alta" | "media" | "normal";
  status: "pendente" | "em_andamento" | "concluida";
  observacoes: string;
  created_at: string;
  updated_at: string;
};

export type DirAprovacao = {
  id: string;
  titulo: string;
  origem: string;
  solicitante: string;
  valor: number;
  status: "pendente" | "aprovada" | "reprovada";
  motivo: string;
  created_at: string;
  updated_at: string;
};

// ── Cursos e Capacitações ──
export type CurCurso = {
  id: string;
  nome: string;
  categoria: string;
  carga_horaria: number;
  modalidade: "presencial" | "online" | "hibrido";
  valor: number;
  ativo: boolean;
  descricao: string;
  capa_url?: string;
  capa_path?: string;
  publico_alvo?: string;
  prerequisitos?: string;
  certificacao?: string;
  parcelamento?: string;
  observacoes?: string;
  created_at: string;
  updated_at: string;
};

export type CurCronogramaAula = {
  id: string;
  data: string; // YYYY-MM-DD
  horario: string;
  tema: string;
  responsavel: string;
  observacoes: string;
  imagem_url?: string;
  imagem_nome?: string;
  imagem_path?: string;
};

export type CurTurma = {
  id: string;
  codigo: string;
  nome?: string;
  tipo_curso?: TipoCursoAnrc;
  curso_id: string;
  curso_nome: string;
  instrutor: string;
  local?: string;
  horario?: string;
  observacoes?: string;
  cronograma?: CurCronogramaAula[];
  data_inicio: string;
  data_fim: string;
  vagas: number;
  inscritos: number;
  status: "aberta" | "em_andamento" | "concluida" | "cancelada";
  created_at: string;
  updated_at: string;
};

export type TipoCursoAnrc = "socorrista_aph" | "bombeiro_civil" | "reciclagem_aph";

export type CurParcela = {
  numero: number;
  valor: number;
  data: string;
  recebido_por: string;
  pago: boolean;
};

export type CurPessoa = {
  id: string;
  nome: string;
  papel: "aluno" | "instrutor";
  tipo_curso?: TipoCursoAnrc;
  cidade_curso?: string;
  tamanho_camisa?: string;
  dia_vencimento?: string;
  como_conheceu?: "instagram" | "indicacao" | "outro" | "";
  como_conheceu_outro?: string;
  profissao?: string;
  data_nascimento?: string;
  tipo_sanguineo?: string;
  sexo?: "masculino" | "feminino" | "";
  cpf: string;
  telefone: string;
  email: string;
  mae?: string;
  pai?: string;
  escolaridade?: "fundamental" | "medio" | "superior" | "incompleto" | "";
  rua?: string;
  numero?: string;
  bairro?: string;
  cep?: string;
  cidade?: string;
  uf?: string;
  certificado_anterior?: string;
  foto_3x4_url?: string;
  foto_3x4_nome?: string;
  foto_3x4_path?: string;
  anexo_certidao_url?: string;
  anexo_certidao_nome?: string;
  anexo_certidao_path?: string;
  anexo_residencia_url?: string;
  anexo_residencia_nome?: string;
  anexo_residencia_path?: string;
  anexo_rg_cpf_url?: string;
  anexo_rg_cpf_nome?: string;
  anexo_rg_cpf_path?: string;
  anexo_outros_url?: string;
  anexo_outros_nome?: string;
  anexo_outros_path?: string;
  anexo_pagamento_url?: string;
  anexo_pagamento_nome?: string;
  anexo_pagamento_path?: string;
  forma_pagamento?: "boleto_mensal" | "cartao_mensal" | "pix" | "cartao_credito" | "avista_5" | "boleto_pix" | "";
  valor_total_curso?: number;
  qtd_parcelas?: number;
  parcelas?: CurParcela[];
  situacao_pagamento?: "pendente" | "quitado";
  anotacoes_financeiro?: string;
  turma_id?: string;
  turma_nome: string;
  ativo: boolean;
  created_at: string;
  updated_at: string;
};

export const TIPO_CURSO_LABEL: Record<TipoCursoAnrc, string> = {
  socorrista_aph: "Socorrista APH",
  bombeiro_civil: "Bombeiro Civil",
  reciclagem_aph: "Reciclagem APH",
};

export const PARCELAS_POR_CURSO: Record<TipoCursoAnrc, number> = {
  socorrista_aph: 5,
  bombeiro_civil: 10,
  reciclagem_aph: 3,
};

export type StatusPresenca = "P" | "F" | "J";

export type CurFrequencia = {
  id: string;
  turma_id: string;
  turma_nome: string;
  data: string; // YYYY-MM-DD
  tema: string;
  registros: Record<string, StatusPresenca>;
  created_at: string;
  updated_at: string;
};

export function criarParcelasPadrao(tipo: TipoCursoAnrc, existentes?: CurParcela[]): CurParcela[] {
  const total = PARCELAS_POR_CURSO[tipo] || 5;
  const lista: CurParcela[] = [];
  for (let i = 1; i <= total; i++) {
    const prev = existentes?.find((p) => p.numero === i);
    lista.push(
      prev
        ? {
            numero: i,
            valor: Number(prev.valor || 0),
            data: prev.data || "",
            recebido_por: prev.recebido_por || "",
            pago: Boolean(prev.pago || (Number(prev.valor || 0) > 0 && prev.data)),
          }
        : { numero: i, valor: 0, data: "", recebido_por: "", pago: false },
    );
  }
  return lista;
}

function uuid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Hook em tempo real (Firestore onSnapshot) para qualquer coleção `adscontrol_<prefix>_<table>`.
 */
export function useRealtimeCollection<T extends { id: string; created_at?: string }>(
  collectionKey: string,
) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const colRef = collection(firestoreDb, adscontrolCollectionName(collectionKey));
    const unsub = onSnapshot(
      colRef,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T)
          .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")));
        setItems(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );
    return () => unsub();
  }, [collectionKey]);

  const salvar = async (
    data: Omit<T, "id" | "created_at" | "updated_at"> & { id?: string; created_at?: string },
  ) => {
    const now = new Date().toISOString();
    const id = data.id || uuid();
    const colRef = collection(firestoreDb, adscontrolCollectionName(collectionKey));
    const limpo: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      if (v !== undefined) limpo[k] = v;
    }
    await setDoc(doc(colRef, id), {
      ...limpo,
      id,
      created_at: data.created_at || now,
      updated_at: now,
    });
    return id;
  };

  const remover = async (id: string) => {
    const colRef = collection(firestoreDb, adscontrolCollectionName(collectionKey));
    await deleteDoc(doc(colRef, id));
  };

  return { items, loading, salvar, remover };
}

export const SETOR_USUARIO_LABEL: Record<HcUsuarioSetor["setor"], string> = {
  financeiro: "Financeiro",
  homecare_adm: "Home Care · Administrativo",
  homecare_farmacia: "Home Care · Farmácia",
  direcao: "Direção Geral",
  cursos: "Cursos e Capacitações",
};

export const PERFIL_USUARIO_LABEL: Record<HcUsuarioSetor["perfil"], string> = {
  gestor: "Gestor",
  operador: "Operador",
  leitor: "Leitor",
};
