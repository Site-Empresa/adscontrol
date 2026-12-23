import { extractText } from "unpdf";
import type { CategoriaDocumento } from "@/lib/homecare-store";

export type DadosDocumentoExtraidos = {
  arquivo: string;
  textoExtraido: boolean;
  textoBruto: string;
  titulo: string | null;
  categoria: CategoriaDocumento | null;
  validade: string | null; // YYYY-MM-DD
  observacoes: string | null;
  camposDetectados: string[];
};

function brDateToIso(br: string): string | null {
  const m = br.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{2,4})/);
  if (!m) return null;
  const dd = Number(m[1]);
  const mm = Number(m[2]);
  let yyyy = Number(m[3]);
  if (yyyy < 100) yyyy += 2000;
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yyyy < 2000 || yyyy > 2100) return null;
  return `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

function limparLinha(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

export function tituloDoNomeArquivo(nomeArquivo: string): string {
  return nomeArquivo
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function extrairDadosDocumentoPDF(file: File): Promise<DadosDocumentoExtraidos> {
  const base: DadosDocumentoExtraidos = {
    arquivo: file.name,
    textoExtraido: false,
    textoBruto: "",
    titulo: null,
    categoria: null,
    validade: null,
    observacoes: null,
    camposDetectados: [],
  };

  let texto = "";
  try {
    const buffer = await file.arrayBuffer();
    const res = await extractText(new Uint8Array(buffer), { mergePages: true });
    texto = res.text ?? "";
  } catch {
    base.titulo = tituloDoNomeArquivo(file.name) || null;
    return base;
  }

  const textoLimpo = texto.replace(/\r/g, "\n").replace(/[ \t]+/g, " ").trim();
  if (!textoLimpo) {
    base.titulo = tituloDoNomeArquivo(file.name) || null;
    return base;
  }

  base.textoExtraido = true;
  base.textoBruto = textoLimpo;

  const linhas = textoLimpo
    .split("\n")
    .map((l) => limparLinha(l))
    .filter((l) => l.length >= 3);

  const lower = textoLimpo.toLowerCase();

  // 1. Categoria automática
  if (
    /prescri[çc][ãa]o\s+m[ée]dica|receitu[áa]rio|uso\s+oral|uso\s+cont[íi]nuo|posologia|tomar\s+\d|administrar\s+\d|mg\/ml|comprimid/i.test(
      lower
    )
  ) {
    base.categoria = "prescricao";
  } else if (
    /procedimento\s+operacional\s+padr[ãa]o|\bpop\b|protocolo\s+operacional|instru[çc][ãa]o\s+de\s+trabalho/i.test(
      lower
    )
  ) {
    base.categoria = "pop";
  } else if (
    /termo\s+de\s+(consentimento|responsabilidade|ades[ãa]o|ci[êe]ncia|alta|recebimento|compromisso)|declaro\s+para\s+os\s+devidos/i.test(
      lower
    )
  ) {
    base.categoria = "termo";
  } else if (
    /laudo\s+(m[ée]dico|cl[íi]nico|t[ée]cnico|de\s+exame)|relat[óo]rio\s+m[ée]dico|resultado\s+de\s+exame|atestado\s+m[ée]dico|parecer\s+m[ée]dico/i.test(
      lower
    )
  ) {
    base.categoria = "laudo";
  } else {
    base.categoria = "outro";
  }
  base.camposDetectados.push("Categoria");

  // 2. Título sugerido (tenta cabeçalho útil ou nome do arquivo)
  const tituloMatch = textoLimpo.match(
    /\b((?:prescri[çc][ãa]o\s+m[ée]dica|receitu[áa]rio(?:\s+de\s+controle\s+especial)?|laudo\s+m[ée]dico|relat[óo]rio\s+m[ée]dico|termo\s+de\s+[a-zçãõáéíóú\s]{3,40}|procedimento\s+operacional\s+padr[ãa]o(?:\s*[-–]\s*[^\n]{3,60})?))\b/i
  );
  if (tituloMatch?.[1]) {
    base.titulo = limparLinha(tituloMatch[1]).slice(0, 120);
  } else {
    const primeiraLinhaUtil = linhas.find(
      (l) => l.length >= 6 && l.length <= 100 && !/^\d{2}\/\d{2}\/\d{4}$/.test(l)
    );
    base.titulo = primeiraLinhaUtil || tituloDoNomeArquivo(file.name) || null;
  }
  if (base.titulo) base.camposDetectados.push("Título");

  // 3. Validade / Revisão
  const mVal = textoLimpo.match(
    /(?:validade|v[áa]lido\s+at[ée]|pr[óo]xima\s+revis[ãa]o|revis[ãa]o|vig[êe]ncia\s+at[ée]|vencimento)\s*[:\-]?\s*(\d{2}[\/\-]\d{2}[\/\-]\d{2,4})/i
  );
  if (mVal?.[1]) {
    base.validade = brDateToIso(mVal[1]);
    if (base.validade) base.camposDetectados.push("Validade");
  }

  // 4. Observações (CID, Médico/CRM, resumo)
  const obsParts: string[] = [];
  const cid = textoLimpo.match(/\b(CID(?:\s*[-:]?\s*10)?\s*[:\-]?\s*[A-Z]\d{2}(?:\.\d)?)\b/i);
  if (cid?.[1]) obsParts.push(limparLinha(cid[1]));

  const crm = textoLimpo.match(/\b(CRM[\s\-\/]*[A-Z]{0,2}\s*[:\-]?\s*\d{3,8})\b/i);
  if (crm?.[1]) obsParts.push(limparLinha(crm[1]));

  const med = textoLimpo.match(/(?:dr\.?a?\.?\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-zà-ú]+(?:\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-zà-ú]+){1,3})/);
  if (med?.[0]) obsParts.push(`Profissional: ${limparLinha(med[0])}`);

  if (obsParts.length === 0) {
    const resumo = linhas.slice(0, 4).join(" · ").slice(0, 260);
    if (resumo) obsParts.push(resumo);
  }

  if (obsParts.length > 0) {
    base.observacoes = obsParts.join(" | ");
    base.camposDetectados.push("Observações");
  }

  return base;
}
