import principalAsset from "@/assets/vital-family-logo-principal-oficial.jpg.asset.json";
import compactaAsset from "@/assets/vital-family-monograma-oficial.jpg.asset.json";
import { supabase } from "@/integrations/supabase/client";

export type InstitutionalConfig = {
  id: string;
  nome_empresa: string;
  nome_fantasia: string;
  nome_sistema: string;
  subtitulo_sistema: string;
  cnpj: string | null;
  telefone: string | null;
  email: string | null;
  endereco: string | null;
  site: string | null;
  logo_principal_url: string | null;
  logo_compacta_url: string | null;
  cor_primaria: string;
  cor_destaque: string;
};

export const INSTITUTIONAL_DEFAULTS = {
  id: "vital-family",
  nomeEmpresa: "Vital Family Assistência em Saúde",
  nomeFantasia: "Vital Family",
  nomeSistema: "Vital Family Control",
  subtituloSistema: "Gestão Integrada Home Care",
  logoPrincipalUrl: principalAsset.url,
  logoCompactaUrl: compactaAsset.url,
  corPrimaria: "#0F2747",
  corDestaque: "#C8A96A",
} as const;

export async function getInstitutionalConfig(): Promise<InstitutionalConfig> {
  const { data, error } = await supabase.from("configuracao_institucional").select("id, nome_empresa, nome_fantasia, nome_sistema, subtitulo_sistema, cnpj, telefone, email, endereco, site, logo_principal_url, logo_compacta_url, cor_primaria, cor_destaque").eq("id", INSTITUTIONAL_DEFAULTS.id).maybeSingle();
  if (error || !data) {
    return {
      id: INSTITUTIONAL_DEFAULTS.id,
      nome_empresa: INSTITUTIONAL_DEFAULTS.nomeEmpresa,
      nome_fantasia: INSTITUTIONAL_DEFAULTS.nomeFantasia,
      nome_sistema: INSTITUTIONAL_DEFAULTS.nomeSistema,
      subtitulo_sistema: INSTITUTIONAL_DEFAULTS.subtituloSistema,
      cnpj: null, telefone: null, email: null, endereco: null, site: null,
      logo_principal_url: INSTITUTIONAL_DEFAULTS.logoPrincipalUrl,
      logo_compacta_url: INSTITUTIONAL_DEFAULTS.logoCompactaUrl,
      cor_primaria: INSTITUTIONAL_DEFAULTS.corPrimaria,
      cor_destaque: INSTITUTIONAL_DEFAULTS.corDestaque,
    };
  }
  return data as InstitutionalConfig;
}