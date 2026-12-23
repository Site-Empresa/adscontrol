/**
 * Rascunhos de formulários das interfaces corporativas (EVOMENTIS CONTROL).
 *
 * - Gravados no navegador do próprio usuário (chave inclui o ID do usuário) e
 *   apagados ao sair do sistema ou após `RASCUNHO_VALIDADE_MS`.
 * - Campos pessoais/sensíveis (CPF, contato, endereço, dados bancários, senhas)
 *   NUNCA são gravados: precisam ser preenchidos de novo e a tela avisa.
 * - Cada rascunho guarda a "assinatura" do registro original. Se o registro
 *   mudou no banco depois do rascunho, ele não é aplicado sozinho: o usuário
 *   decide recuperar ou descartar (evita sobrescrever dados novos com antigos).
 * - Rascunho local nunca é um registro salvo: só a resposta válida do banco é.
 *
 * O HOME CARE mantém seus mecanismos próprios (`form-draft.ts`).
 */

export const RASCUNHO_PREFIXO = "evo:rascunho:";
export const RASCUNHO_VALIDADE_MS = 72 * 60 * 60 * 1000;

/** Trechos de nome de campo cujo conteúdo não pode ir para o armazenamento local. */
const PADROES_SENSIVEIS = [
  "cpf", "cnpj_pessoal", "rg", "cnh", "telefone", "celular", "whatsapp", "email", "e_mail",
  "endereco", "cep", "data_nascimento", "nascimento", "senha", "password", "token",
  "agencia", "conta_bancaria", "numero_conta", "pix", "cartao", "diagnostico", "prontuario",
];

const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Nomes que só são sensíveis exatamente assim (ex.: "documento" = CPF/CNPJ; "documento_numero" = nº de nota). */
const NOMES_SENSIVEIS_EXATOS = ["documento", "conta", "senha_atual", "nova_senha", "credencial", "chave_api", "api_key", "secret"];

export function campoSensivel(nome: string): boolean {
  const n = normalizar(nome);
  if (NOMES_SENSIVEIS_EXATOS.includes(n)) return true;
  return PADROES_SENSIVEIS.some((p) => n === p || n.startsWith(`${p}_`) || n.endsWith(`_${p}`) || n.includes(`_${p}_`));
}

const objetoSimples = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Remove campos sensíveis de um formulário (inclusive em objetos/listas aninhados). */
export function removerSensiveis<T>(dados: T): { dados: T; omitidos: string[] } {
  const omitidos: string[] = [];
  const limpar = (v: unknown, caminho: string): unknown => {
    if (Array.isArray(v)) return v.map((x, i) => limpar(x, `${caminho}[${i}]`));
    if (!objetoSimples(v)) return v;
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) {
      if (campoSensivel(k)) {
        if (x !== "" && x !== null && x !== undefined) omitidos.push(caminho ? `${caminho}.${k}` : k);
        continue;
      }
      out[k] = limpar(x, caminho ? `${caminho}.${k}` : k);
    }
    return out;
  };
  return { dados: limpar(dados, "") as T, omitidos };
}

/** Serialização estável (ordem de chaves) para comparar estados de formulário. */
export function assinatura(valor: unknown): string {
  const ordenar = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(ordenar);
    if (v && typeof v === "object") {
      return Object.fromEntries(Object.keys(v as Record<string, unknown>).sort().map((k) => [k, ordenar((v as Record<string, unknown>)[k])]));
    }
    return v === undefined ? null : v;
  };
  try {
    return JSON.stringify(ordenar(valor));
  } catch {
    return "";
  }
}

export type RascunhoGravado<T> = {
  v: 2;
  usuario: string;
  salvoEm: number;
  /** Assinatura do registro original no momento em que a edição começou. */
  base: string | null;
  dados: T;
  omitidos: string[];
};

export type SituacaoRascunho = "ausente" | "expirado" | "outro_usuario" | "compativel" | "desatualizado";

export function avaliarRascunho<T>(
  r: RascunhoGravado<T> | null,
  ctx: { usuario: string; baseAtual: string | null; agora: number },
): SituacaoRascunho {
  if (!r) return "ausente";
  if (r.usuario !== ctx.usuario) return "outro_usuario";
  if (ctx.agora - r.salvoEm > RASCUNHO_VALIDADE_MS) return "expirado";
  if (r.base !== null && ctx.baseAtual !== null && r.base !== ctx.baseAtual) return "desatualizado";
  return "compativel";
}

type Armazenamento = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

function armazenamentoPadrao(): Armazenamento | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const chaveRascunho = (usuario: string, escopo: string) => `${RASCUNHO_PREFIXO}${usuario}:${escopo}`;

export function gravarRascunho<T>(
  usuario: string,
  escopo: string,
  dados: T,
  base: string | null,
  agora = Date.now(),
  st: Armazenamento | null = armazenamentoPadrao(),
): RascunhoGravado<T> | null {
  if (!st) return null;
  const { dados: limpo, omitidos } = removerSensiveis(dados);
  const reg: RascunhoGravado<T> = { v: 2, usuario, salvoEm: agora, base, dados: limpo, omitidos };
  try {
    st.setItem(chaveRascunho(usuario, escopo), JSON.stringify(reg));
    return reg;
  } catch {
    return null;
  }
}

export function lerRascunho<T>(usuario: string, escopo: string, st: Armazenamento | null = armazenamentoPadrao()): RascunhoGravado<T> | null {
  if (!st) return null;
  try {
    const raw = st.getItem(chaveRascunho(usuario, escopo));
    if (!raw) return null;
    const r = JSON.parse(raw) as RascunhoGravado<T>;
    return r && r.v === 2 ? r : null;
  } catch {
    return null;
  }
}

export function apagarRascunho(usuario: string, escopo: string, st: Armazenamento | null = armazenamentoPadrao()) {
  try {
    st?.removeItem(chaveRascunho(usuario, escopo));
  } catch {
    /* noop */
  }
}

/** Remove todos os rascunhos do armazenamento (ao sair do sistema) ou apenas os expirados. */
export function limparRascunhos(opts: { somenteExpirados?: boolean; agora?: number } = {}, st: Armazenamento | null = armazenamentoPadrao()) {
  if (!st) return;
  const agora = opts.agora ?? Date.now();
  const alvos: string[] = [];
  try {
    for (let i = 0; i < st.length; i += 1) {
      const k = st.key(i);
      if (!k || !k.startsWith(RASCUNHO_PREFIXO)) continue;
      if (!opts.somenteExpirados) { alvos.push(k); continue; }
      try {
        const r = JSON.parse(st.getItem(k) ?? "null") as RascunhoGravado<unknown> | null;
        if (!r || agora - r.salvoEm > RASCUNHO_VALIDADE_MS) alvos.push(k);
      } catch {
        alvos.push(k);
      }
    }
    alvos.forEach((k) => st.removeItem(k));
  } catch {
    /* noop */
  }
}

/** Mescla o rascunho com o estado atual: campos omitidos (sensíveis) mantêm o valor atual. */
export function mesclarRascunho<T>(atual: T, dados: T): T {
  if (objetoSimples(atual) && objetoSimples(dados)) {
    const out: Record<string, unknown> = { ...atual };
    for (const [k, v] of Object.entries(dados)) out[k] = objetoSimples(atual[k]) && objetoSimples(v) ? mesclarRascunho(atual[k], v) : v;
    return out as T;
  }
  return dados;
}

export const ROTULO_CAMPO_SENSIVEL = "dados pessoais (CPF, contato, endereço) e bancários";
