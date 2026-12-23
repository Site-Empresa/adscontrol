/**
 * Utilitário compartilhado para reutilizar itens já padronizados no Catálogo Central
 * entre múltiplas enfermarias sem duplicar definições de produto.
 */
export function createCatalogPicker(...catalogLists) {
  const byId = new Map();
  for (const list of catalogLists) {
    for (const item of list) {
      byId.set(item.id, item);
    }
  }
  return function pickCatalogItem(id) {
    const found = byId.get(id);
    if (!found) {
      throw new Error(`Item compartilhado "${id}" não encontrado nas listas base do catálogo.`);
    }
    return found;
  };
}
