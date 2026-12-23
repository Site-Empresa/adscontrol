import * as XLSX from 'xlsx';
import { PRODUCT_UNITS, parseImportSpreadsheetRows } from '../../services/domain.js';
import { executeBatchWardClosedEdit } from '../../services/inventoryService.js';
import {
  addOrUpdateWardProduct,
  commitImportedWardProducts,
  copyWardListConfiguration,
  removeProductFromActiveWardList,
  toggleWardProductActive
} from '../../services/wardService.js';
import { getState, setState } from '../../state/store.js';
import { esc, formatNum, normalizeStr } from '../../utils/format.js';
import { closeModal, hydrateIcons, openModal, toast, withLock } from '../../utils/dom.js';
import { openBatchDispatchModal, openBatchEditQuantitiesModal } from './stockView.js';

let listSearch = '';

export function renderWardListsView(container) {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';
  const currentWardId = isAdm ? s.selectedWardIdForView || s.wards[0]?.id || 'enf-01' : s.profile.wardId;
  const ward = s.wards.find((w) => w.id === currentWardId);

  const rawList = (s.wardProductsByWard[currentWardId] || []).filter((wp) => !wp.archivedFromActiveList);
  const filtered = rawList.filter((wp) => {
    if (!listSearch) return true;
    const n = normalizeStr(listSearch);
    return normalizeStr(wp.productName).includes(n) || normalizeStr(wp.internalCode).includes(n) || normalizeStr(wp.categoryName).includes(n);
  });

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>LISTAS DE PRODUTOS POR ENFERMARIA</h2>
          <p>${isAdm
      ? 'Monte, configure, copie ou importe planilhas individuais para cada uma das 7 enfermarias sem obrigar padronização única.'
      : `Lista oficial de produtos configurada pelo ADM MASTER para a ${esc(ward?.name || currentWardId)}.`
    }</p>
        </div>
        ${isAdm
      ? `
          <div class="page-actions">
            <button type="button" class="btn btn-teal" id="btn-wl-batch-dispatch">
              <i data-lucide="send"></i>
              <span>Informar Envio em Lote</span>
            </button>
            <button type="button" class="btn btn-secondary" id="btn-wl-batch-edit">
              <i data-lucide="edit-3"></i>
              <span>Editar Quantidades</span>
            </button>
            <button type="button" class="btn btn-secondary" id="btn-copy-list">
              <i data-lucide="copy"></i>
              <span>Copiar Lista</span>
            </button>
            <button type="button" class="btn btn-secondary" id="btn-import-sheet">
              <i data-lucide="file-up"></i>
              <span>Importar Excel / CSV</span>
            </button>
            <button type="button" class="btn btn-primary" id="btn-add-to-ward">
              <i data-lucide="plus"></i>
              <span>Adicionar do Catálogo</span>
            </button>
          </div>
        `
      : ''
    }
      </div>

      ${isAdm
      ? `
        <div class="card">
          <div class="card-body" style="padding:12px 16px">
            <div class="row-gap">
              ${s.wards
        .map((w) => {
          const count = (s.wardProductsByWard[w.id] || []).filter((p) => !p.archivedFromActiveList).length;
          const active = w.id === currentWardId;
          return `
                    <button type="button" class="btn ${active ? 'btn-primary' : 'btn-secondary'} btn-sm" data-select-ward="${esc(w.id)}">
                      <span>${esc(w.code)}</span>
                      <span class="badge ${active ? 'badge-teal' : 'badge-neutral'}">${count}</span>
                    </button>
                  `;
        })
        .join('')}
            </div>
          </div>
        </div>
      `
      : ''
    }

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title"><i data-lucide="clipboard-list" style="width:16px;height:16px"></i>${esc(ward?.name || currentWardId)} — Lista Individual</div>
            <div class="card-subtitle">${esc(ward?.identification || '')} • ${rawList.length} produto(s) configurados</div>
          </div>
        </div>
        <div class="card-body">
          <div class="toolbar">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input id="wl-search" class="input input-sm" placeholder="Filtrar produtos da lista..." value="${esc(listSearch)}" />
            </div>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Produto</th>
                  <th>Unid.</th>
                  <th class="num">Saldo Atual</th>
                  <th class="num">Mín / Máx</th>
                  <th>Controles</th>
                  <th>Status</th>
                  ${isAdm ? '<th class="actions">Ações</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0
      ? `<tr><td colspan="${isAdm ? 8 : 7}" class="text-muted" style="text-align:center;padding:28px">Nenhum produto vinculado a esta enfermaria.</td></tr>`
      : filtered
        .map(
          (wp) => `
                    <tr class="${wp.active ? '' : 'table-row-muted'}">
                      <td class="mono">${esc(wp.internalCode)}</td>
                      <td>
                        <strong>${esc(wp.productName)}</strong>
                        <div class="text-muted" style="font-size:11.5px">${esc(wp.categoryName)}</div>
                      </td>
                      <td>${esc(wp.unit)}</td>
                      <td class="num">
                        <strong>${formatNum(wp.totalQty)}</strong>
                        <div class="text-muted" style="font-size:11px">Fech: ${formatNum(wp.closedQty)} • Ab: ${formatNum(wp.openedQty)}</div>
                      </td>
                      <td class="num">${formatNum(wp.minStock)} / ${formatNum(wp.maxStock)}</td>
                      <td style="font-size:12px">
                        ${wp.trackOpenClosed
                          ? '<span class="badge badge-navy">Uso Aberto</span> '
                          : '<span class="badge badge-neutral">Uso Unidade</span> '}
                        ${wp.trackBatchExpiry ? '<span class="badge badge-teal">Lote/Validade</span>' : ''}
                        ${wp.openedShelfLifeHours ? `<div class="text-muted" style="font-size:11px">Pós-abertura: ${wp.openedShelfLifeHours}h</div>` : ''}
                      </td>
                      <td><span class="badge ${wp.active ? 'badge-success' : 'badge-danger'}">${wp.active ? 'Ativo' : 'Inativo'}</span></td>
                      ${isAdm
              ? `
                        <td class="actions">
                          <button type="button" class="btn btn-secondary btn-sm" data-edit-wp="${esc(wp.catalogProductId)}" title="Editar configuração">
                            <i data-lucide="sliders-horizontal"></i>
                          </button>
                          <button type="button" class="btn btn-secondary btn-sm" data-toggle-wp="${esc(wp.catalogProductId)}" title="${wp.active ? 'Desativar' : 'Ativar'}">
                            <i data-lucide="${wp.active ? 'pause' : 'play'}"></i>
                          </button>
                          <button type="button" class="btn btn-secondary btn-sm" data-remove-wp="${esc(wp.catalogProductId)}" title="Remover da lista ativa (preserva histórico)">
                            <i data-lucide="trash-2"></i>
                          </button>
                        </td>
                      `
              : ''
            }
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

  container.querySelectorAll('[data-select-ward]').forEach((btn) => {
    btn.addEventListener('click', () => setState({ selectedWardIdForView: btn.dataset.selectWard }));
  });

  container.querySelector('#wl-search')?.addEventListener('input', (e) => {
    listSearch = e.target.value;
    renderWardListsView(container);
    const inp = container.querySelector('#wl-search');
    inp.focus();
    inp.setSelectionRange(listSearch.length, listSearch.length);
  });

  if (!isAdm) return;

  container.querySelector('#btn-wl-batch-dispatch')?.addEventListener('click', () => openBatchDispatchModal(currentWardId));
  container.querySelector('#btn-wl-batch-edit')?.addEventListener('click', () => openBatchEditQuantitiesModal(currentWardId));
  container.querySelector('#btn-add-to-ward')?.addEventListener('click', () => openWardProductModal(currentWardId, null));
  container.querySelector('#btn-copy-list')?.addEventListener('click', () => openCopyListModal(currentWardId));
  container.querySelector('#btn-import-sheet')?.addEventListener('click', () => openImportSpreadsheetModal(currentWardId));

  container.querySelectorAll('[data-edit-wp]').forEach((b) => {
    b.addEventListener('click', () => openWardProductModal(currentWardId, b.dataset.editWp));
  });

  container.querySelectorAll('[data-toggle-wp]').forEach((b) => {
    b.addEventListener('click', async () => {
      const wp = rawList.find((x) => x.catalogProductId === b.dataset.toggleWp);
      if (!wp) return;
      await withLock(`toggle-wp-${wp.catalogProductId}`, b, async () => {
        try {
          await toggleWardProductActive(currentWardId, wp.catalogProductId, !wp.active);
          toast(`Produto ${!wp.active ? 'ativado' : 'desativado'} na ${ward?.name}.`, 'success');
        } catch (err) {
          toast(err.message, 'danger');
        }
      });
    });
  });

  container.querySelectorAll('[data-remove-wp]').forEach((b) => {
    b.addEventListener('click', async () => {
      const wp = rawList.find((x) => x.catalogProductId === b.dataset.removeWp);
      if (!wp) return;
      openModal({
        title: 'Remover da Lista Ativa',
        size: 'sm',
        bodyHtml: `
          <p>Deseja remover <strong>${esc(wp.productName)}</strong> da lista ativa da <strong>${esc(ward?.name)}</strong>?</p>
          <div class="banner banner-info" style="margin-top:12px">
            O histórico de movimentações, lotes e auditoria será preservado integralmente.
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
          <button type="button" class="btn btn-danger" id="confirm-rm-wp">Remover da Lista Ativa</button>
        `,
        onMount: (dlg) => {
          dlg.querySelector('#confirm-rm-wp').addEventListener('click', async (ev) => {
            await withLock('rm-wp', ev.currentTarget, async () => {
              try {
                await removeProductFromActiveWardList(currentWardId, wp.catalogProductId);
                closeModal();
                toast('Produto removido da lista ativa (histórico preservado).', 'success');
              } catch (err) {
                toast(err.message, 'danger');
              }
            });
          });
        }
      });
    });
  });
}

function openWardProductModal(defaultWardId, existingCatalogId) {
  const s = getState();
  const activeCatalog = s.catalogProducts.filter((p) => p.active);
  const existingWp = existingCatalogId
    ? (s.wardProductsByWard[defaultWardId] || []).find((p) => p.catalogProductId === existingCatalogId)
    : null;

  openModal({
    title: existingWp ? `Configurar Item — ${existingWp.productName}` : 'Adicionar Produto do Catálogo à Enfermaria',
    bodyHtml: `
      <form id="wp-form" class="stack-md">
        <div class="field">
          <label class="field-label">Produto do Catálogo Central *</label>
          <select class="select" name="catalogProductId" id="wp-cat-select" ${existingWp ? 'disabled' : ''} required>
            ${activeCatalog
        .map(
          (p) =>
            `<option value="${esc(p.id)}" ${p.id === (existingWp?.catalogProductId || '') ? 'selected' : ''}>[${esc(p.internalCode)}] ${esc(p.name)} (${esc(p.defaultUnit)})</option>`
        )
        .join('')}
          </select>
        </div>

        ${!existingWp
        ? `
          <div class="field">
            <label class="field-label">Aplicar em uma, várias ou todas as enfermarias *</label>
            <div class="multi-check-grid">
              ${s.wards
          .map(
            (w) => {
              const shortName = w.name.replace(/^Enfermaria \d+\s*-?\s*/i, '').trim() || w.name;
              const label = normalizeStr(w.code) === normalizeStr(shortName) ? w.code : `${w.code} — ${shortName}`;
              return `
                <label class="checkbox-row">
                  <input type="checkbox" name="wardIds" value="${esc(w.id)}" ${w.id === defaultWardId ? 'checked' : ''} />
                  <span>${esc(label)}</span>
                </label>
              `;
            }
          )
          .join('')}
            </div>
          </div>
        `
        : ''
      }

        <div class="form-grid-3">
          <div class="field">
            <label class="field-label">Unidade na Enfermaria *</label>
            <select class="select" name="unit" id="wp-unit">
              ${PRODUCT_UNITS.map((u) => `<option value="${u}" ${(existingWp?.unit || 'UN') === u ? 'selected' : ''}>${u}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Estoque Mínimo *</label>
            <input class="input" type="number" min="0" step="1" name="minStock" value="${esc(existingWp?.minStock ?? 1)}" required />
          </div>
          <div class="field">
            <label class="field-label">Estoque Máximo *</label>
            <input class="input" type="number" min="0" step="1" name="maxStock" value="${esc(existingWp?.maxStock ?? 200)}" required />
          </div>
        </div>

        ${!existingWp
        ? `
          <div class="form-grid-3">
            <div class="field">
              <label class="field-label">Quantidade Inicial (Fechada)</label>
              <input class="input" type="number" min="0" step="0.01" name="initialQuantity" value="0" />
            </div>
            <div class="field">
              <label class="field-label">Lote Inicial (se qtd &gt; 0)</label>
              <input class="input" name="initialLotNumber" placeholder="Ex: LT2026-01" />
            </div>
            <div class="field">
              <label class="field-label">Validade Inicial</label>
              <input class="input" type="date" name="initialExpiryDate" />
            </div>
          </div>
        `
        : `
          <div class="form-grid-3">
            <div class="field">
              <label class="field-label">Estoque Fechado</label>
              <input class="input" type="number" min="0" step="0.01" name="editClosedQty" value="${esc(existingWp.closedQty ?? 0)}" required />
              <span class="field-hint">Atual: ${formatNum(existingWp.closedQty)} fechada(s).</span>
            </div>
            <div class="field">
              <label class="field-label">Estoque Aberto</label>
              <input class="input" type="number" min="0" step="0.01" name="editOpenedQty" value="${esc(existingWp.openedQty ?? 0)}" required />
              <span class="field-hint">Atual: ${formatNum(existingWp.openedQty)} aberta(s).</span>
            </div>
            <div class="field">
              <label class="field-label">Qntd. que Recebeu (opcional)</label>
              <input class="input" type="number" min="0" step="0.01" name="editReceivedQty" value="${esc(existingWp.receivedQtyOverride ?? '')}" placeholder="Automático" />
              <span class="field-hint">Deixe vazio para cálculo automático.</span>
            </div>
          </div>
          <div class="field">
            <label class="field-label">Observação do ajuste (opcional)</label>
            <input class="input" name="editQtyObs" placeholder="Opcional" />
          </div>
        `
      }

        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Tipo de Consumo do Material *</label>
            <select class="select" name="usageMode" id="wp-usage-mode">
              <option value="unit" ${!existingWp?.trackOpenClosed ? 'selected' : ''}>Material de uso por unidade (consumo unitário)</option>
              <option value="open" ${existingWp?.trackOpenClosed ? 'selected' : ''}>Material de uso aberto (ex.: soro, gaze, algodão)</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label">Validade após abertura (horas)</label>
            <input class="input" type="number" min="1" name="openedShelfLifeHours" value="${esc(existingWp?.openedShelfLifeHours ?? '')}" placeholder="Opcional (ex: 24)" />
          </div>
        </div>
        <label class="checkbox-row">
          <input type="checkbox" name="trackBatchExpiry" id="wp-be" ${existingWp ? (existingWp.trackBatchExpiry ? 'checked' : '') : 'checked'} />
          <span>Controle de Lotes e Validade</span>
        </label>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="save-wp-btn">Salvar na Enfermaria</button>
    `,
    onMount: (dlg) => {
      const catSel = dlg.querySelector('#wp-cat-select');
      const unitSel = dlg.querySelector('#wp-unit');
      const usageSel = dlg.querySelector('#wp-usage-mode');
      const beChk = dlg.querySelector('#wp-be');
      const lotInput = dlg.querySelector('input[name="initialLotNumber"]');
      const expInput = dlg.querySelector('input[name="initialExpiryDate"]');
      const shelfInput = dlg.querySelector('input[name="openedShelfLifeHours"]');

      if (!existingWp) {
        const syncDefaults = () => {
          const cat = activeCatalog.find((c) => c.id === catSel.value);
          if (cat) {
            unitSel.value = cat.defaultUnit || 'UN';
            if (usageSel) usageSel.value = cat.requiresOpenClosedControl ? 'open' : 'unit';
            beChk.checked = Boolean(cat.requiresBatchControl);
            if (lotInput && cat.defaultLotNumber) lotInput.value = cat.defaultLotNumber;
            if (expInput && cat.defaultExpiryDate) expInput.value = cat.defaultExpiryDate;
            if (shelfInput && cat.defaultShelfLifeAfterOpenHours) {
              shelfInput.value = String(cat.defaultShelfLifeAfterOpenHours);
            }
          }
        };
        catSel.addEventListener('change', syncDefaults);
        syncDefaults();
      }

      dlg.querySelector('#save-wp-btn').addEventListener('click', async (ev) => {
        const form = dlg.querySelector('#wp-form');
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        const wardIds = existingWp
          ? [defaultWardId]
          : Array.from(dlg.querySelectorAll('input[name="wardIds"]:checked')).map((el) => el.value);

        await withLock('save-wp', ev.currentTarget, async () => {
          try {
            await addOrUpdateWardProduct({
              wardIds,
              catalogProductId: existingWp ? existingWp.catalogProductId : fd.get('catalogProductId'),
              unit: fd.get('unit'),
              initialQuantity: existingWp ? 0 : Number(fd.get('initialQuantity') || 0),
              initialLotNumber: fd.get('initialLotNumber'),
              initialExpiryDate: fd.get('initialExpiryDate'),
              minStock: Number(fd.get('minStock') || 0),
              maxStock: Number(fd.get('maxStock') || 0),
              trackOpenClosed: fd.get('usageMode') === 'open',
              trackBatchExpiry: fd.get('trackBatchExpiry') === 'on',
              openedShelfLifeHours: fd.get('openedShelfLifeHours'),
              active: existingWp ? existingWp.active : true
            });
            if (existingWp) {
              const targetClosed = Number(fd.get('editClosedQty'));
              const targetOpened = Number(fd.get('editOpenedQty'));
              const rawRec = String(fd.get('editReceivedQty') ?? '').trim();
              const targetRec = rawRec === '' ? null : Number(rawRec);
              const prevRec =
                existingWp.receivedQtyOverride === null || existingWp.receivedQtyOverride === undefined
                  ? null
                  : Number(existingWp.receivedQtyOverride);
              const closedChanged =
                Number.isFinite(targetClosed) &&
                Math.round(targetClosed * 1000) !== Math.round(Number(existingWp.closedQty || 0) * 1000);
              const openedChanged =
                Number.isFinite(targetOpened) &&
                Math.round(targetOpened * 1000) !== Math.round(Number(existingWp.openedQty || 0) * 1000);
              const recChanged =
                (targetRec === null || (Number.isFinite(targetRec) && targetRec >= 0)) && targetRec !== prevRec;
              if (closedChanged || openedChanged || recChanged) {
                const editPayload = { catalogProductId: existingWp.catalogProductId };
                if (closedChanged) editPayload.targetClosedQty = targetClosed;
                if (openedChanged) editPayload.targetOpenedQty = targetOpened;
                if (recChanged) editPayload.receivedQtyOverride = targetRec;
                await executeBatchWardClosedEdit({
                  wardId: defaultWardId,
                  edits: [editPayload],
                  observation: String(fd.get('editQtyObs') || '').trim() || 'Edição direta na configuração do item'
                });
              }
            }
            closeModal();
            toast('Lista da enfermaria atualizada em tempo real.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}

function openCopyListModal(defaultSourceId) {
  const s = getState();

  openModal({
    title: 'Copiar Configuração de Lista Entre Enfermarias',
    size: 'lg',
    bodyHtml: `
      <div class="stack-md">
        <div class="banner banner-info">
          A cópia transfere apenas os produtos e regras de configuração (mínimo, máximo, unidade e controles).
          <strong>Não transfere</strong> estoque físico, lotes, validades ou histórico.
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Enfermaria de Origem</label>
            <select class="select" id="copy-src">
              ${s.wards.map((w) => `<option value="${esc(w.id)}" ${w.id === defaultSourceId ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Enfermaria de Destino</label>
            <select class="select" id="copy-dst">
              ${s.wards.map((w) => `<option value="${esc(w.id)}" ${w.id !== defaultSourceId ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div id="copy-items-wrap" class="table-wrap" style="max-height:330px;overflow:auto;border:1px solid var(--color-border);border-radius:var(--radius-sm)"></div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="confirm-copy-btn">Copiar Itens Selecionados</button>
    `,
    onMount: (dlg) => {
      const srcSel = dlg.querySelector('#copy-src');
      const dstSel = dlg.querySelector('#copy-dst');
      const wrap = dlg.querySelector('#copy-items-wrap');

      const renderItems = () => {
        const items = (s.wardProductsByWard[srcSel.value] || []).filter((p) => !p.archivedFromActiveList);
        if (items.length === 0) {
          wrap.innerHTML = '<div class="empty-state">A enfermaria de origem não possui itens ativos na lista.</div>';
          return;
        }
        wrap.innerHTML = `
          <table class="data-table">
            <thead>
              <tr>
                <th><input type="checkbox" id="copy-check-all" checked /></th>
                <th>Produto</th>
                <th>Unid.</th>
                <th>Mín / Máx</th>
                <th style="width:130px">Qtd Inicial (Destino)</th>
              </tr>
            </thead>
            <tbody>
              ${items
            .map(
              (it) => `
                <tr>
                  <td><input type="checkbox" class="copy-item-chk" value="${esc(it.catalogProductId)}" checked /></td>
                  <td><strong>${esc(it.productName)}</strong></td>
                  <td>${esc(it.unit)}</td>
                  <td>${formatNum(it.minStock)} / ${formatNum(it.maxStock)}</td>
                  <td><input type="number" min="0" step="1" class="input input-sm copy-init-qty" data-prod="${esc(it.catalogProductId)}" value="0" /></td>
                </tr>`
            )
            .join('')}
            </tbody>
          </table>
        `;
        wrap.querySelector('#copy-check-all')?.addEventListener('change', (e) => {
          wrap.querySelectorAll('.copy-item-chk').forEach((c) => {
            c.checked = e.target.checked;
          });
        });
      };

      srcSel.addEventListener('change', renderItems);
      renderItems();

      dlg.querySelector('#confirm-copy-btn').addEventListener('click', async (ev) => {
        const sourceItems = (s.wardProductsByWard[srcSel.value] || []).filter((p) => !p.archivedFromActiveList);
        const selectedIds = new Set(Array.from(dlg.querySelectorAll('.copy-item-chk:checked')).map((c) => c.value));
        const itemsWithInitialQty = sourceItems
          .filter((it) => selectedIds.has(it.catalogProductId))
          .map((it) => {
            const qtyInput = dlg.querySelector(`.copy-init-qty[data-prod="${CSS.escape(it.catalogProductId)}"]`);
            return {
              ...it,
              initialQuantity: Number(qtyInput?.value || 0)
            };
          });

        await withLock('copy-list', ev.currentTarget, async () => {
          try {
            await copyWardListConfiguration({
              sourceWardId: srcSel.value,
              targetWardId: dstSel.value,
              itemsWithInitialQty
            });
            closeModal();
            toast(`Configuração copiada para a enfermaria selecionada.`, 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}

function openImportSpreadsheetModal(wardId) {
  const s = getState();
  const ward = s.wards.find((w) => w.id === wardId);
  let previewRows = [];

  openModal({
    title: `Importar Planilha Excel / CSV — ${ward?.name || wardId}`,
    size: 'xl',
    bodyHtml: `
      <div class="stack-md">
        <div class="banner banner-info">
          Colunas reconhecidas: <code>produto</code> (ou <code>nome</code>), <code>codigo</code>, <code>quantidade</code>, <code>unidade</code>, <code>minimo</code>, <code>maximo</code>.
          Nada é importado sem sua revisão e confirmação final.
        </div>
        <div class="row-between">
          <input type="file" id="import-file-input" accept=".xlsx,.xls,.csv" class="input" style="max-width:420px;padding-top:6px" />
          <button type="button" class="btn btn-secondary btn-sm" id="btn-download-template">
            <i data-lucide="download"></i>
            <span>Baixar Modelo CSV</span>
          </button>
        </div>
        <div id="import-preview-area">
          <div class="empty-state">
            <div class="empty-state-title">Selecione um arquivo .xlsx, .xls ou .csv</div>
            <div class="empty-state-desc">O sistema identificará produtos, quantidades, unidades e eventuais duplicidades antes de salvar.</div>
          </div>
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="confirm-import-btn" disabled>Confirmar Importação</button>
    `,
    onMount: (dlg) => {
      const fileInput = dlg.querySelector('#import-file-input');
      const previewArea = dlg.querySelector('#import-preview-area');
      const confirmBtn = dlg.querySelector('#confirm-import-btn');

      dlg.querySelector('#btn-download-template').addEventListener('click', () => {
        const csv = 'codigo;produto;quantidade;unidade;minimo;maximo\nMED-001;Soro Fisiologico 0,9% 500ml;20;FR;10;60\n';
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'modelo-lista-enfermaria.csv';
        a.click();
        URL.revokeObjectURL(url);
      });

      const renderPreview = () => {
        if (previewRows.length === 0) {
          confirmBtn.disabled = true;
          return;
        }
        const actionableCount = previewRows.filter((r) => r.catalogProductId && r.resolution !== 'skip').length;
        confirmBtn.disabled = actionableCount === 0;

        previewArea.innerHTML = `
          <div class="row-between" style="margin-bottom:8px">
            <span class="badge badge-navy">${previewRows.length} linha(s) lida(s) • ${actionableCount} pronta(s) para importar</span>
          </div>
          <div class="table-wrap" style="max-height:360px;overflow:auto;border:1px solid var(--color-border);border-radius:var(--radius-sm)">
            <table class="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Planilha</th>
                  <th>Vínculo no Catálogo Central</th>
                  <th>Unid.</th>
                  <th>Qtd Inicial</th>
                  <th>Mín</th>
                  <th>Situação / Duplicidade</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                ${previewRows
            .map((r, idx) => {
              const statusBadge =
                r.status === 'ready'
                  ? '<span class="badge badge-success">Novo</span>'
                  : r.status === 'duplicate_ward'
                    ? '<span class="badge badge-warning">Já existe no setor</span>'
                    : r.status === 'duplicate_file'
                      ? '<span class="badge badge-danger">Duplicado no arquivo</span>'
                      : '<span class="badge badge-danger">Não encontrado</span>';
              return `
                    <tr>
                      <td>${r.rowIndex}</td>
                      <td>
                        <strong>${esc(r.rawName || '—')}</strong>
                        <div class="text-muted" style="font-size:11px">${esc(r.rawCode)}</div>
                      </td>
                      <td>
                        <select class="select select-sm imp-cat" data-idx="${idx}">
                          <option value="">-- Selecionar produto --</option>
                          ${s.catalogProducts
                  .filter((c) => c.active)
                  .map(
                    (c) =>
                      `<option value="${esc(c.id)}" ${c.id === r.catalogProductId ? 'selected' : ''}>[${esc(c.internalCode)}] ${esc(c.name)}</option>`
                  )
                  .join('')}
                        </select>
                      </td>
                      <td><input class="input input-sm imp-unit" data-idx="${idx}" value="${esc(r.unit)}" style="width:72px" /></td>
                      <td><input type="number" min="0" class="input input-sm imp-qty" data-idx="${idx}" value="${esc(r.initialQuantity)}" style="width:82px" /></td>
                      <td><input type="number" min="0" class="input input-sm imp-min" data-idx="${idx}" value="${esc(r.minStock)}" style="width:70px" /></td>
                      <td>${statusBadge}</td>
                      <td>
                        <select class="select select-sm imp-res" data-idx="${idx}">
                          <option value="import" ${r.resolution === 'import' ? 'selected' : ''}>Importar</option>
                          <option value="update" ${r.resolution === 'update' ? 'selected' : ''}>Atualizar Config.</option>
                          <option value="skip" ${r.resolution === 'skip' ? 'selected' : ''}>Ignorar</option>
                        </select>
                      </td>
                    </tr>`;
            })
            .join('')}
              </tbody>
            </table>
          </div>
        `;

        previewArea.querySelectorAll('.imp-cat').forEach((el) => {
          el.addEventListener('change', () => {
            const idx = Number(el.dataset.idx);
            previewRows[idx].catalogProductId = el.value;
            if (el.value && previewRows[idx].resolution === 'skip') {
              previewRows[idx].resolution = 'import';
            }
            renderPreview();
          });
        });
        previewArea.querySelectorAll('.imp-unit').forEach((el) => {
          el.addEventListener('input', () => {
            previewRows[Number(el.dataset.idx)].unit = el.value.toUpperCase();
          });
        });
        previewArea.querySelectorAll('.imp-qty').forEach((el) => {
          el.addEventListener('input', () => {
            previewRows[Number(el.dataset.idx)].initialQuantity = Number(el.value || 0);
          });
        });
        previewArea.querySelectorAll('.imp-min').forEach((el) => {
          el.addEventListener('input', () => {
            previewRows[Number(el.dataset.idx)].minStock = Number(el.value || 0);
          });
        });
        previewArea.querySelectorAll('.imp-res').forEach((el) => {
          el.addEventListener('change', () => {
            previewRows[Number(el.dataset.idx)].resolution = el.value;
            renderPreview();
          });
        });
      };

      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const buf = await file.arrayBuffer();
          const wb = XLSX.read(buf, { type: 'array' });
          const firstSheet = wb.Sheets[wb.SheetNames[0]];
          const jsonRows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
          const existingWps = s.wardProductsByWard[wardId] || [];
          previewRows = parseImportSpreadsheetRows(jsonRows, s.catalogProducts, existingWps);
          renderPreview();
        } catch (err) {
          toast(`Erro ao ler planilha: ${err.message}`, 'danger');
        }
      });

      confirmBtn.addEventListener('click', async () => {
        await withLock('commit-import', confirmBtn, async () => {
          try {
            await commitImportedWardProducts({ wardId, confirmedRows: previewRows });
            closeModal();
            toast('Lista importada e confirmada com sucesso.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });

      hydrateIcons(dlg);
    }
  });
}

