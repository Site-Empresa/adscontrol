/** Regras puras dos cadastros financeiros (sem acesso a banco), usadas pelas telas e pelos testes. */
export const soDigitos = (v: unknown) => String(v ?? '').replace(/\D/g, '');
export const normalizarTexto = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g, ' ');

/** CPF (11 dígitos) = pessoa física; CNPJ (14) = jurídica; outros = não identificado. */
export function pessoaDocumento(doc: unknown): 'PF' | 'PJ' | null {
  const d = soDigitos(doc);
  return d.length === 11 ? 'PF' : d.length === 14 ? 'PJ' : null;
}

type Contraparte = { id: string; nome: string; documento?: string | null };
/**
 * Mesmo CPF/CNPJ bloqueia (é o mesmo cadastro); mesmo nome só alerta (homônimos existem).
 * O próprio registro em edição é ignorado.
 */
export function duplicidadeContraparte(existentes: Contraparte[], alvo: { id?: string; nome: string; documento?: string | null }) {
  const outros = existentes.filter(x => x.id !== alvo.id);
  const doc = soDigitos(alvo.documento);
  return {
    porDocumento: doc ? outros.find(x => soDigitos(x.documento) === doc) ?? null : null,
    porNome: outros.find(x => normalizarTexto(x.nome) === normalizarTexto(alvo.nome)) ?? null,
  };
}

type Conta = { id: string; nome: string; banco?: string | null; agencia?: string | null; conta?: string | null };
/** Mesma instituição + agência + conta (ignorando pontuação e acentos) é a mesma conta bancária. */
export function contaBancariaDuplicada(existentes: Conta[], alvo: { id?: string; banco?: string | null; agencia?: string | null; conta?: string | null }) {
  if (!soDigitos(alvo.conta)) return null;
  return existentes.find(x => x.id !== alvo.id && normalizarTexto(x.banco) === normalizarTexto(alvo.banco) && soDigitos(x.agencia) === soDigitos(alvo.agencia) && soDigitos(x.conta) === soDigitos(alvo.conta)) ?? null;
}
