import { createCategory, saveCatalogProduct, toggleCatalogProductStatus } from '../../services/catalogService.js';
import { PRODUCT_UNITS } from '../../services/domain.js';
import { getState } from '../../state/store.js';
import { esc, formatDate, formatNum, normalizeStr } from '../../utils/format.js';
import { closeModal, openModal, toast, withLock } from '../../utils/dom.js';

let searchTerm = '';
let catFilter = '';

export function renderCatalogView(container) {
  const s = getState();
  const filtered = s.catalogProducts.filter((p) => {
    if (catFilter && p.categoryId !== catFilter) return false;
    if (searchTerm) {
      const n = normalizeStr(searchTerm);
      return (
        normalizeStr(p.name).includes(n) ||
        normalizeStr(p.internalCode).includes(n) ||
        normalizeStr(p.identification).includes(n) ||
        normalizeStr(p.manufacturer).includes(n)
      );
    }
    return true;
  });

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>Catálogo Central de Produtos</h2>
          <p>Base única de produtos do hospital disponível para distribuição nas listas das 7 enfermarias (não representa estoque físico).</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="btn-new-category">
            <i data-lucide="folder-plus"></i>
            <span>Nova Categoria</span>
          </button>
          <button type="button" class="btn btn-primary" id="btn-new-product">
            <i data-lucide="plus"></i>
            <span>Cadastrar Produto</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-filters">
              <div class="search-input-wrap">
                <i data-lucide="search"></i>
                <input id="cat-search" class="input input-sm" placeholder="Buscar por nome, código interno ou identificação..." value="${esc(searchTerm)}" />
              </div>
              <select id="cat-filter" class="select select-sm" style="max-width:240px">
                <option value="">Todas as categorias (${s.categories.length})</option>
                ${s.categories.map((c) => `<option value="${esc(c.id)}" ${c.id === catFilter ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              </select>
            </div>
            <span class="badge badge-navy">${filtered.length} produto(s) no catálogo</span>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Produto</th>
                  <th>Categoria</th>
                  <th>Unid.</th>
                  <th>Lote / Validade</th>
                  <th>Tipo de Uso</th>
                  <th>Status</th>
                  <th class="actions">Ações</th>
                </tr>
              </thead>
              <tbody>
                ${
                  filtered.length === 0
                    ? '<tr><td colspan="8" class="text-muted" style="text-align:center;padding:28px">Nenhum produto encontrado no catálogo central.</td></tr>'
                    : filtered
                        .map(
                          (p) => `
                    <tr class="${p.active ? '' : 'table-row-muted'}">
                      <td class="mono"><strong>${esc(p.internalCode)}</strong></td>
                      <td>
                        <strong>${esc(p.name)}</strong>
                        <div class="text-muted" style="font-size:11.5px">${esc(p.manufacturer || p.identification || p.description || '')}</div>
                      </td>
                      <td><span class="badge badge-neutral">${esc(p.categoryName)}</span></td>
                      <td>${esc(p.defaultUnit)}</td>
                      <td style="font-size:12px">
                        ${
                          p.defaultLotNumber || p.defaultExpiryDate
                            ? `<div class="mono"><strong>${esc(p.defaultLotNumber || '—')}</strong></div><div class="text-muted">${p.defaultExpiryDate ? `Val: ${esc(formatDate(p.defaultExpiryDate))}` : 'Sem validade'}</div>`
                            : '<span class="text-muted">Por lote na entrada</span>'
                        }
                      </td>
                      <td style="font-size:12px">
                        ${p.requiresOpenClosedControl
                          ? '<span class="badge badge-navy">Uso Aberto</span>'
                          : '<span class="badge badge-neutral">Uso Unidade</span>'}
                        ${p.requiresBatchControl ? ' <span class="badge badge-teal">Lote/Validade</span>' : ''}
                      </td>
                      <td><span class="badge ${p.active ? 'badge-success' : 'badge-danger'}">${p.active ? 'Ativo' : 'Inativo'}</span></td>
                      <td class="actions">
                        <button type="button" class="btn btn-secondary btn-sm" data-edit-prod="${esc(p.id)}">
                          <i data-lucide="pencil"></i>
                        </button>
                        <button type="button" class="btn btn-secondary btn-sm" data-toggle-prod="${esc(p.id)}" title="${p.active ? 'Desativar' : 'Reativar'}">
                          <i data-lucide="${p.active ? 'ban' : 'check'}"></i>
                        </button>
                      </td>
                    </tr>
                  `
                        )
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#cat-search').addEventListener('input', (e) => {
    searchTerm = e.target.value;
    renderCatalogView(container);
    const inp = container.querySelector('#cat-search');
    inp.focus();
    inp.setSelectionRange(searchTerm.length, searchTerm.length);
  });

  container.querySelector('#cat-filter').addEventListener('change', (e) => {
    catFilter = e.target.value;
    renderCatalogView(container);
  });

  container.querySelector('#btn-new-category').addEventListener('click', openCategoryModal);
  container.querySelector('#btn-new-product').addEventListener('click', () => openProductModal(null));

  container.querySelectorAll('[data-edit-prod]').forEach((b) => {
    b.addEventListener('click', () => openProductModal(b.dataset.editProd));
  });

  container.querySelectorAll('[data-toggle-prod]').forEach((b) => {
    b.addEventListener('click', async () => {
      const p = s.catalogProducts.find((x) => x.id === b.dataset.toggleProd);
      if (!p) return;
      await withLock(`toggle-cat-${p.id}`, b, async () => {
        try {
          await toggleCatalogProductStatus(p.id, !p.active);
          toast(`Produto ${!p.active ? 'ativado' : 'desativado'} no catálogo central.`, 'success');
        } catch (err) {
          toast(err.message, 'danger');
        }
      });
    });
  });
}

function openCategoryModal() {
  openModal({
    title: 'Cadastrar Nova Categoria',
    size: 'sm',
    bodyHtml: `
      <form id="cat-form" class="stack-md">
        <div class="field">
          <label class="field-label">Nome da Categoria</label>
          <input class="input" name="name" required placeholder="Ex: Soluções Parenterais" />
        </div>
        <div class="field">
          <label class="field-label">Grupo Institucional</label>
          <select class="select" name="typeGroup">
            <option value="medication">Medicamentos</option>
            <option value="hospital_material" selected>Materiais hospitalares</option>
            <option value="general">Uso geral / Outros</option>
          </select>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="save-cat-btn">Cadastrar</button>
    `,
    onMount: (dlg) => {
      const form = dlg.querySelector('#cat-form');
      const btn = dlg.querySelector('#save-cat-btn');
      btn.addEventListener('click', async () => {
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        await withLock('new-category', btn, async () => {
          try {
            await createCategory({ name: fd.get('name'), typeGroup: fd.get('typeGroup') });
            closeModal();
            toast('Categoria cadastrada com sucesso.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}

function openProductModal(productId) {
  const s = getState();
  const prod = productId ? s.catalogProducts.find((p) => p.id === productId) : null;
  const activeWards = (s.wards || []).filter((w) => w.active !== false);

  openModal({
    title: prod ? `Editar Produto — ${prod.internalCode}` : 'Cadastrar Produto no Catálogo Central',
    size: 'lg',
    bodyHtml: `
      <form id="prod-form" class="stack-md">
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Nome do Produto *</label>
            <input class="input" name="name" required value="${esc(prod?.name || '')}" placeholder="Ex: Soro Fisiológico 0,9% 500ml" />
          </div>
          <div class="field">
            <label class="field-label">Código Interno (Único) *</label>
            <input class="input mono" name="internalCode" required value="${esc(prod?.internalCode || '')}" placeholder="Ex: MED-001" />
          </div>
        </div>

        <div class="form-grid-3">
          <div class="field">
            <label class="field-label">Categoria *</label>
            <select class="select" name="categoryId" required>
              ${s.categories
                .filter((c) => c.active)
                .map((c) => `<option value="${esc(c.id)}" ${prod?.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`)
                .join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Unidade Padrão *</label>
            <select class="select" name="defaultUnit">
              ${PRODUCT_UNITS.map((u) => `<option value="${u}" ${(prod?.defaultUnit || 'UN') === u ? 'selected' : ''}>${u}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Identificação (EAN/CATMAT)</label>
            <input class="input" name="identification" value="${esc(prod?.identification || '')}" placeholder="Opcional" />
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Tipo de Consumo do Material *</label>
            <select class="select" name="usageMode" id="cat-usage-mode">
              <option value="unit" ${!prod?.requiresOpenClosedControl ? 'selected' : ''}>Material de uso por unidade (consumo unitário)</option>
              <option value="open" ${prod?.requiresOpenClosedControl ? 'selected' : ''}>Material de uso aberto (ex.: soro, gaze, algodão)</option>
            </select>
            <span class="field-hint">Define se as técnicas poderão manter unidade aberta em uso (inclusive com Qtd 0).</span>
          </div>
          <div class="field">
            <label class="field-label">Validade pós-abertura padrão (horas)</label>
            <input class="input" type="number" min="1" name="defaultShelfLifeAfterOpenHours" value="${esc(prod?.defaultShelfLifeAfterOpenHours ?? '')}" placeholder="Ex: 24 (deixar vazio se N/A)" />
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Fabricante (Opcional)</label>
            <input class="input" name="manufacturer" value="${esc(prod?.manufacturer || '')}" />
          </div>
          <div class="field">
            <label class="field-label">Lote (Padrão / Referência)</label>
            <input class="input mono" name="defaultLotNumber" value="${esc(prod?.defaultLotNumber || '')}" placeholder="Opcional (ex: LT2026-01)" />
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Validade (Data de Validade)</label>
            <input class="input" type="date" name="defaultExpiryDate" value="${esc(prod?.defaultExpiryDate || '')}" />
            <span class="field-hint">Opcional no catálogo central; pode ser informada ou alterada por lote.</span>
          </div>
          <div class="stack-sm" style="justify-content:flex-end;padding-bottom:6px">
            <label class="checkbox-row">
              <input type="checkbox" name="requiresBatchControl" ${prod ? (prod.requiresBatchControl ? 'checked' : '') : 'checked'} />
              <span>Exigir controle de Lote e Validade</span>
            </label>
          </div>
        </div>

        <div class="field">
          <label class="field-label">Descrição Técnica</label>
          <textarea class="textarea" name="description">${esc(prod?.description || '')}</textarea>
        </div>

        <div style="padding:12px 14px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-surface-subtle)" class="stack-sm">
          <div class="row-between" style="flex-wrap:wrap;gap:8px">
            <div>
              <strong style="font-size:13.5px;color:var(--color-navy-deep)">
                Quantidade / Envio para Enfermaria (Somente Unidades Fechadas — Opcional)
              </strong>
              <div class="field-hint">
                Se preencher uma quantidade e marcar uma ou mais enfermarias, o saldo entra diretamente em unidades fechadas usando o Lote/Validade acima. Deixe em branco para salvar somente no catálogo.
              </div>
            </div>
          </div>

          <div class="${prod ? 'form-grid-2' : ''}">
            <div class="field">
              <label class="field-label">Quantidade (Unidades Fechadas)</label>
              <input class="input" type="number" min="0" step="any" name="initialStockQty" placeholder="Opcional (ex: 20)" />
            </div>
            ${
              prod
                ? `
              <div class="field">
                <label class="field-label">Ação nas Enfermarias Marcadas</label>
                <select class="select" name="stockQtyMode">
                  <option value="add">Somar envio ao estoque fechado atual (Entrada Fechada)</option>
                  <option value="set">Definir como nova quantidade fechada (Ajuste)</option>
                </select>
              </div>
            `
                : ''
            }
          </div>

          <div class="field">
            <div class="row-between" style="margin-bottom:6px">
              <label class="field-label" style="margin:0">Enfermaria(s) de Destino</label>
              <div class="row-gap">
                <button type="button" class="btn btn-secondary btn-sm" id="cat-wards-all">Marcar todas</button>
                <button type="button" class="btn btn-secondary btn-sm" id="cat-wards-none">Limpar</button>
              </div>
            </div>
            <div class="form-grid-2" style="gap:6px 12px">
              ${activeWards
                .map((w) => {
                  const linkedWp = prod
                    ? (s.wardProductsByWard[w.id] || []).find(
                        (wp) => wp.catalogProductId === prod.id && !wp.archivedFromActiveList
                      )
                    : null;
                  const statusText = prod
                    ? linkedWp
                      ? `<span class="badge badge-neutral" style="margin-left:auto">F: ${formatNum(linkedWp.closedQty)} ${esc(linkedWp.unit || prod.defaultUnit || 'UN')}</span>`
                      : '<span class="text-muted" style="font-size:11px;margin-left:auto">Não vinculado</span>'
                    : '';
                  return `
                    <label class="checkbox-row" style="padding:6px 10px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-surface);width:100%">
                      <input type="checkbox" name="catWardIds" value="${esc(w.id)}" />
                      <span style="font-size:12.5px"><strong>${esc(w.code)}</strong> — ${esc(w.name)}</span>
                      ${statusText}
                    </label>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="save-prod-btn">${prod ? 'Salvar Alterações' : 'Cadastrar no Catálogo'}</button>
    `,
    onMount: (dlg) => {
      const form = dlg.querySelector('#prod-form');
      const btn = dlg.querySelector('#save-prod-btn');
      const wardChecks = () => Array.from(dlg.querySelectorAll('input[name="catWardIds"]'));
      dlg.querySelector('#cat-wards-all')?.addEventListener('click', () => {
        wardChecks().forEach((chk) => {
          chk.checked = true;
        });
      });
      dlg.querySelector('#cat-wards-none')?.addEventListener('click', () => {
        wardChecks().forEach((chk) => {
          chk.checked = false;
        });
      });

      btn.addEventListener('click', async () => {
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        const selectedWardIds = wardChecks()
          .filter((chk) => chk.checked)
          .map((chk) => chk.value);
        await withLock('save-catalog-prod', btn, async () => {
          try {
            const res = await saveCatalogProduct(
              {
                name: fd.get('name'),
                internalCode: fd.get('internalCode'),
                categoryId: fd.get('categoryId'),
                defaultUnit: fd.get('defaultUnit'),
                identification: fd.get('identification'),
                manufacturer: fd.get('manufacturer'),
                defaultLotNumber: fd.get('defaultLotNumber'),
                defaultExpiryDate: fd.get('defaultExpiryDate'),
                defaultShelfLifeAfterOpenHours: fd.get('defaultShelfLifeAfterOpenHours'),
                description: fd.get('description'),
                requiresBatchControl: fd.get('requiresBatchControl') === 'on',
                requiresOpenClosedControl: fd.get('usageMode') === 'open',
                active: prod ? prod.active : true,
                initialStockQty: fd.get('initialStockQty'),
                stockQtyMode: fd.get('stockQtyMode') || 'add',
                wardIds: selectedWardIds
              },
              prod?.id || null
            );
            closeModal();
            const baseMsg = prod ? 'Produto atualizado no catálogo.' : 'Produto cadastrado no catálogo central.';
            toast(
              res?.appliedWardsCount > 0
                ? `${baseMsg} Estoque fechado aplicado em ${res.appliedWardsCount} enfermaria(s).`
                : baseMsg,
              'success'
            );
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}

