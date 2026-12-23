/**
 * Diretório corporativo mínimo (nome, cargo, setor, foto, contato corporativo).
 * Lido pela função `corp_diretorio`, que nunca expõe CPF, e-mail ou telefone
 * pessoal. Serve para escolher responsáveis, mencionar colegas e mostrar autores.
 */
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export type Colaborador = {
  id: string;
  nome: string;
  cargo: string | null;
  setor: string | null;
  empresa_id: string | null;
  contato: string | null;
  foto_path: string | null;
  ativo: boolean;
};

export const DIRETORIO_QUERY_KEY = ["corp", "diretorio"] as const;

export function useDiretorio() {
  const { user } = useAuth();
  const q = useQuery({
    queryKey: [...DIRETORIO_QUERY_KEY, user?.id],
    enabled: !!user,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("corp_diretorio");
      if (error) throw error;
      return (data ?? []) as Colaborador[];
    },
  });
  const porId = useMemo(() => new Map((q.data ?? []).map((c) => [c.id, c])), [q.data]);
  return {
    ...q,
    ativos: (q.data ?? []).filter((c) => c.ativo),
    porId,
    /** Nome cadastrado; nunca inventa — devolve "—" quando desconhecido. */
    nome: (id: string | null | undefined) => (id ? porId.get(id)?.nome ?? "Colaborador" : "—"),
  };
}

/** URL temporária da foto de perfil (bucket privado). */
export function useFotoPerfil(path: string | null | undefined) {
  return useQuery({
    queryKey: ["corp", "foto", path],
    enabled: !!path,
    staleTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("corp-perfis").createSignedUrl(path!, 3600);
      if (error) return null;
      return data.signedUrl;
    },
  });
}

/** Saudação conforme o horário local. */
export function saudacao(d = new Date()): string {
  const h = d.getHours();
  if (h >= 5 && h < 12) return "Bom dia";
  if (h >= 12 && h < 18) return "Boa tarde";
  return "Boa noite";
}

/** Primeiro nome em caixa de título ("ADSON GABRIEL" → "Adson"). */
export function primeiroNome(nome: string | null | undefined): string | null {
  const p = (nome ?? "").trim().split(/\s+/)[0];
  if (!p) return null;
  return p.charAt(0).toLocaleUpperCase("pt-BR") + p.slice(1).toLocaleLowerCase("pt-BR");
}
