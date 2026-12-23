import { supabase } from '@/integrations/supabase/client';
import { contaBancariaDuplicada, duplicidadeContraparte, normalizarTexto } from '@/lib/fin-cadastros';

/**
 * Regras de gravação compartilhadas pela tela Cadastros Financeiros e pelo cadastro
 * rápido do lançamento: mesmas tabelas, mesma conferência de duplicidade (sempre
 * consultada no banco no momento de salvar) — não existe base paralela.
 */
export type AbaCadastro = 'contas' | 'categorias' | 'centros' | 'contrapartes';
export type FormCadastro = Record<string, string>;

export const PLANO_PADRAO: [string, string, string][] = [['Serviços prestados','receita','receita_bruta'],['Venda de produtos','receita','receita_bruta'],['Outras receitas operacionais','receita','receita_bruta'],['Devoluções','despesa','deducoes'],['Descontos comerciais','despesa','deducoes'],['ISS','despesa','impostos'],['PIS / COFINS','despesa','impostos'],['Simples Nacional','despesa','impostos'],['Materiais diretos','despesa','custo_variavel'],['Serviços terceirizados','despesa','custo_variavel'],['Comissões','despesa','custo_variavel'],['Aluguel','despesa','custo_fixo'],['Energia e água','despesa','custo_fixo'],['Manutenção','despesa','despesa_operacional'],['Transporte e logística','despesa','despesa_operacional'],['Contabilidade','despesa','despesa_administrativa'],['Sistemas e comunicação','despesa','despesa_administrativa'],['Salários','despesa','despesa_pessoal'],['Encargos e benefícios','despesa','despesa_pessoal'],['Rendimentos financeiros','receita','receita_financeira'],['Juros e tarifas','despesa','despesa_financeira']];
export const GRUPOS_DRE = [...new Set(PLANO_PADRAO.map(x => x[2]))];
/** Grupos do DRE coerentes com a natureza (receita/despesa) da conta. */
export const gruposDaNatureza = (tipo: string) => [...new Set(PLANO_PADRAO.filter(x => x[1] === tipo).map(x => x[2]))];

export async function conferirDuplicidade(aba: AbaCadastro, empresaId: string, f: FormCadastro) {
  if (aba === 'contrapartes') {
    const { data, error } = await supabase.from('fin_contrapartes').select('id,nome,documento').eq('empresa_id', empresaId);
    if (error) throw error;
    const { porDocumento: mesmoDoc, porNome: mesmoNome } = duplicidadeContraparte(data, { id: f.id, nome: f.nome, documento: f.documento });
    if (mesmoDoc) throw new Error(`Já existe um cadastro com este CPF/CNPJ: ${mesmoDoc.nome}. Edite o cadastro existente.`);
    if (mesmoNome && !window.confirm(`Já existe "${mesmoNome.nome}" com o mesmo nome. Deseja cadastrar mesmo assim?`)) throw new Error('Gravação interrompida para evitar duplicidade.');
  } else if (aba === 'contas') {
    const { data, error } = await supabase.from('fin_contas_bancarias').select('id,nome,banco,agencia,conta').eq('empresa_id', empresaId);
    if (error) throw error;
    const igual = contaBancariaDuplicada(data, f);
    if (igual) throw new Error(`Esta conta já está cadastrada como "${igual.nome}".`);
    const mesmoNome = data.find(x => x.id !== f.id && normalizarTexto(x.nome) === normalizarTexto(f.nome));
    if (mesmoNome && !window.confirm(`Já existe a conta "${mesmoNome.nome}" com o mesmo nome. Deseja cadastrar mesmo assim?`)) throw new Error('Gravação interrompida para evitar duplicidade.');
  } else {
    const tabela = aba === 'categorias' ? 'fin_categorias' : 'fin_centros_custo';
    const { data, error } = await supabase.from(tabela).select(aba === 'categorias' ? 'id,nome,codigo,tipo,parent_id' : 'id,nome,codigo').eq('empresa_id', empresaId);
    if (error) throw error;
    const outros = (data as unknown as { id: string; nome: string; codigo: string | null; tipo?: string; parent_id?: string | null }[]).filter(x => x.id !== f.id);
    const igual = f.codigo?.trim() ? outros.find(x => normalizarTexto(x.codigo) === normalizarTexto(f.codigo)) : undefined;
    if (igual) throw new Error(`O código ${f.codigo} já é usado por "${igual.nome}".`);
    // Mesmo nome (no plano de contas: mesmo tipo e mesma conta pai) costuma ser cadastro repetido.
    const mesmoNome = outros.find(x => normalizarTexto(x.nome) === normalizarTexto(f.nome) && (aba !== 'categorias' || ((x.tipo ?? '') === (f.tipo ?? '') && (x.parent_id ?? '') === (f.parent_id ?? ''))));
    if (mesmoNome && !window.confirm(`Já existe "${mesmoNome.nome}" com o mesmo nome. Deseja cadastrar mesmo assim?`)) throw new Error('Gravação interrompida para evitar duplicidade.');
  }
}
