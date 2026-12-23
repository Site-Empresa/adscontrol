import { extractText } from "unpdf";
import type { ComplexidadePad } from "@/lib/homecare-store";

export type DadosPadExtraidos = {
  arquivo: string;
  textoExtraido: boolean;
  textoBruto: string;
  numero: string | null;
  convenio: string | null;
  complexidade: ComplexidadePad | null;
  data_inicio: string | null; // YYYY-MM-DD
  data_renovacao: string | null; // YYYY-MM-DD
  valor_mensal: number | null;
  servicos: string | null;
  observacoes: string | null;
  camposDetectados: string[];
};

const OPERADORAS_CONHECIDAS: Array<{ pattern: RegExp; nome: string }> = [
  { pattern: /\bunimed\b/i, nome: "Unimed" },
  { pattern: /\bbradesco\s*sa[úu]de\b|\bbradesco\b/i, nome: "Bradesco Saúde" },
  { pattern: /\bsulam[ée]rica\b/i, nome: "SulAmérica" },
  { pattern: /\bcassi\b/i, nome: "CASSI" },
  { pattern: /\bamil\b/i, nome: "Amil" },
  { pattern: /\bhapvida\b/i, nome: "Hapvida" },
  { pattern: /\bgeap\b/i, nome: "GEAP" },
  { pattern: /\bfusex\b/i, nome: "FUSEx" },
  { pattern: /\bpetrobras\b|\bams\b/i, nome: "AMS Petrobras" },
  { pattern: /\bpostal\s*sa[úu]de\b/i, nome: "Postal Saúde" },
  { pattern: /\bcamed\b/i, nome: "CAMED" },
  { pattern: /\bcapesa[úu]de\b|\bcapesesp\b/i, nome: "CAPESESP" },
  { pattern: /\bhumana\s*sa[úu]de\b/i, nome: "Humana Saúde" },
  { pattern: /\bsa[úu]de\s*caixa\b/i, nome: "Saúde Caixa" },
  { pattern: /\bipe\s*sa[úu]de\b/i, nome: "IPE Saúde" },
  { pattern: /\bparticular\b/i, nome: "Particular" },
  { pattern: /\bsus\b|sistema\s+[úu]nico\s+de\s+sa[úu]de/i, nome: "SUS" },
];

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

function parseValorBR(raw: string): number | null {
  const limpo = raw.replace(/[^\d.,]/g, "").trim();
  if (!limpo) return null;
  // Ex: 12.345,67 -> 12345.67
  const normalized = limpo.includes(",")
    ? limpo.replace(/\./g, "").replace(",", ".")
    : limpo;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

function limparLinha(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

export async function extrairDadosPadPDF(file: File): Promise<DadosPadExtraidos> {
  const base: DadosPadExtraidos = {
    arquivo: file.name,
    textoExtraido: false,
    textoBruto: "",
    numero: null,
    convenio: null,
    complexidade: null,
    data_inicio: null,
    data_renovacao: null,
    valor_mensal: null,
    servicos: null,
    observacoes: null,
    camposDetectados: [],
  };

  let texto = "";
  try {
    const buffer = await file.arrayBuffer();
    const res = await extractText(new Uint8Array(buffer), { mergePages: true });
    texto = res.text ?? "";
  } catch {
    return base;
  }

  const textoLimpo = texto.replace(/\r/g, "\n").replace(/[ \t]+/g, " ").trim();
  if (!textoLimpo) return base;

  base.textoExtraido = true;
  base.textoBruto = textoLimpo;

  const linhas = textoLimpo
    .split("\n")
    .map((l) => limparLinha(l))
    .filter(Boolean);

  // 1. Número do PAD / Protocolo / Guia
  const padPatterns = [
    /\b(PAD[\s\-\/]*\d{2,4}[\s\-\/]*\d{1,6})\b/i,
    /(?:n[º°o\.]?\s*(?:do\s+)?pad|pad\s*n[º°o\.]?|plano\s+assistencial\s*n[º°o\.]?|protocolo|guia|autoriza[çc][ãa]o|senha)\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-\/\.]{2,28})/i,
  ];
  for (const rx of padPatterns) {
    const m = textoLimpo.match(rx);
    if (m?.[1]) {
      const cand = m[1].replace(/\s+/g, "-").trim();
      if (cand.length >= 3 && /\d/.test(cand)) {
        base.numero = cand.toUpperCase();
        base.camposDetectados.push("Número do PAD");
        break;
      }
    }
  }

  // 2. Convênio / Operadora
  const convLabel = textoLimpo.match(
    /(?:conv[êe]nio|operadora|plano\s+de\s+sa[úu]de|fonte\s+pagadora)\s*[:\-]\s*([^\n;|]{2,60})/i
  );
  if (convLabel?.[1]) {
    const cand = limparLinha(convLabel[1]).replace(/\s+(carteirinha|matr[íi]cula|cpf|data|plano).*$/i, "").trim();
    if (cand.length >= 2) {
      base.convenio = cand;
    }
  }
  if (!base.convenio) {
    for (const op of OPERADORAS_CONHECIDAS) {
      if (op.pattern.test(textoLimpo)) {
        base.convenio = op.nome;
        break;
      }
    }
  }
  if (base.convenio) base.camposDetectados.push("Convênio");

  // 3. Complexidade
  const lower = textoLimpo.toLowerCase();
  if (
    /interna[çc][ãa]o\s+domiciliar|\bid\s*24\s*h|\b24\s*horas\b|ventila[çc][ãa]o\s+mec[âa]nica|uti\s+domiciliar|t[ée]cnico\s+de\s+enfermagem\s+24/i.test(
      lower
    )
  ) {
    base.complexidade = "internacao_domiciliar";
  } else if (
    /alta\s+complexidade|\bad\s*3\b|complexidade\s*[:\-]?\s*alta|\b12\s*h\b|\b12\s*horas\b/i.test(lower)
  ) {
    base.complexidade = "alta";
  } else if (/m[ée]dia\s+complexidade|\bad\s*2\b|complexidade\s*[:\-]?\s*m[ée]dia/i.test(lower)) {
    base.complexidade = "media";
  } else if (/baixa\s+complexidade|\bad\s*1\b|complexidade\s*[:\-]?\s*baixa|assist[êe]ncia\s+pontual/i.test(lower)) {
    base.complexidade = "baixa";
  }
  if (base.complexidade) base.camposDetectados.push("Complexidade");

  // 4. Datas: Vigência (intervalo), Início e Renovação/Revisão
  const faixaVigencia = textoLimpo.match(
    /(?:vig[êe]ncia|per[íi]odo|validade)\s*[:\-]?\s*(\d{2}[\/\-]\d{2}[\/\-]\d{2,4})\s*(?:a|at[ée]|-|–)\s*(\d{2}[\/\-]\d{2}[\/\-]\d{2,4})/i
  );
  if (faixaVigencia) {
    base.data_inicio = brDateToIso(faixaVigencia[1]);
    base.data_renovacao = brDateToIso(faixaVigencia[2]);
  }

  if (!base.data_inicio) {
    const mIni = textoLimpo.match(
      /(?:in[íi]cio|data\s+de\s+in[íi]cio|admiss[ãa]o|emiss[ãa]o|vig[êe]ncia\s+inicial|data\s+do\s+pad)\s*[:\-]?\s*(\d{2}[\/\-]\d{2}[\/\-]\d{2,4})/i
    );
    if (mIni?.[1]) base.data_inicio = brDateToIso(mIni[1]);
  }

  if (!base.data_renovacao) {
    const mRen = textoLimpo.match(
      /(?:renova[çc][ãa]o|revis[ãa]o|pr[óo]xima\s+revis[ãa]o|reavalia[çc][ãa]o|t[ée]rmino|fim\s+da\s+vig[êe]ncia|validade|v[áa]lido\s+at[ée])\s*[:\-]?\s*(\d{2}[\/\-]\d{2}[\/\-]\d{2,4})/i
    );
    if (mRen?.[1]) base.data_renovacao = brDateToIso(mRen[1]);
  }

  if (base.data_inicio) base.camposDetectados.push("Data de Início");
  if (base.data_renovacao) base.camposDetectados.push("Data de Renovação");

  // 5. Valor Mensal
  const valorPatterns = [
    /(?:valor\s+mensal|total\s+mensal|mensalidade|valor\s+do\s+pad|valor\s+total|valor\s+global)\s*[:\-]?\s*(?:r\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/i,
    /r\$\s*(\d{1,3}(?:\.\d{3})*,\d{2})/i,
  ];
  for (const rx of valorPatterns) {
    const m = textoLimpo.match(rx);
    if (m?.[1]) {
      const v = parseValorBR(m[1]);
      if (v && v >= 50) {
        base.valor_mensal = v;
        base.camposDetectados.push("Valor Mensal");
        break;
      }
    }
  }

  // 6. Serviços / Equipe / Procedimentos / Materiais / Equipamentos
  const palavrasServico =
    /(enfermagem|t[ée]cnico|enfermeir|fisioterap|fonoaudiolog|nutri[çc][ãa]o|nutricionist|m[ée]dic|visita|plant[ãa]o|oxigenoterapia|concentrador|aspirador|cama\s+hospitalar|colch[ãa]o|bomba\s+de\s+infus[ãa]o|dieta\s+enteral|curativo|sonda|fralda|medica[çc][ãa]o|medicamento|insumo|material)/i;

  const linhasServicos: string[] = [];
  for (const l of linhas) {
    if (l.length < 6 || l.length > 180) continue;
    if (palavrasServico.test(l) && !linhasServicos.includes(l)) {
      linhasServicos.push(l);
      if (linhasServicos.length >= 8) break;
    }
  }
  if (linhasServicos.length > 0) {
    base.servicos = linhasServicos.join(" · ");
    base.camposDetectados.push("Serviços / Itens");
  }

  // 7. Observações (CID, Diagnóstico, Médico)
  const obsParts: string[] = [];
  const cid = textoLimpo.match(/\b(CID(?:\s*[-:]?\s*10)?\s*[:\-]?\s*[A-Z]\d{2}(?:\.\d)?)\b/i);
  if (cid?.[1]) obsParts.push(limparLinha(cid[1]));

  const diag = textoLimpo.match(/(?:diagn[óo]stico|hip[óo]tese\s+diagn[óo]stica)\s*[:\-]\s*([^\n]{3,140})/i);
  if (diag?.[1]) obsParts.push(`Diagnóstico: ${limparLinha(diag[1])}`);

  const med = textoLimpo.match(/(?:m[ée]dico(?:\s+assistente|\s+solicitante)?|respons[áa]vel\s+t[ée]cnico)\s*[:\-]\s*([^\n]{3,100})/i);
  if (med?.[1]) obsParts.push(`Médico: ${limparLinha(med[1])}`);

  if (obsParts.length > 0) {
    base.observacoes = obsParts.join(" | ");
    base.camposDetectados.push("Observações clínicas");
  }

  return base;
}
