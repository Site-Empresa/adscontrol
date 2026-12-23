import { collection, getDocs } from "firebase/firestore";
import { adscontrolCollectionName, firestoreDb } from "@/integrations/firebase/client";

const COLECOES_BACKUP = [
  // Financeiro
  "corp_empresas",
  "fin_lancamentos",
  "fin_baixas",
  "fin_contas",
  "fin_categorias",
  "fin_contrapartes",
  "fin_orcamentos",
  "fin_compras",
  "fin_precificacao",
  "fin_fiscal",
  "fin_centros_custo",
  "fin_setores",
  "fin_projetos",
  "fin_contratos",
  // Calendários
  "calendario_anotacoes",
  "calendario_ciencia",
  // Home Care & Farmácia
  "hc_pacientes",
  "hc_pads",
  "hc_rds",
  "hc_estoque",
  "hc_mov_estoque",
  "hc_retiradas",
  "hc_controlados",
  "hc_equipamentos",
  "hc_chamados",
  "hc_documentos",
  "hc_patrimonio_adm",
  "hc_estoque_adm",
  "hc_auditoria",
  "hc_qualidade",
  "hc_config",
  // Direção Geral & Cursos
  "dir_tarefas",
  "dir_aprovacoes",
  "cur_cursos",
  "cur_turmas",
  "cur_pessoas",
  // Acessos
  "usuarios_acesso",
  "corp_auditoria",
];

export async function baixarBackupCompletoAdsControl(): Promise<{
  totalRegistros: number;
  colecoesComDados: number;
  arquivo: string;
}> {
  const dados: Record<string, unknown[]> = {};
  let totalRegistros = 0;
  let colecoesComDados = 0;

  await Promise.all(
    COLECOES_BACKUP.map(async (nome) => {
      try {
        const snap = await getDocs(collection(firestoreDb, adscontrolCollectionName(nome)));
        const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (rows.length > 0) {
          dados[nome] = rows;
          totalRegistros += rows.length;
          colecoesComDados += 1;
        }
      } catch {
        // Ignora coleção inacessível sem interromper o backup das demais
      }
    }),
  );

  const agora = new Date();
  const dataStr = agora.toISOString().slice(0, 10);
  const arquivo = `backup-adscontrol-${dataStr}.json`;

  const payload = {
    sistema: "ADS CONTROL · ADS EVOLUTION",
    gerado_em: agora.toISOString(),
    total_registros: totalRegistros,
    colecoes_exportadas: colecoesComDados,
    dados,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = arquivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return { totalRegistros, colecoesComDados, arquivo };
}
