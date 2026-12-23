import { extractText, extractTextItems, type StructuredTextItem } from "unpdf";
import { normalizarTexto } from "@/lib/fin-cadastros";

export type DadosBoletoExtraidos = {
  arquivo: string;
  linhaDigitavel: string | null;
  linhaDigitavelFormatada: string | null;
  codigoBanco: string | null;
  banco: string | null;
  beneficiario: string | null;
  cnpjBeneficiario: string | null;
  pagador: string | null;
  valor: number | null;
  dataVencimento: string | null; // YYYY-MM-DD
  dataEmissao: string | null; // YYYY-MM-DD
  numeroDocumento: string | null;
  nossoNumero: string | null;
  descricaoSugerida: string;
  observacaoSugerida: string;
  textoExtraido: boolean;
};

const BANCOS: Record<string, string> = {
  "001": "Banco do Brasil",
  "004": "Banco do Nordeste",
  "021": "Banestes",
  "033": "Santander",
  "041": "Banrisul",
  "070": "BRB",
  "077": "Banco Inter",
  "085": "Ailos",
  "104": "Caixa Econômica Federal",
  "136": "Unicred",
  "197": "Stone",
  "208": "BTG Pactual",
  "212": "Banco Original",
  "237": "Bradesco",
  "260": "Nubank",
  "290": "PagSeguro",
  "318": "BMG",
  "323": "Mercado Pago",
  "336": "C6 Bank",
  "341": "Itaú Unibanco",
  "380": "PicPay",
  "389": "Banco Mercantil",
  "403": "Cora",
  "422": "Banco Safra",
  "461": "Asaas",
  "623": "Banco Pan",
  "637": "Sofisa",
  "655": "Neon / Votorantim",
  "707": "Daycoval",
  "745": "Citibank",
  "748": "Sicredi",
  "756": "Sicoob",
};

const FRASES_INSTRUCAO =
  /(qualquer\s+d[úu]vida|contate\s+a\s+operadora|ap[óo]s\s+o\s+vencimento|n[ãa]o\s+receber|sr\.?\s*caixa|pag[áa]vel\s+em|em\s+caso\s+de|juros\s+de|multa\s+de|desconto\s+de|protestar|sujeito\s+a|instru[çc][õo]es|recibo\s+do\s+pagador|ficha\s+de\s+compensa[çc][ãa]o|autentica[çc][ãa]o\s+mec[âa]nica|local\s+de\s+pagamento|uso\s+do\s+banco|corte\s+na\s+linha|este\s+boleto|destacar\s+aqui)/i;

const CABECALHOS_INVALIDOS_DOC =
  /^(esp\.?|esp[ée]cie|aceite|carteira|moeda|data|valor|qtd\.?|quantidade|ag[êe]ncia|real|r\$|dm|ds|np|rc|ou|ns|doc\.?)$/i;

const SUFIXO_EMPRESA =
  /\b(ltda\.?|s\/?a\.?|s\.a\.?|eireli|me|epp|s\/?s|coop(?:erativa)?|associa[çc][ãa]o|instituto|cl[íi]nica|hospital|sa[úu]de|servi[çc]os|com[ée]rcio|ind[úu]stria|distribuidora|tecnologia|gest[ãa]o|bank|banco)\b/i;

function onlyDigits(s: string) {
  return s.replace(/\D/g, "");
}

function addDaysUTC(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Decodifica o fator de vencimento FEBRABAN (4 dígitos),
 * já tratando o reinício de ciclo em 22/02/2025 (fator volta para 1000).
 */
function decodificarFatorVencimento(fator: number): string | null {
  if (!Number.isFinite(fator) || fator <= 0) return null;
  if (fator >= 1000) {
    const cicloAntigo = addDaysUTC("1997-10-07", fator);
    if (cicloAntigo < "2024-01-01") {
      return addDaysUTC("2025-02-22", fator - 1000);
    }
    return cicloAntigo;
  }
  return null;
}

function formatarLinha47(d: string): string {
  return `${d.slice(0, 5)}.${d.slice(5, 10)} ${d.slice(10, 15)}.${d.slice(15, 21)} ${d.slice(21, 26)}.${d.slice(26, 32)} ${d.slice(32, 33)} ${d.slice(33)}`;
}

function formatarLinha48(d: string): string {
  return `${d.slice(0, 11)}-${d.slice(11, 12)} ${d.slice(12, 23)}-${d.slice(23, 24)} ${d.slice(24, 35)}-${d.slice(35, 36)} ${d.slice(36, 47)}-${d.slice(47, 48)}`;
}

function extrairLinhaDigitavel(texto: string): {
  digits: string;
  formatada: string;
  tipo: "bancario" | "convenio";
} | null {
  const mBanc = texto.match(
    /(\d{5})[.\s]?(\d{5})[\s.]+(\d{5})[.\s]?(\d{6})[\s.]+(\d{5})[.\s]?(\d{6})[\s.]+(\d)[\s.]+(\d{14})/,
  );
  if (mBanc) {
    const digits = mBanc.slice(1).join("");
    if (digits.length === 47) {
      return { digits, formatada: formatarLinha47(digits), tipo: "bancario" };
    }
  }

  const mConv = texto.match(
    /(\d{11})[-\s]?(\d)[\s]+(\d{11})[-\s]?(\d)[\s]+(\d{11})[-\s]?(\d)[\s]+(\d{11})[-\s]?(\d)/,
  );
  if (mConv) {
    const digits = mConv.slice(1).join("");
    if (digits.length === 48 && digits.startsWith("8")) {
      return { digits, formatada: formatarLinha48(digits), tipo: "convenio" };
    }
  }

  const mRaw47 = texto.match(/\b(\d{47})\b/);
  if (mRaw47) {
    return { digits: mRaw47[1], formatada: formatarLinha47(mRaw47[1]), tipo: "bancario" };
  }
  const mRaw48 = texto.match(/\b(8\d{47})\b/);
  if (mRaw48) {
    return { digits: mRaw48[1], formatada: formatarLinha48(mRaw48[1]), tipo: "convenio" };
  }

  return null;
}

function brDateToIso(br: string): string | null {
  const m = br.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  const day = Number(dd);
  const mon = Number(mm);
  const yr = Number(yyyy);
  if (yr < 2000 || yr > 2100 || mon < 1 || mon > 12 || day < 1 || day > 31) return null;
  return `${yyyy}-${mm}-${dd}`;
}

function parseValorBRL(str: string): number | null {
  const cleaned = str.replace(/[^\d.,]/g, "").trim();
  if (!cleaned) return null;
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  const n = Number(normalized);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

function extrairDataAposRotulo(texto: string, rotulos: RegExp[]): string | null {
  for (const r of rotulos) {
    const m = texto.match(r);
    if (m?.[1]) {
      const iso = brDateToIso(m[1]);
      if (iso) return iso;
    }
  }
  return null;
}

function extrairValorAposRotulo(texto: string): number | null {
  const patterns = [
    /(?:valor\s*(?:do\s*documento|cobrado|a\s*pagar|total|=)|\(=\)\s*valor\s*(?:do\s*documento|cobrado))[^\dR$]{0,30}(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/i,
    /R\$\s*(\d{1,3}(?:\.\d{3})*,\d{2})/,
  ];
  for (const p of patterns) {
    const m = texto.match(p);
    if (m?.[1]) {
      const v = parseValorBRL(m[1]);
      if (v) return v;
    }
  }
  return null;
}

function limparLinhaNome(raw: string): string | null {
  // Corta na primeira coluna separada por " | "
  let s = raw.split(" | ")[0] ?? raw;
  s = s
    .replace(/CNPJ\/?CPF\s*:?.*$/i, "")
    .replace(/CNPJ\s*:?.*$/i, "")
    .replace(/CPF\s*:?.*$/i, "")
    .replace(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}.*$/, "")
    .replace(/\d{3}\.\d{3}\.\d{3}-\d{2}.*$/, "")
    .replace(/Ag[êe]ncia\s*\/.*$/i, "")
    .replace(/C[óo]digo\s+do\s+Benefici[áa]rio.*$/i, "")
    .replace(/Nosso\s+N[úu]mero.*$/i, "")
    .replace(/Vencimento.*$/i, "")
    .replace(/Telefone\s*:?.*$/i, "")
    .replace(/ANS\s*n[º°o]?.*$/i, "")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  s = s.replace(/^[-–—:.\s]+|[-–—:.\s]+$/g, "").trim();
  if (s.length < 3 || /^\d[\d\s./-]*$/.test(s)) return null;
  if (FRASES_INSTRUCAO.test(s)) return null;
  if (/^(ag[êe]ncia|vencimento|valor|data|esp[ée]cie|carteira|local de pagamento|benefici[áa]rio|cedente|pagador|sacado|cnpj|cpf|telefone|bairro|cep|endere[çc]o)\b/i.test(s)) {
    return null;
  }
  return s.slice(0, 100);
}

function extrairBeneficiario(linhas: string[]): string | null {
  const candidatos: { nome: string; score: number }[] = [];

  const adicionar = (raw: string | null, baseScore: number) => {
    if (!raw) return;
    const limpo = limparLinhaNome(raw);
    if (!limpo) return;
    let score = baseScore;
    if (SUFIXO_EMPRESA.test(limpo)) score += 25;
    if (limpo.length > 65 || limpo.includes(",")) score -= 35;
    if (limpo.split(" ").length > 9) score -= 30;
    candidatos.push({ nome: limpo, score });
  };

  for (let i = 0; i < linhas.length; i++) {
    const line = linhas[i];

    // 1) Rótulo explícito Beneficiário / Cedente / Favorecido / Emitente
    // Ignora "Código do Beneficiário" / "Agência/Código do Beneficiário"
    const segmentos = line.split(" | ");
    for (const seg of segmentos) {
      if (/(?:c[óo]digo\s+do\s+benefici[áa]rio|ag[êe]ncia\s*\/\s*c[óo]digo)/i.test(seg)) {
        continue;
      }
      const m = seg.match(/\b(?:benefici[áa]rio|cedente|favorecido|emitente)\b\s*:?\s*(.*)$/i);
      if (m) {
        const mesmo = m[1]?.trim();
        if (mesmo) {
          adicionar(mesmo, 100);
        } else if (i + 1 < linhas.length) {
          // Próxima linha visual abaixo do cabeçalho "Beneficiário"
          adicionar(linhas[i + 1], 85);
        }
      }
    }

    // 2) Linha com CNPJ do beneficiário: texto antes do CNPJ na mesma linha ou linha imediatamente acima
    if (/\bCNPJ\b|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/.test(line) && !/pagador|sacado/i.test(line)) {
      const antes = line.split(/CNPJ|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/i)[0]?.trim();
      if (antes) adicionar(antes, 75);
      if (i > 0) {
        const acima = linhas[i - 1].replace(/^(?:benefici[áa]rio|cedente|favorecido|emitente)\s*:?\s*/i, "");
        adicionar(acima, 80);
      }
    }
  }

  candidatos.sort((a, b) => b.score - a.score);
  return candidatos[0]?.nome ?? null;
}

function extrairPagador(linhas: string[]): string | null {
  for (let i = 0; i < linhas.length; i++) {
    const segmentos = linhas[i].split(" | ");
    for (const seg of segmentos) {
      if (/recibo\s+do\s+pagador/i.test(seg)) continue;
      const m = seg.match(/\b(?:pagador|sacado)\b\s*:?\s*(.*)$/i);
      if (!m) continue;
      const mesmo = limparLinhaNome(m[1] ?? "");
      if (mesmo) return mesmo;
      if (i + 1 < linhas.length) {
        const prox = limparLinhaNome(linhas[i + 1]);
        if (prox) return prox;
      }
    }
  }
  return null;
}

function extrairNumeroCurto(texto: string, rotulos: RegExp[], exigirDigito = true): string | null {
  for (const r of rotulos) {
    const m = texto.match(r);
    if (m?.[1]) {
      const val = m[1].trim().replace(/[.,;:]+$/, "");
      if (
        val.length >= 2 &&
        val.length <= 40 &&
        !CABECALHOS_INVALIDOS_DOC.test(val) &&
        (!exigirDigito || /\d/.test(val))
      ) {
        return val;
      }
    }
  }
  return null;
}

/**
 * Reconstrói linhas visuais a partir das coordenadas (x, y) reais do PDF,
 * evitando mistura de colunas diferentes no texto extraído.
 */
function reconstruirLinhasVisuais(paginas: StructuredTextItem[][]): string[] {
  const resultado: string[] = [];

  for (const items of paginas) {
    const validos = items.filter((it) => it.str && it.str.trim().length > 0);
    // Ordena de cima para baixo (y decrescente no PDF) e da esquerda para a direita (x crescente)
    validos.sort((a, b) => b.y - a.y || a.x - b.x);

    const linhas: { y: number; itens: StructuredTextItem[] }[] = [];
    for (const item of validos) {
      const existente = linhas.find((l) => Math.abs(l.y - item.y) <= 3.5);
      if (existente) {
        existente.itens.push(item);
      } else {
        linhas.push({ y: item.y, itens: [item] });
      }
    }

    for (const linha of linhas) {
      linha.itens.sort((a, b) => a.x - b.x);
      let textoLinha = "";
      let prevEndX = 0;

      for (let i = 0; i < linha.itens.length; i++) {
        const cur = linha.itens[i];
        const part = cur.str.trim();
        if (!part) continue;

        if (i === 0) {
          textoLinha = part;
        } else {
          const gap = cur.x - prevEndX;
          if (gap > 45) {
            textoLinha += ` | ${part}`;
          } else {
            textoLinha += ` ${part}`;
          }
        }
        prevEndX = cur.x + Math.max(cur.width || 0, part.length * (cur.fontSize || 8) * 0.45);
      }

      const limpo = textoLinha.replace(/\s+/g, " ").trim();
      if (limpo) resultado.push(limpo);
    }
  }

  return resultado;
}

export function analisarTextoBoleto(
  textoBruto: string,
  nomeArquivo: string,
  linhasVisuais?: string[],
): DadosBoletoExtraidos {
  const linhas =
    linhasVisuais && linhasVisuais.length > 0
      ? linhasVisuais
      : textoBruto
          .replace(/\r/g, "\n")
          .split("\n")
          .map((l) => l.replace(/\s+/g, " ").trim())
          .filter(Boolean);

  const textoCompacto = linhas.map((l) => l.replace(/\s*\|\s*/g, " ")).join(" ");

  const linhaInfo = extrairLinhaDigitavel(textoCompacto);
  let codigoBanco: string | null = null;
  let banco: string | null = null;
  let valor: number | null = null;
  let dataVencimento: string | null = null;

  if (linhaInfo?.tipo === "bancario") {
    codigoBanco = linhaInfo.digits.slice(0, 3);
    banco = BANCOS[codigoBanco] ?? `Banco ${codigoBanco}`;
    const fator = Number(linhaInfo.digits.slice(33, 37));
    dataVencimento = decodificarFatorVencimento(fator);
    const centavos = Number(linhaInfo.digits.slice(37, 47));
    if (Number.isFinite(centavos) && centavos > 0) {
      valor = Math.round(centavos) / 100;
    }
  } else if (linhaInfo?.tipo === "convenio") {
    const d = linhaInfo.digits;
    const codBarras = d.slice(0, 11) + d.slice(12, 23) + d.slice(24, 35) + d.slice(36, 47);
    const indicadorValor = codBarras[2];
    if (indicadorValor === "6" || indicadorValor === "8") {
      const centavos = Number(codBarras.slice(4, 15));
      if (Number.isFinite(centavos) && centavos > 0) {
        valor = Math.round(centavos) / 100;
      }
    }
    banco = "Arrecadação / Convênio";
  }

  if (!dataVencimento) {
    dataVencimento = extrairDataAposRotulo(textoCompacto, [
      /vencimento[^\d]{0,25}(\d{2}\/\d{2}\/\d{4})/i,
      /data\s+de\s+vencimento[^\d]{0,25}(\d{2}\/\d{2}\/\d{4})/i,
    ]);
  }
  if (!valor) {
    valor = extrairValorAposRotulo(textoCompacto);
  }

  const dataEmissao = extrairDataAposRotulo(textoCompacto, [
    /data\s+(?:do\s+documento|de\s+emiss[ãa]o|emiss[ãa]o)[^\d]{0,25}(\d{2}\/\d{2}\/\d{4})/i,
    /data\s+processamento[^\d]{0,25}(\d{2}\/\d{2}\/\d{4})/i,
  ]);

  const beneficiario = extrairBeneficiario(linhas);
  const pagador = extrairPagador(linhas);

  let cnpjBeneficiario: string | null = null;
  const mCnpjBen = textoCompacto.match(
    /(?:benefici[áa]rio|cedente)[\s\S]{0,160}?(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})/i,
  );
  if (mCnpjBen?.[1]) {
    cnpjBeneficiario = mCnpjBen[1];
  } else {
    const mCnpjAny = textoCompacto.match(/\b(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})\b/);
    if (mCnpjAny?.[1]) cnpjBeneficiario = mCnpjAny[1];
  }

  const numeroDocumento = extrairNumeroCurto(textoCompacto, [
    /n[º°o.]?\s*(?:do\s*)?documento\s*:?\s*([A-Z0-9./-]{2,30})/i,
    /n[úu]mero\s+do\s+documento\s*:?\s*([A-Z0-9./-]{2,30})/i,
    /fatura\s*n[º°o.]?\s*:?\s*([A-Z0-9./-]{2,30})/i,
  ]);

  const nossoNumero = extrairNumeroCurto(textoCompacto, [
    /nosso\s+n[úu]mero\s*:?\s*([0-9./-]{4,30})/i,
  ]);

  const baseNome = nomeArquivo.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  const docRef = numeroDocumento ?? nossoNumero ?? baseNome;
  const descricaoSugerida = beneficiario
    ? `Boleto · ${beneficiario}${docRef ? ` · Doc ${docRef}` : ""}`
    : `Boleto · ${baseNome}${numeroDocumento ? ` · Doc ${numeroDocumento}` : ""}`;

  const obsPartes: string[] = [];
  if (banco) obsPartes.push(`Banco: ${codigoBanco ? `${codigoBanco} - ` : ""}${banco}`);
  if (beneficiario) obsPartes.push(`Beneficiário: ${beneficiario}${cnpjBeneficiario ? ` (${cnpjBeneficiario})` : ""}`);
  if (nossoNumero) obsPartes.push(`Nosso nº: ${nossoNumero}`);
  if (linhaInfo?.formatada) obsPartes.push(`Linha digitável: ${linhaInfo.formatada}`);

  return {
    arquivo: nomeArquivo,
    linhaDigitavel: linhaInfo?.digits ?? null,
    linhaDigitavelFormatada: linhaInfo?.formatada ?? null,
    codigoBanco,
    banco,
    beneficiario,
    cnpjBeneficiario,
    pagador,
    valor,
    dataVencimento,
    dataEmissao,
    numeroDocumento: docRef,
    nossoNumero,
    descricaoSugerida,
    observacaoSugerida: obsPartes.join(" | "),
    textoExtraido: textoCompacto.length > 20,
  };
}

export async function extrairDadosBoletoPDF(file: File): Promise<DadosBoletoExtraidos> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  try {
    const { items } = await extractTextItems(bytes);
    const linhasVisuais = reconstruirLinhasVisuais(items);
    if (linhasVisuais.length > 0) {
      return analisarTextoBoleto(linhasVisuais.join("\n"), file.name, linhasVisuais);
    }
  } catch {
    // fallback para extractText padrão
  }

  const { text } = await extractText(bytes, { mergePages: true });
  const textoUnido = Array.isArray(text) ? text.join("\n") : String(text ?? "");
  return analisarTextoBoleto(textoUnido, file.name);
}

export function encontrarContraparteDoBoleto(
  dados: DadosBoletoExtraidos,
  contrapartes: { id: string; nome: string; documento?: string | null }[],
): string | null {
  if (dados.cnpjBeneficiario) {
    const alvo = onlyDigits(dados.cnpjBeneficiario);
    const porDoc = contrapartes.find((c) => c.documento && onlyDigits(c.documento) === alvo);
    if (porDoc) return porDoc.id;
  }
  if (dados.beneficiario) {
    const benNorm = normalizarTexto(dados.beneficiario);
    const porNome = contrapartes.find((c) => {
      const n = normalizarTexto(c.nome);
      return n.length >= 4 && (benNorm.includes(n) || n.includes(benNorm));
    });
    if (porNome) return porNome.id;
  }
  return null;
}

const SEGMENTOS_CONVENIO: Record<string, string> = {
  "1": "Prefeituras / IPTU / ISS",
  "2": "Saneamento (Água e Esgoto)",
  "3": "Energia Elétrica e Gás",
  "4": "Telecomunicações",
  "5": "Órgãos Governamentais",
  "6": "Carnês e Assemelhados",
  "7": "Multas de Trânsito",
  "9": "Uso Exclusivo do Banco",
};

function calcularMod10(bloco: string): string {
  let soma = 0;
  let peso = 2;
  for (let i = bloco.length - 1; i >= 0; i--) {
    let prod = Number(bloco[i]) * peso;
    if (prod > 9) prod = Math.floor(prod / 10) + (prod % 10);
    soma += prod;
    peso = peso === 2 ? 1 : 2;
  }
  const resto = soma % 10;
  return String(resto === 0 ? 0 : 10 - resto);
}

function calcularMod11Convenio(bloco: string): string {
  let soma = 0;
  let peso = 2;
  for (let i = bloco.length - 1; i >= 0; i--) {
    soma += Number(bloco[i]) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const resto = soma % 11;
  if (resto === 0 || resto === 1) return "0";
  if (resto === 10) return "1";
  return String(11 - resto);
}

export type BoletoScannerDecodificado = {
  valido: boolean;
  erro?: string;
  tipo: "bancario" | "convenio";
  codigoBarras44: string;
  linhaDigitavel: string;
  linhaDigitavelFormatada: string;
  codigoBanco: string | null;
  banco: string;
  valor: number | null;
  dataVencimento: string | null;
  descricaoSugerida: string;
  observacaoSugerida: string;
};

/**
 * Decodifica leitura de scanner físico de código de barras (44 dígitos FEBRABAN)
 * ou linha digitável colada/bipada (47 dígitos bancário / 48 dígitos convênio).
 */
export function decodificarCodigoBarrasBoleto(entrada: string): BoletoScannerDecodificado {
  const digits = onlyDigits(entrada);

  // 1) Código de barras padrão 44 dígitos (leitor físico 1D/2D)
  if (digits.length === 44) {
    // Convênio / Arrecadação (começa com 8)
    if (digits.startsWith("8")) {
      const seg = digits[1];
      const idValor = digits[2];
      const usaMod10 = idValor === "6" || idValor === "7";
      const calcDv = usaMod10 ? calcularMod10 : calcularMod11Convenio;
      const b1 = digits.slice(0, 11);
      const b2 = digits.slice(11, 22);
      const b3 = digits.slice(22, 33);
      const b4 = digits.slice(33, 44);
      const linha48 = `${b1}${calcDv(b1)}${b2}${calcDv(b2)}${b3}${calcDv(b3)}${b4}${calcDv(b4)}`;
      const valorCentavos = Number(digits.slice(4, 15));
      const valor = Number.isFinite(valorCentavos) && valorCentavos > 0 ? valorCentavos / 100 : null;
      const segNome = SEGMENTOS_CONVENIO[seg] || "Arrecadação / Convênio";
      const formatada = formatarLinha48(linha48);
      return {
        valido: true,
        tipo: "convenio",
        codigoBarras44: digits,
        linhaDigitavel: linha48,
        linhaDigitavelFormatada: formatada,
        codigoBanco: null,
        banco: segNome,
        valor,
        dataVencimento: null,
        descricaoSugerida: `Conta · ${segNome}`,
        observacaoSugerida: `Convênio: ${segNome} | Linha digitável: ${formatada}`,
      };
    }

    // Boleto bancário (44 dígitos)
    const codigoBanco = digits.slice(0, 3);
    const banco = BANCOS[codigoBanco] || `Banco ${codigoBanco}`;
    const fator = Number(digits.slice(5, 9));
    const dataVencimento = decodificarFatorVencimento(fator);
    const valorCentavos = Number(digits.slice(9, 19));
    const valor = Number.isFinite(valorCentavos) && valorCentavos > 0 ? valorCentavos / 100 : null;

    const c1 = digits.slice(0, 4) + digits.slice(19, 24);
    const c2 = digits.slice(24, 34);
    const c3 = digits.slice(34, 44);
    const dvGeral = digits[4];
    const fatorEValor = digits.slice(5, 19);
    const linha47 = `${c1}${calcularMod10(c1)}${c2}${calcularMod10(c2)}${c3}${calcularMod10(c3)}${dvGeral}${fatorEValor}`;
    const formatada = formatarLinha47(linha47);

    return {
      valido: true,
      tipo: "bancario",
      codigoBarras44: digits,
      linhaDigitavel: linha47,
      linhaDigitavelFormatada: formatada,
      codigoBanco,
      banco,
      valor,
      dataVencimento,
      descricaoSugerida: `Boleto · ${banco}`,
      observacaoSugerida: `Banco: ${codigoBanco} - ${banco} | Linha digitável: ${formatada}`,
    };
  }

  // 2) Linha digitável bancária (47 dígitos)
  if (digits.length === 47) {
    const codigoBanco = digits.slice(0, 3);
    const banco = BANCOS[codigoBanco] || `Banco ${codigoBanco}`;
    const fator = Number(digits.slice(33, 37));
    const dataVencimento = decodificarFatorVencimento(fator);
    const valorCentavos = Number(digits.slice(37, 47));
    const valor = Number.isFinite(valorCentavos) && valorCentavos > 0 ? valorCentavos / 100 : null;
    const codigoBarras44 =
      digits.slice(0, 4) +
      digits.slice(32, 33) +
      digits.slice(33, 47) +
      digits.slice(4, 9) +
      digits.slice(10, 20) +
      digits.slice(21, 31);
    const formatada = formatarLinha47(digits);
    return {
      valido: true,
      tipo: "bancario",
      codigoBarras44,
      linhaDigitavel: digits,
      linhaDigitavelFormatada: formatada,
      codigoBanco,
      banco,
      valor,
      dataVencimento,
      descricaoSugerida: `Boleto · ${banco}`,
      observacaoSugerida: `Banco: ${codigoBanco} - ${banco} | Linha digitável: ${formatada}`,
    };
  }

  // 3) Linha digitável convênio (48 dígitos)
  if (digits.length === 48 && digits.startsWith("8")) {
    const semDv =
      digits.slice(0, 11) +
      digits.slice(12, 23) +
      digits.slice(24, 35) +
      digits.slice(36, 47);
    const seg = semDv[1];
    const valorCentavos = Number(semDv.slice(4, 15));
    const valor = Number.isFinite(valorCentavos) && valorCentavos > 0 ? valorCentavos / 100 : null;
    const segNome = SEGMENTOS_CONVENIO[seg] || "Arrecadação / Convênio";
    const formatada = formatarLinha48(digits);
    return {
      valido: true,
      tipo: "convenio",
      codigoBarras44: semDv,
      linhaDigitavel: digits,
      linhaDigitavelFormatada: formatada,
      codigoBanco: null,
      banco: segNome,
      valor,
      dataVencimento: null,
      descricaoSugerida: `Conta · ${segNome}`,
      observacaoSugerida: `Convênio: ${segNome} | Linha digitável: ${formatada}`,
    };
  }

  return {
    valido: false,
    erro: `Código com ${digits.length} dígitos. Boletos precisam de 44 dígitos (scanner) ou 47/48 dígitos (linha digitável).`,
    tipo: "bancario",
    codigoBarras44: digits,
    linhaDigitavel: digits,
    linhaDigitavelFormatada: digits,
    codigoBanco: null,
    banco: "",
    valor: null,
    dataVencimento: null,
    descricaoSugerida: "",
    observacaoSugerida: "",
  };
}
