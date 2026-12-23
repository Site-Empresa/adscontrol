export type BancoPagamento = {
  id: string;
  nome: string;
  url: string;
  codigo?: string;
};

export const BANCOS_PAGAMENTO: BancoPagamento[] = [
  { id: "itau", nome: "Itaú Empresas", url: "https://www.itau.com.br/empresas", codigo: "341" },
  { id: "bradesco", nome: "Bradesco Net Empresa", url: "https://banco.bradesco/html/pessoajuridica/index.shtm", codigo: "237" },
  { id: "bb", nome: "Banco do Brasil (PJ)", url: "https://www.bb.com.br/site/pra-sua-empresa/", codigo: "001" },
  { id: "santander", nome: "Santander Empresas", url: "https://www.santander.com.br/empresas", codigo: "033" },
  { id: "caixa", nome: "Caixa Econômica", url: "https://internetbanking.caixa.gov.br/", codigo: "104" },
  { id: "inter", nome: "Banco Inter Empresas", url: "https://contadigital.inter.co/", codigo: "077" },
  { id: "sicoob", nome: "Sicoob", url: "https://www.sicoob.com.br/", codigo: "756" },
  { id: "sicredi", nome: "Sicredi", url: "https://www.sicredi.com.br/home/", codigo: "748" },
  { id: "cora", nome: "Cora PJ", url: "https://web.cora.com.br/", codigo: "403" },
  { id: "btg", nome: "BTG Pactual Empresas", url: "https://empresas.btgpactual.com/", codigo: "208" },
  { id: "nubank", nome: "Nubank", url: "https://app.nubank.com.br/", codigo: "260" },
  { id: "c6", nome: "C6 Bank Empresas", url: "https://www.c6bank.com.br/empresas/", codigo: "336" },
  { id: "pagbank", nome: "PagBank", url: "https://acesso.pagseguro.uol.com.br/", codigo: "290" },
  { id: "mercadopago", nome: "Mercado Pago", url: "https://www.mercadopago.com.br/", codigo: "323" },
];

const PREF_BANCO_KEY = "ads-control-banco-pagamento";

export function lerBancoPreferido(): string {
  if (typeof window === "undefined") return "itau";
  try {
    const saved = window.localStorage.getItem(PREF_BANCO_KEY);
    if (saved && BANCOS_PAGAMENTO.some((b) => b.id === saved)) return saved;
  } catch {
    // ignore
  }
  return "itau";
}

export function salvarBancoPreferido(id: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREF_BANCO_KEY, id);
  } catch {
    // ignore
  }
}

export function formatarLinhaDigitavel(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.length === 47) {
    return `${d.slice(0, 5)}.${d.slice(5, 10)} ${d.slice(10, 15)}.${d.slice(15, 21)} ${d.slice(21, 26)}.${d.slice(26, 32)} ${d.slice(32, 33)} ${d.slice(33)}`;
  }
  if (d.length === 48) {
    return `${d.slice(0, 11)}-${d.slice(11, 12)} ${d.slice(12, 23)}-${d.slice(23, 24)} ${d.slice(24, 35)}-${d.slice(35, 36)} ${d.slice(36, 47)}-${d.slice(47, 48)}`;
  }
  return raw;
}

/**
 * Converte linha digitável FEBRABAN (47 dígitos bancário ou 48 dígitos convênio)
 * no código de barras oficial de 44 dígitos.
 */
export function linhaDigitavelParaCodigoBarras(linha: string): string | null {
  const d = linha.replace(/\D/g, "");
  if (d.length === 47) {
    // Banco(3) + Moeda(1) + DV(1) + Fator(4) + Valor(10) + CampoLivre(25)
    return (
      d.slice(0, 4) +
      d.slice(32, 33) +
      d.slice(33, 47) +
      d.slice(4, 9) +
      d.slice(10, 20) +
      d.slice(21, 31)
    );
  }
  if (d.length === 48) {
    // Remove os 4 dígitos verificadores de cada bloco de 12
    return d.slice(0, 11) + d.slice(12, 23) + d.slice(24, 35) + d.slice(36, 47);
  }
  if (d.length === 44) return d;
  return null;
}

/**
 * Padrões oficiais Interleaved 2 of 5 (ITF / FEBRABAN).
 * 0 = barra/espaço estreito (1 unidade), 1 = largo (3 unidades).
 */
const I2OF5_PADROES: Record<string, string> = {
  "0": "00110",
  "1": "10001",
  "2": "01001",
  "3": "11000",
  "4": "00101",
  "5": "10100",
  "6": "01100",
  "7": "00011",
  "8": "10010",
  "9": "01010",
};

export type BarraI2of5 = { x: number; width: number };

export function gerarBarrasI2of5(codigo44: string): { barras: BarraI2of5[]; larguraTotal: number } | null {
  const digits = codigo44.replace(/\D/g, "");
  if (digits.length === 0 || digits.length % 2 !== 0) return null;

  const narrow = 1;
  const wide = 3;
  // Sequência de bits alternando barra (índice par) e espaço (índice ímpar)
  // Start: 0000 (barra estreita, espaço estreito, barra estreita, espaço estreito)
  const seq: number[] = [0, 0, 0, 0];

  for (let i = 0; i < digits.length; i += 2) {
    const p1 = I2OF5_PADROES[digits[i]];
    const p2 = I2OF5_PADROES[digits[i + 1]];
    if (!p1 || !p2) return null;
    for (let j = 0; j < 5; j++) {
      seq.push(p1[j] === "1" ? 1 : 0); // barra
      seq.push(p2[j] === "1" ? 1 : 0); // espaço
    }
  }

  // Stop: 100 (barra larga, espaço estreito, barra estreita)
  seq.push(1, 0, 0);

  const quietZone = 10;
  let x = quietZone;
  const barras: BarraI2of5[] = [];
  for (let i = 0; i < seq.length; i++) {
    const w = seq[i] === 1 ? wide : narrow;
    if (i % 2 === 0) {
      barras.push({ x, width: w });
    }
    x += w;
  }

  return { barras, larguraTotal: x + quietZone };
}

/**
 * Tenta localizar uma linha digitável (47 ou 48 dígitos) salva na observação do lançamento.
 */
export function extrairLinhaDigitavelDoTexto(texto?: string | null): string | null {
  if (!texto) return null;
  const mBanc = texto.match(
    /(\d{5})[.\s]?(\d{5})[\s.]+(\d{5})[.\s]?(\d{6})[\s.]+(\d{5})[.\s]?(\d{6})[\s.]+(\d)[\s.]+(\d{14})/,
  );
  if (mBanc) {
    const d = mBanc.slice(1).join("");
    if (d.length === 47) return d;
  }
  const mConv = texto.match(
    /(\d{11})[-\s]?(\d)[\s]+(\d{11})[-\s]?(\d)[\s]+(\d{11})[-\s]?(\d)[\s]+(\d{11})[-\s]?(\d)/,
  );
  if (mConv) {
    const d = mConv.slice(1).join("");
    if (d.length === 48) return d;
  }
  const mRaw = texto.match(/\b(\d{47,48})\b/);
  return mRaw?.[1] ?? null;
}
