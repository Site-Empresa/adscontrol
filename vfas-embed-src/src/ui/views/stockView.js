import { computeLotExpiryStatus } from '../../services/domain.js';
import {
  executeBatchWardClosedEdit,
  executeBatchWardDispatch,
  executeStockMovement,
} from '../../services/inventoryService.js';
import {
  buildWardConsolidatedSections,
  buildWardDailyUsageSections,
  exportWardConsolidatedToExcel,
  exportWardConsolidatedToPDF,
  exportWardDailyUsageToExcel,
  exportWardDailyUsageToPDF,
  fetchWardMovementsForPeriod
} from '../../services/reportService.js';
import { getAllLotsFlat, getAllWardProductsFlat, getState, setState } from '../../state/store.js';
import { esc, formatDate, formatDateTime, formatNum, normalizeStr } from '../../utils/format.js';
import { closeModal, hydrateIcons, openModal, toast, withLock } from '../../utils/dom.js';
import { openTransferModal } from './wardsView.js';

let activeTab = 'products';
let searchFilter = '';
let statusFilter = 'all';

export function renderStockView(container, mode = 'general') {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';
  const wardFilter = isAdm ? s.filters.wardId || 'all' : s.profile.wardId;
  const now = new Date();
  const thresholds = s.settings?.expiryAlertDays || [30, 60, 90];

  const wardNameMap = new Map(s.wards.map((w) => [w.id, w.name]));
  const allWps = getAllWardProductsFlat(s).filter((wp) => {
    if (wp.archivedFromActiveList) return false;
    if (wardFilter !== 'all' && wp.wardId !== wardFilter) return false;
    if (mode === 'meds' && wp.typeGroup !== 'medication') return false;
    if (mode === 'materials' && wp.typeGroup !== 'hospital_material') return false;
    if (searchFilter) {
      const n = normalizeStr(searchFilter);
      if (
        !normalizeStr(wp.productName).includes(n) &&
        !normalizeStr(wp.internalCode).includes(n) &&
        !normalizeStr(wp.categoryName).includes(n)
      ) {
        return false;
      }
    }
    if (statusFilter === 'low') return Number(wp.totalQty || 0) > 0 && Number(wp.totalQty || 0) <= Number(wp.minStock || 0);
    if (statusFilter === 'zero') return Number(wp.totalQty || 0) <= 0;
    return true;
  });

  const allLots = getAllLotsFlat(s).filter((l) => {
    if (Number(l.totalQty || 0) <= 0) return false;
    if (wardFilter !== 'all' && l.wardId !== wardFilter) return false;
    const wp = (s.wardProductsByWard[l.wardId] || []).find((p) => p.catalogProductId === l.catalogProductId);
    if (mode === 'meds' && wp?.typeGroup !== 'medication') return false;
    if (mode === 'materials' && wp?.typeGroup !== 'hospital_material') return false;
    if (searchFilter) {
      const n = normalizeStr(searchFilter);
      if (!normalizeStr(l.productName).includes(n) && !normalizeStr(l.lotNumber).includes(n)) return false;
    }
    if (statusFilter === 'expired') return computeLotExpiryStatus(l, thresholds, now).isExpired;
    if (statusFilter === 'expiring') {
      const exp = computeLotExpiryStatus(l, thresholds, now);
      return !exp.isExpired && exp.alertBucket !== null;
    }
    return true;
  });

  const titleMap = {
    general: isAdm ? 'Estoque Geral das 7 Enfermarias' : 'Estoque da Enfermaria',
    meds: 'Estoque de Medicamentos',
    materials: 'Estoque de Materiais Hospitalares'
  };

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>${esc(titleMap[mode] || titleMap.general)}</h2>
          <p>Controle detalhado de unidades fechadas, abertas, fracionadas, lotes individuais e validade pós-abertura.</p>
        </div>
        <div class="page-actions">
          ${isAdm
      ? `
            <button type="button" class="btn btn-secondary" id="btn-batch-edit-qty">
              <i data-lucide="list-checks"></i>
              <span>Editar Quantidades (Todos)</span>
            </button>
            <button type="button" class="btn btn-secondary" id="btn-batch-dispatch">
              <i data-lucide="truck"></i>
              <span>Informar Envio em Lote</span>
            </button>
            <button type="button" class="btn btn-secondary" id="btn-stock-transfer">
              <i data-lucide="arrow-right-left"></i>
              <span>Transferir</span>
            </button>
            <button type="button" class="btn btn-secondary" id="btn-ward-consolidated-report">
              <i data-lucide="file-bar-chart-2"></i>
              <span>Relatório por Enfermaria</span>
            </button>
            <button type="button" class="btn btn-primary" id="btn-new-entry">
              <i data-lucide="package-plus"></i>
              <span>Registrar Entrada</span>
            </button>
          `
      : `
            <button type="button" class="btn btn-secondary" id="btn-go-audit">
              <i data-lucide="clipboard-check"></i>
              <span>Conferência Física</span>
            </button>
          `
    }
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="tabs">
            <button type="button" class="tab-btn ${activeTab === 'products' ? 'active' : ''}" data-stock-tab="products">
              Saldos Consolidados (${allWps.length})
            </button>
            <button type="button" class="tab-btn ${activeTab === 'lots' ? 'active' : ''}" data-stock-tab="lots">
              Lotes e Validades (${allLots.length})
            </button>
          </div>

          <div class="toolbar">
            <div class="toolbar-filters">
              <div class="search-input-wrap">
                <i data-lucide="search"></i>
                <input id="stock-search" class="input input-sm" placeholder="Buscar produto, código ou lote..." value="${esc(searchFilter)}" />
              </div>
              ${isAdm
      ? `
                <select id="stock-ward-filter" class="select select-sm" style="max-width:210px">
                  <option value="all">Todas as enfermarias</option>
                  ${s.wards.map((w) => `<option value="${esc(w.id)}" ${wardFilter === w.id ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
                </select>
              `
      : ''
    }
              <select id="stock-status-filter" class="select select-sm" style="max-width:200px">
                <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>Todos os status</option>
                <option value="low" ${statusFilter === 'low' ? 'selected' : ''}>Estoque baixo</option>
                <option value="zero" ${statusFilter === 'zero' ? 'selected' : ''}>Estoque zerado</option>
                <option value="expiring" ${statusFilter === 'expiring' ? 'selected' : ''}>Validade próxima</option>
                <option value="expired" ${statusFilter === 'expired' ? 'selected' : ''}>Lotes vencidos</option>
              </select>
            </div>
          </div>

          ${activeTab === 'products'
      ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    ${isAdm ? '<th>Enfermaria</th>' : ''}
                    <th>Produto</th>
                    <th>Unid.</th>
                    <th class="num">Fechadas</th>
                    <th class="num">Abertas</th>
                    <th class="num">Fracionadas</th>
                    <th class="num">Total</th>
                    <th class="num">Mín / Máx</th>
                    <th>Situação</th>
                    <th class="actions">Operar</th>
                  </tr>
                </thead>
                <tbody>
                  ${allWps.length === 0
        ? `<tr><td colspan="${isAdm ? 10 : 9}" class="text-muted" style="text-align:center;padding:28px">Nenhum item encontrado para os filtros aplicados.</td></tr>`
        : allWps
          .map((wp) => {
            const total = Number(wp.totalQty || 0);
            const min = Number(wp.minStock || 0);
            const badge =
              total <= 0
                ? '<span class="badge badge-danger">ALERTA • Em falta</span>'
                : total <= min
                  ? '<span class="badge badge-warning">ALERTA • Baixo</span>'
                  : '<span class="badge badge-success">Normal</span>';
            return `
                              <tr class="${total <= 0 ? 'table-row-danger' : total <= min ? 'table-row-warning' : ''}">
                                ${isAdm ? `<td>${esc(wardNameMap.get(wp.wardId) || wp.wardId)}</td>` : ''}
                                <td>
                                  <strong>${esc(wp.productName)}</strong>
                                  <div class="text-muted" style="font-size:11.5px">${esc(wp.internalCode)} • ${esc(wp.categoryName)}</div>
                                </td>
                                <td>${esc(wp.unit)}</td>
                                <td class="num">${formatNum(wp.closedQty)}</td>
                                <td class="num">${formatNum(wp.openedQty)}</td>
                                <td class="num">${formatNum(wp.fractionatedQty)}</td>
                                <td class="num"><strong>${formatNum(wp.totalQty)}</strong></td>
                                <td class="num">${formatNum(wp.minStock)} / ${formatNum(wp.maxStock)}</td>
                                <td>${badge}</td>
                                <td class="actions">
                                  <button type="button" class="btn btn-primary btn-sm" data-op-ward="${esc(wp.wardId)}" data-op-prod="${esc(wp.catalogProductId)}">
                                    <i data-lucide="sliders-horizontal"></i>
                                    <span>Movimentar</span>
                                  </button>
                                </td>
                              </tr>
                            `;
          })
          .join('')
      }
                </tbody>
              </table>
            </div>
          `
      : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    ${isAdm ? '<th>Enfermaria</th>' : ''}
                    <th>Produto</th>
                    <th>Lote</th>
                    <th>Validade Lote</th>
                    <th>Pós-Abertura</th>
                    <th class="num">Fechadas</th>
                    <th class="num">Abertas</th>
                    <th class="num">Total</th>
                    <th>Status</th>
                    <th class="actions">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  ${allLots.length === 0
        ? `<tr><td colspan="${isAdm ? 10 : 9}" class="text-muted" style="text-align:center;padding:28px">Nenhum lote ativo encontrado.</td></tr>`
        : allLots
          .map((lot) => {
            const exp = computeLotExpiryStatus(lot, thresholds, now);
            const badgeClass = exp.isExpired
              ? 'badge-danger'
              : exp.alertBucket !== null
                ? 'badge-warning'
                : 'badge-success';
            const lotLabel = exp.isExpired ? `ALERTA • ${exp.statusLabel}` : exp.statusLabel;
            return `
                              <tr class="${exp.isExpired ? 'table-row-danger' : exp.alertBucket !== null ? 'table-row-warning' : ''}">
                                ${isAdm ? `<td>${esc(wardNameMap.get(lot.wardId) || lot.wardId)}</td>` : ''}
                                <td><strong>${esc(lot.productName)}</strong></td>
                                <td class="mono"><strong>${esc(lot.lotNumber)}</strong></td>
                                <td>${lot.expiryDate ? formatDate(lot.expiryDate) : '—'}</td>
                                <td>${lot.openedExpiresAt ? formatDateTime(lot.openedExpiresAt) : '—'}</td>
                                <td class="num">${formatNum(lot.closedQty)}</td>
                                <td class="num">${formatNum(lot.openedQty)}</td>
                                <td class="num"><strong>${formatNum(lot.totalQty)} ${esc(lot.unit)}</strong></td>
                                <td><span class="badge ${badgeClass}">${esc(lotLabel)}</span></td>
                                <td class="actions">
                                  <button type="button" class="btn btn-secondary btn-sm" data-op-ward="${esc(lot.wardId)}" data-op-prod="${esc(lot.catalogProductId)}" data-op-lot="${esc(lot.id)}">
                                    <span>Operar Lote</span>
                                  </button>
                                </td>
                              </tr>
                            `;
          })
          .join('')
      }
                </tbody>
              </table>
            </div>
          `
    }
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-stock-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      activeTab = b.dataset.stockTab;
      renderStockView(container, mode);
    });
  });

  container.querySelector('#stock-search')?.addEventListener('input', (e) => {
    searchFilter = e.target.value;
    renderStockView(container, mode);
    const inp = container.querySelector('#stock-search');
    inp.focus();
    inp.setSelectionRange(searchFilter.length, searchFilter.length);
  });

  container.querySelector('#stock-ward-filter')?.addEventListener('change', (e) => {
    setState({ filters: { ...s.filters, wardId: e.target.value } });
  });

  container.querySelector('#stock-status-filter')?.addEventListener('change', (e) => {
    statusFilter = e.target.value;
    renderStockView(container, mode);
  });

  container.querySelector('#btn-batch-edit-qty')?.addEventListener('click', () => {
    const defaultW = wardFilter === 'all' ? s.wards[0]?.id || 'enf-01' : wardFilter;
    openBatchEditQuantitiesModal(defaultW);
  });
  container.querySelector('#btn-batch-dispatch')?.addEventListener('click', () => {
    const defaultW = wardFilter === 'all' ? s.wards[0]?.id || 'enf-01' : wardFilter;
    openBatchDispatchModal(defaultW);
  });
  container.querySelector('#btn-stock-transfer')?.addEventListener('click', () => openTransferModal(wardFilter === 'all' ? 'enf-01' : wardFilter));
  container.querySelector('#btn-ward-consolidated-report')?.addEventListener('click', () => openWardConsolidatedReportModal(wardFilter));
  container.querySelector('#btn-go-audit')?.addEventListener('click', () => setState({ route: 'physical_audit' }));
  container.querySelector('#btn-new-entry')?.addEventListener('click', () => {
    const defaultW = wardFilter === 'all' ? s.wards[0]?.id || 'enf-01' : wardFilter;
    openMovementModal({ wardId: defaultW, initialType: 'entrada' });
  });

  container.querySelectorAll('[data-op-ward]').forEach((b) => {
    b.addEventListener('click', () => {
      openMovementModal({
        wardId: b.dataset.opWard,
        catalogProductId: b.dataset.opProd,
        lotId: b.dataset.opLot || ''
      });
    });
  });
}

export function openMovementModal({
  wardId,
  catalogProductId = '',
  lotId = '',
  initialType = 'consumo'
}) {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';
  const effectiveInitialType = !isAdm && initialType === 'entrada' ? 'consumo' : initialType;
  const targetWardId = isAdm ? wardId || 'enf-01' : s.profile.wardId;
  const ward = s.wards.find((w) => w.id === targetWardId);

  if (!isAdm && !s.activeTechnician) {
    toast('Identifique a técnica responsável com PIN de 4 dígitos antes de movimentar estoque.', 'warning');
    setState({ route: 'ward_hub' });
    return;
  }

  const wps = (s.wardProductsByWard[targetWardId] || []).filter((p) => p.active && !p.archivedFromActiveList);

  openModal({
    title: `Movimentação de Estoque — ${ward?.name || targetWardId}`,
    bodyHtml: `
      <form id="mov-form" class="stack-md">
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Tipo de Operação *</label>
            <select class="select" name="movementType" id="mov-type">
              <option value="consumo" ${effectiveInitialType === 'consumo' ? 'selected' : ''}>Saída / Consumo</option>
              ${isAdm ? `<option value="entrada" ${effectiveInitialType === 'entrada' ? 'selected' : ''}>Entrada no Estoque</option>` : ''}
              <option value="ajuste" ${effectiveInitialType === 'ajuste' ? 'selected' : ''}>Ajuste de Estoque</option>
              <option value="perda" ${effectiveInitialType === 'perda' ? 'selected' : ''}>Perda / Quebra</option>
              <option value="descarte" ${effectiveInitialType === 'descarte' ? 'selected' : ''}>Descarte (Lote/Vencido)</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label">Produto da Lista do Setor *</label>
            <select class="select" name="catalogProductId" id="mov-prod" required>
              ${wps.length === 0
        ? '<option value="">Nenhum produto na lista do setor</option>'
        : wps
          .map(
            (p) =>
              `<option value="${esc(p.catalogProductId)}" ${p.catalogProductId === catalogProductId ? 'selected' : ''}>${esc(p.productName)} (Saldo: ${formatNum(p.totalQty)} ${esc(p.unit)})</option>`
          )
          .join('')
      }
            </select>
          </div>
        </div>

        <div id="mov-lot-existing-wrap" class="field">
          <label class="field-label">Lote Disponível *</label>
          <select class="select" name="lotId" id="mov-lot"></select>
        </div>

        <div id="mov-lot-new-wrap" class="form-grid-2" style="display:none">
          <div class="field">
            <label class="field-label">Número do Lote *</label>
            <input class="input" name="newLotNumber" id="mov-new-lot" placeholder="Ex: LT2026-B" />
          </div>
          <div class="field">
            <label class="field-label">Validade do Lote</label>
            <input class="input" type="date" name="newExpiryDate" />
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Forma / Controle *</label>
            <select class="select" name="stateAction" id="mov-state-action"></select>
          </div>
          <div class="field">
            <label class="field-label">Quantidade *</label>
            <input class="input" type="number" step="0.01" min="0.01" name="quantity" id="mov-qty" value="1" required />
            <span class="field-hint" id="mov-qty-hint"></span>
          </div>
        </div>

        <div class="field">
          <label class="field-label">Observação / Justificativa</label>
          <textarea class="textarea" name="observation" id="mov-obs" placeholder="Detalhes da utilização, motivo de perda/descarte ou nota fiscal"></textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="confirm-mov-btn">Confirmar Movimentação</button>
    `,
    onMount: (dlg) => {
      const typeSel = dlg.querySelector('#mov-type');
      const prodSel = dlg.querySelector('#mov-prod');
      const lotSel = dlg.querySelector('#mov-lot');
      const existingLotWrap = dlg.querySelector('#mov-lot-existing-wrap');
      const newLotWrap = dlg.querySelector('#mov-lot-new-wrap');
      const newLotInput = dlg.querySelector('#mov-new-lot');
      const newExpInput = dlg.querySelector('input[name="newExpiryDate"]');
      const actionSel = dlg.querySelector('#mov-state-action');
      const qtyInput = dlg.querySelector('#mov-qty');
      const qtyHint = dlg.querySelector('#mov-qty-hint');
      const obsInput = dlg.querySelector('#mov-obs');
      const confirmBtn = dlg.querySelector('#confirm-mov-btn');

      const syncQtyBounds = () => {
        if (!qtyInput || !typeSel || !actionSel) return;
        const wp = wps.find((p) => p.catalogProductId === prodSel?.value);
        const selectedLot = (s.lotsByWard[targetWardId] || []).find((l) => l.id === lotSel?.value);
        const hasOpen = Number(selectedLot?.openedQty || 0) > 0;
        const allowZero =
          typeSel.value === 'consumo' &&
          Boolean(wp?.trackOpenClosed) &&
          actionSel.value === 'opened_out';
        qtyInput.min = allowZero ? '0' : '0.01';
        if (!allowZero && Number(qtyInput.value || 0) <= 0) {
          qtyInput.value = '1';
        }
        if (qtyHint) {
          if (typeSel.value === 'consumo' && actionSel.value === 'opened_out') {
            qtyHint.textContent = hasOpen
              ? `Há ${formatNum(selectedLot.openedQty)} un. aberta(s) em uso neste lote. Pode informar 0 para registrar uso sem baixar unidade inteira.`
              : 'Ao usar unidade aberta, pode informar 0 se o material não foi finalizado.';
          } else {
            qtyHint.textContent = '';
          }
        }
      };

      const syncUi = () => {
        const mType = typeSel.value;
        const prodId = prodSel.value;
        const wp = wps.find((p) => p.catalogProductId === prodId);
        const catProd = s.catalogProducts.find((c) => c.id === prodId);
        const lots = (s.lotsByWard[targetWardId] || []).filter(
          (l) => l.catalogProductId === prodId && Number(l.totalQty || 0) > 0
        );

        if (mType === 'entrada') {
          existingLotWrap.style.display = 'none';
          newLotWrap.style.display = 'grid';
          if (newLotInput && !newLotInput.value && catProd?.defaultLotNumber) {
            newLotInput.value = catProd.defaultLotNumber;
          }
          if (newExpInput && !newExpInput.value && catProd?.defaultExpiryDate) {
            newExpInput.value = catProd.defaultExpiryDate;
          }
          actionSel.innerHTML = `
            <option value="closed_in">Entrada em unidades fechadas</option>
            <option value="opened_in">Entrada já aberta</option>
          `;
        } else {
          existingLotWrap.style.display = 'flex';
          newLotWrap.style.display = 'none';
          lotSel.innerHTML = lots.length
            ? lots
              .map((l) => {
                const exp = computeLotExpiryStatus(l, s.settings?.expiryAlertDays || [30, 60, 90]);
                const expTag = exp.isExpired ? ' [VENCIDO - APENAS DESCARTE]' : l.expiryDate ? ` (Val: ${formatDate(l.expiryDate)})` : '';
                return `<option value="${esc(l.id)}" ${l.id === lotId ? 'selected' : ''}>Lote ${esc(l.lotNumber)} — F:${formatNum(l.closedQty)} A:${formatNum(l.openedQty)}${expTag}</option>`;
              })
              .join('')
            : '<option value="">Nenhum lote com saldo disponível</option>';

          if (mType === 'consumo') {
            actionSel.innerHTML = wp?.trackOpenClosed
              ? `
              <option value="auto_out">Consumo (padrão)</option>
              <option value="opened_out">Usar unidade já aberta (pode pôr 0)</option>
              <option value="closed_out">Consumir de unidade fechada</option>
            `
              : `
              <option value="auto_out">Consumo (padrão)</option>
            `;
          } else if (mType === 'descarte') {
            actionSel.innerHTML = `<option value="discard_all_or_partial">Descartar saldo do lote</option>`;
          } else if (mType === 'ajuste') {
            actionSel.innerHTML = isAdm
              ? `
              <option value="auto_out">Ajuste de baixa (saída)</option>
              <option value="closed_in">Ajuste de acréscimo (entrada)</option>
            `
              : `
              <option value="auto_out">Ajuste de baixa (saída)</option>
            `;
          } else {
            actionSel.innerHTML = `<option value="auto_out">Registrar baixa por perda</option>`;
          }
        }

        obsInput.required = mType === 'ajuste' || mType === 'perda' || mType === 'descarte';
        syncQtyBounds();
      };

      typeSel.addEventListener('change', syncUi);
      prodSel.addEventListener('change', syncUi);
      lotSel.addEventListener('change', syncQtyBounds);
      actionSel.addEventListener('change', syncQtyBounds);
      syncUi();

      confirmBtn.addEventListener('click', async () => {
        const form = dlg.querySelector('#mov-form');
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        await withLock('exec-mov', confirmBtn, async () => {
          try {
            const res = await executeStockMovement({
              wardId: targetWardId,
              catalogProductId: fd.get('catalogProductId'),
              lotId: fd.get('movementType') === 'entrada' ? null : fd.get('lotId'),
              newLotNumber: fd.get('newLotNumber'),
              newExpiryDate: fd.get('newExpiryDate'),
              movementType: fd.get('movementType'),
              stateAction: fd.get('stateAction'),
              quantity: Number(fd.get('quantity')),
              observation: fd.get('observation')
            });
            closeModal();
            toast(
              res?.convertedFromOpenUnit
                ? 'Registrado como uso da unidade já aberta (Qtd 0), mantendo o estoque fechado intacto.'
                : 'Movimentação confirmada e salva em tempo real.',
              'success'
            );
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });

      hydrateIcons(dlg);
    }
  });
}

function openWardBatchMatrixModal(mode = 'dispatch', defaultWardId = '') {
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    toast('Ação restrita ao administrador.', 'warning');
    return;
  }

  const isDispatch = mode === 'dispatch';
  const wards = s.wards || [];
  let currentWardId = wards.some((w) => w.id === defaultWardId) ? defaultWardId : (wards[0]?.id || 'enf-01');
  const draftsByWard = new Map();
  const openedDraftsByWard = new Map();
  const receivedDraftsByWard = new Map();
  const lotOverrideDraftsByWard = new Map();

  const getDraftMap = (wardId) => {
    if (!draftsByWard.has(wardId)) {
      draftsByWard.set(wardId, new Map());
    }
    return draftsByWard.get(wardId);
  };

  const getOpenedDraftMap = (wardId) => {
    if (!openedDraftsByWard.has(wardId)) {
      openedDraftsByWard.set(wardId, new Map());
    }
    return openedDraftsByWard.get(wardId);
  };

  const getReceivedDraftMap = (wardId) => {
    if (!receivedDraftsByWard.has(wardId)) {
      receivedDraftsByWard.set(wardId, new Map());
    }
    return receivedDraftsByWard.get(wardId);
  };

  const getLotOverrideMap = (wardId) => {
    if (!lotOverrideDraftsByWard.has(wardId)) {
      lotOverrideDraftsByWard.set(wardId, new Map());
    }
    return lotOverrideDraftsByWard.get(wardId);
  };

  const getCurrentLotInfo = (wardId, catalogProductId) => {
    const curState = getState();
    const wardLots = (curState.lotsByWard?.[wardId] || []).filter(
      (l) => l.catalogProductId === catalogProductId && l.status !== 'discarded'
    );
    if (wardLots.length > 0) {
      const sorted = wardLots.slice().sort((a, b) => {
        const aAct = Number(a.totalQty || 0) > 0 ? 1 : 0;
        const bAct = Number(b.totalQty || 0) > 0 ? 1 : 0;
        if (aAct !== bAct) return bAct - aAct;
        const aUpd = a.updatedAt?.seconds || a.createdAt?.seconds || 0;
        const bUpd = b.updatedAt?.seconds || b.createdAt?.seconds || 0;
        return bUpd - aUpd;
      });
      return {
        lotNumber: sorted[0].lotNumber || '',
        expiryDate: sorted[0].expiryDate || ''
      };
    }
    const catProd = (curState.catalogProducts || []).find((c) => c.id === catalogProductId);
    return {
      lotNumber: catProd?.defaultLotNumber || '',
      expiryDate: catProd?.defaultExpiryDate || ''
    };
  };

  const getActiveWardItems = (wardId) => {
    const curState = getState();
    return (curState.wardProductsByWard?.[wardId] || [])
      .filter((p) => !p.archivedFromActiveList)
      .slice()
      .sort((a, b) => (a.productName || '').localeCompare(b.productName || '', 'pt-BR'));
  };

  openModal({
    title: isDispatch
      ? 'Informar Envio em Lote (Somente Unidades Fechadas)'
      : 'Editar Estoques da Enfermaria (Fechado e Aberto)',
    size: 'xl',
    bodyHtml: `
      <div style="display:flex;flex-direction:column;gap:14px">
        <div style="padding:10px 14px;border-radius:10px;background:${isDispatch ? '#f0fdf4' : '#eff6ff'};border:1px solid ${isDispatch ? '#bbf7d0' : '#bfdbfe'};font-size:13px;color:#1e293b;line-height:1.45">
          ${
            isDispatch
              ? '<strong>Envio exclusivo em unidades fechadas:</strong> informe ao lado de cada material a quantidade que está sendo enviada para a enfermaria. Nenhum material é enviado aberto.'
              : '<strong>Edição direta pelo ADM:</strong> altere livremente qualquer número de estoque (<strong>Fechado</strong> e/ou <strong>Aberto</strong>) de quantos materiais precisar e salve tudo em uma única confirmação.'
          }
        </div>

        <div class="grid-3">
          <div class="field">
            <label class="field-label">${isDispatch ? 'Enfermaria de Destino *' : 'Enfermaria *'}</label>
            <select class="select" id="batch-ward-sel">
              ${wards.map((w) => `<option value="${esc(w.id)}" ${w.id === currentWardId ? 'selected' : ''}>${esc(w.code)} — ${esc(w.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Buscar Material</label>
            <input class="input" type="search" id="batch-search-input" placeholder="Filtrar por nome, código ou categoria..." />
          </div>
          <div class="field">
            <label class="field-label">${isDispatch ? 'Observação do Envio' : 'Justificativa / Observação'}</label>
            <input class="input" type="text" id="batch-obs-input" placeholder="${isDispatch ? 'Ex.: Reposição semanal / Guia de envio' : 'Ex.: Conferência administrativa de estoque'}" />
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label class="field-label">${isDispatch ? 'Lote Padrão (opcional)' : 'Lote Padrão (para itens com acréscimo)'}</label>
            <input class="input" type="text" id="batch-lot-input" placeholder="Se vazio, gera código automático" />
          </div>
          <div class="field">
            <label class="field-label">${isDispatch ? 'Validade Padrão (opcional)' : 'Validade Padrão (para acréscimo)'}</label>
            <input class="input" type="date" id="batch-exp-input" />
          </div>
        </div>

        <div class="table-wrap" style="max-height:48vh;overflow:auto;border:1px solid var(--border);border-radius:10px">
          <table class="data-table">
            <thead style="position:sticky;top:0;z-index:2;background:var(--surface)">
              <tr>
                <th>Material / Tipo de Uso</th>
                <th>${isDispatch ? 'Fechado Atual' : 'Saldo Atual'}</th>
                <th>${isDispatch ? 'Qtd. que está indo (Fechadas)' : 'Nova Qtd. (Fechada)'}</th>
                ${isDispatch ? '' : '<th>Nova Qtd. (Aberta)</th><th>Qntd. que Recebeu</th>'}
                <th>${isDispatch ? 'Previsão Após Envio' : 'Diferença'}</th>
              </tr>
            </thead>
            <tbody id="batch-rows-body"></tbody>
          </table>
        </div>
      </div>
    `,
    footerHtml: `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;flex-wrap:wrap">
        <span class="badge badge-neutral" id="batch-summary-pill"></span>
        <div style="display:flex;gap:8px;margin-left:auto">
          <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
          <button type="button" class="btn btn-primary" id="batch-submit-btn">
            ${isDispatch ? 'Confirmar Envio em Lote' : 'Salvar Alterações'}
          </button>
        </div>
      </div>
    `,
    onMount: (dlg) => {
      const wardSel = dlg.querySelector('#batch-ward-sel');
      const searchInput = dlg.querySelector('#batch-search-input');
      const obsInput = dlg.querySelector('#batch-obs-input');
      const lotInput = dlg.querySelector('#batch-lot-input');
      const expInput = dlg.querySelector('#batch-exp-input');
      const tbody = dlg.querySelector('#batch-rows-body');
      const summaryPill = dlg.querySelector('#batch-summary-pill');
      const submitBtn = dlg.querySelector('#batch-submit-btn');

      const updateSummaryAndRow = (prodId = null) => {
        const items = getActiveWardItems(currentWardId);
        const draftMap = getDraftMap(currentWardId);
        const openedDraftMap = getOpenedDraftMap(currentWardId);
        const receivedDraftMap = getReceivedDraftMap(currentWardId);

        if (prodId) {
          const item = items.find((it) => it.catalogProductId === prodId);
          const row = tbody.querySelector(`tr[data-prod-id="${CSS.escape(prodId)}"]`);
          const previewCell = row?.querySelector('[data-batch-preview]');
          if (item && previewCell) {
            const currentClosed = Number(item.closedQty || 0);
            const currentOpened = Number(item.openedQty || 0);
            const raw = draftMap.has(prodId)
              ? draftMap.get(prodId)
              : (isDispatch ? '' : String(currentClosed));
            const trimmed = String(raw).trim();
            const parsed = Number(raw);

            if (isDispatch) {
              if (!trimmed || parsed === 0) {
                previewCell.innerHTML = '<span style="color:var(--text-muted)">—</span>';
              } else if (!Number.isFinite(parsed) || parsed < 0) {
                previewCell.innerHTML = '<span class="badge badge-danger">Inválido</span>';
              } else {
                previewCell.innerHTML = `<span class="badge badge-success">${formatNum(currentClosed + parsed)} ${esc(item.unit || 'UN')}</span>`;
              }
            } else {
              const rawOpen = openedDraftMap.has(prodId)
                ? openedDraftMap.get(prodId)
                : String(currentOpened);
              const trimmedOpen = String(rawOpen).trim();
              const parsedOpen = Number(rawOpen);
              const prevRec =
                item.receivedQtyOverride === null || item.receivedQtyOverride === undefined
                  ? ''
                  : String(item.receivedQtyOverride);
              const rawRec = receivedDraftMap.has(prodId) ? receivedDraftMap.get(prodId) : prevRec;
              const trimmedRec = String(rawRec).trim();
              const parsedRec = trimmedRec === '' ? null : Number(rawRec);
              if (
                !trimmed ||
                !Number.isFinite(parsed) ||
                parsed < 0 ||
                !trimmedOpen ||
                !Number.isFinite(parsedOpen) ||
                parsedOpen < 0 ||
                (parsedRec !== null && (!Number.isFinite(parsedRec) || parsedRec < 0))
              ) {
                previewCell.innerHTML = '<span class="badge badge-danger">Inválido</span>';
              } else {
                const deltaC = parsed - currentClosed;
                const deltaO = parsedOpen - currentOpened;
                const prevRecNum = prevRec === '' ? null : Number(prevRec);
                const recChanged = parsedRec !== prevRecNum;
                const parts = [];
                if (Math.abs(deltaC) > 1e-9) {
                  parts.push(
                    `<span class="badge ${deltaC > 0 ? 'badge-success' : 'badge-warning'}">F: ${deltaC > 0 ? '+' : ''}${formatNum(deltaC)}</span>`
                  );
                }
                if (Math.abs(deltaO) > 1e-9) {
                  parts.push(
                    `<span class="badge ${deltaO > 0 ? 'badge-teal' : 'badge-warning'}">A: ${deltaO > 0 ? '+' : ''}${formatNum(deltaO)}</span>`
                  );
                }
                if (recChanged) {
                  parts.push(
                    `<span class="badge badge-navy">Rec: ${parsedRec === null ? 'Auto' : formatNum(parsedRec)}</span>`
                  );
                }
                previewCell.innerHTML = parts.length
                  ? parts.join(' ')
                  : '<span style="color:var(--text-muted)">Sem alteração</span>';
              }
            }
          }
        }

        if (isDispatch) {
          let activeCount = 0;
          let totalQty = 0;
          for (const it of items) {
            const raw = draftMap.get(it.catalogProductId);
            if (raw === undefined || String(raw).trim() === '') continue;
            const n = Number(raw);
            if (Number.isFinite(n) && n > 0) {
              activeCount += 1;
              totalQty += n;
            }
          }
          summaryPill.textContent = activeCount
            ? `${activeCount} item(ns) com envio • Total: ${formatNum(totalQty)} un. fechadas`
            : 'Nenhum item preenchido ainda';
        } else {
          let changedCount = 0;
          for (const it of items) {
            const pid = it.catalogProductId;
            const hasC = draftMap.has(pid);
            const hasO = openedDraftMap.has(pid);
            const hasR = receivedDraftMap.has(pid);
            if (!hasC && !hasO && !hasR) continue;
            const targetC = hasC ? Number(String(draftMap.get(pid)).trim()) : Number(it.closedQty || 0);
            const targetO = hasO ? Number(String(openedDraftMap.get(pid)).trim()) : Number(it.openedQty || 0);
            const prevR =
              it.receivedQtyOverride === null || it.receivedQtyOverride === undefined
                ? null
                : Number(it.receivedQtyOverride);
            const rawR = hasR ? String(receivedDraftMap.get(pid)).trim() : (prevR === null ? '' : String(prevR));
            const targetR = rawR === '' ? null : Number(rawR);
            const cChanged = Number.isFinite(targetC) && targetC >= 0 && Math.abs(targetC - Number(it.closedQty || 0)) > 1e-9;
            const oChanged = Number.isFinite(targetO) && targetO >= 0 && Math.abs(targetO - Number(it.openedQty || 0)) > 1e-9;
            const rChanged = (targetR === null || (Number.isFinite(targetR) && targetR >= 0)) && targetR !== prevR;
            if (cChanged || oChanged || rChanged) changedCount += 1;
          }
          summaryPill.textContent = changedCount
            ? `${changedCount} material(is) com quantidade alterada`
            : 'Nenhuma quantidade alterada ainda';
        }
      };

      const renderRows = () => {
        const q = normalizeStr(searchInput.value || '');
        const items = getActiveWardItems(currentWardId);
        const draftMap = getDraftMap(currentWardId);
        const openedDraftMap = getOpenedDraftMap(currentWardId);
        const receivedDraftMap = getReceivedDraftMap(currentWardId);
        const filtered = items.filter((it) => {
          if (!q) return true;
          const hay = normalizeStr(`${it.productName} ${it.internalCode} ${it.categoryName}`);
          return hay.includes(q);
        });

        if (!filtered.length) {
          tbody.innerHTML = `
            <tr>
              <td colspan="${isDispatch ? 4 : 6}" style="text-align:center;color:var(--text-muted);padding:24px">
                Nenhum material encontrado nesta enfermaria para o filtro informado.
              </td>
            </tr>
          `;
          updateSummaryAndRow();
          return;
        }

        tbody.innerHTML = filtered
          .map((it) => {
            const pid = it.catalogProductId;
            const currentClosed = Number(it.closedQty || 0);
            const currentOpened = Number(it.openedQty || 0);
            const inputValue = draftMap.has(pid)
              ? draftMap.get(pid)
              : (isDispatch ? '' : String(currentClosed));
            const openedValue = openedDraftMap.has(pid)
              ? openedDraftMap.get(pid)
              : String(currentOpened);
            const receivedValue = receivedDraftMap.has(pid)
              ? receivedDraftMap.get(pid)
              : (it.receivedQtyOverride === null || it.receivedQtyOverride === undefined ? '' : String(it.receivedQtyOverride));
            const usageBadge = it.trackOpenClosed
              ? '<span class="badge badge-accent">Uso Aberto</span>'
              : '<span class="badge badge-neutral">Uso Unidade</span>';

            let dispatchLotHtml = '';
            if (isDispatch) {
              const curLot = getCurrentLotInfo(currentWardId, pid);
              const override = getLotOverrideMap(currentWardId).get(pid) || { enabled: false, lotNumber: '', expiryDate: '' };
              const curLotLabel = curLot.lotNumber || curLot.expiryDate
                ? `Lote: <span class="mono">${esc(curLot.lotNumber || 'S/L')}</span> • Val: ${curLot.expiryDate ? formatDate(curLot.expiryDate) : 'Sem validade'}`
                : 'Sem lote/validade cadastrado';
              dispatchLotHtml = `
                <div style="font-size:11.5px;color:var(--text-muted);margin-top:4px">${curLotLabel}</div>
                <label class="checkbox-row" style="margin-top:4px;font-size:11.5px;color:var(--color-navy-deep);cursor:pointer;gap:6px">
                  <input type="checkbox" data-batch-diff-lot="${esc(pid)}" ${override.enabled ? 'checked' : ''} />
                  <span>Lote e validade diferente</span>
                </label>
                <div data-batch-lot-wrap="${esc(pid)}" style="display:${override.enabled ? 'flex' : 'none'};gap:6px;flex-wrap:wrap;margin-top:6px">
                  <input
                    class="input input-sm mono"
                    type="text"
                    data-batch-lot-input="${esc(pid)}"
                    value="${esc(override.lotNumber)}"
                    placeholder="Novo lote"
                    style="width:130px"
                  />
                  <input
                    class="input input-sm"
                    type="date"
                    data-batch-exp-input="${esc(pid)}"
                    value="${esc(override.expiryDate)}"
                    style="width:140px"
                  />
                </div>
              `;
            }

            return `
              <tr data-prod-id="${esc(pid)}">
                <td>
                  <div style="font-weight:600">${esc(it.productName)}</div>
                  <div style="font-size:12px;color:var(--text-muted);display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:2px">
                    <span>${esc(it.internalCode || '')}</span>
                    ${it.categoryName ? `<span>• ${esc(it.categoryName)}</span>` : ''}
                    ${usageBadge}
                  </div>
                  ${dispatchLotHtml}
                </td>
                <td>
                  <div style="font-weight:600">Fech: ${formatNum(currentClosed)} ${esc(it.unit || 'UN')}</div>
                  <div style="font-size:11px;color:var(--text-muted)">Aberto: ${formatNum(currentOpened)} ${esc(it.unit || 'UN')}</div>
                </td>
                <td style="width:120px">
                  <input
                    class="input"
                    type="number"
                    min="0"
                    step="any"
                    inputmode="decimal"
                    data-batch-input="${esc(pid)}"
                    value="${esc(inputValue)}"
                    placeholder="${isDispatch ? '0' : ''}"
                    style="max-width:105px"
                  />
                </td>
                ${
                  isDispatch
                    ? ''
                    : `
                      <td style="width:120px">
                        <input
                          class="input"
                          type="number"
                          min="0"
                          step="any"
                          inputmode="decimal"
                          data-batch-opened-input="${esc(pid)}"
                          value="${esc(openedValue)}"
                          style="max-width:105px"
                        />
                      </td>
                      <td style="width:120px">
                        <input
                          class="input"
                          type="number"
                          min="0"
                          step="any"
                          inputmode="decimal"
                          data-batch-received-input="${esc(pid)}"
                          value="${esc(receivedValue)}"
                          placeholder="Auto"
                          style="max-width:105px"
                        />
                      </td>
                    `
                }
                <td data-batch-preview></td>
              </tr>
            `;
          })
          .join('');

        filtered.forEach((it) => updateSummaryAndRow(it.catalogProductId));
      };

      tbody.addEventListener('input', (e) => {
        const closedInput = e.target.closest('input[data-batch-input]');
        if (closedInput) {
          const pid = closedInput.dataset.batchInput;
          getDraftMap(currentWardId).set(pid, closedInput.value);
          updateSummaryAndRow(pid);
          return;
        }
        const openedInput = e.target.closest('input[data-batch-opened-input]');
        if (openedInput) {
          const pid = openedInput.dataset.batchOpenedInput;
          getOpenedDraftMap(currentWardId).set(pid, openedInput.value);
          updateSummaryAndRow(pid);
          return;
        }
        const recInput = e.target.closest('input[data-batch-received-input]');
        if (recInput) {
          const pid = recInput.dataset.batchReceivedInput;
          getReceivedDraftMap(currentWardId).set(pid, recInput.value);
          updateSummaryAndRow(pid);
          return;
        }
        const lotOverrideInput = e.target.closest('input[data-batch-lot-input]');
        if (lotOverrideInput) {
          const pid = lotOverrideInput.dataset.batchLotInput;
          const map = getLotOverrideMap(currentWardId);
          const prev = map.get(pid) || { enabled: true, lotNumber: '', expiryDate: '' };
          map.set(pid, { ...prev, lotNumber: lotOverrideInput.value });
          return;
        }
        const expOverrideInput = e.target.closest('input[data-batch-exp-input]');
        if (expOverrideInput) {
          const pid = expOverrideInput.dataset.batchExpInput;
          const map = getLotOverrideMap(currentWardId);
          const prev = map.get(pid) || { enabled: true, lotNumber: '', expiryDate: '' };
          map.set(pid, { ...prev, expiryDate: expOverrideInput.value });
        }
      });

      tbody.addEventListener('change', (e) => {
        const diffChk = e.target.closest('input[data-batch-diff-lot]');
        if (!diffChk) return;
        const pid = diffChk.dataset.batchDiffLot;
        const map = getLotOverrideMap(currentWardId);
        const prev = map.get(pid) || { enabled: false, lotNumber: '', expiryDate: '' };
        map.set(pid, { ...prev, enabled: diffChk.checked });
        const wrap = tbody.querySelector(`[data-batch-lot-wrap="${CSS.escape(pid)}"]`);
        if (wrap) {
          wrap.style.display = diffChk.checked ? 'flex' : 'none';
        }
      });

      wardSel.addEventListener('change', () => {
        currentWardId = wardSel.value;
        renderRows();
      });

      searchInput.addEventListener('input', renderRows);
      renderRows();

      submitBtn.addEventListener('click', async () => {
        const items = getActiveWardItems(currentWardId);
        const draftMap = getDraftMap(currentWardId);
        const defaultLotNumber = lotInput.value.trim();
        const defaultExpiryDate = expInput.value || '';
        const observation = obsInput.value.trim();

        if (isDispatch) {
          const lotOverrideMap = getLotOverrideMap(currentWardId);
          const dispatchItems = [];
          for (const it of items) {
            const raw = draftMap.get(it.catalogProductId);
            if (raw === undefined || String(raw).trim() === '') continue;
            const n = Number(raw);
            if (!Number.isFinite(n) || n < 0) {
              toast(`Quantidade inválida para "${it.productName}".`, 'warning');
              return;
            }
            if (n > 0) {
              const override = lotOverrideMap.get(it.catalogProductId);
              const curLot = getCurrentLotInfo(currentWardId, it.catalogProductId);
              if (override?.enabled) {
                const customLot = String(override.lotNumber || '').trim();
                const customExp = String(override.expiryDate || '').trim();
                if (!customLot && !customExp) {
                  toast(`Informe o novo lote ou a nova validade para "${it.productName}" (ou desmarque "Lote e validade diferente").`, 'warning');
                  return;
                }
                dispatchItems.push({
                  catalogProductId: it.catalogProductId,
                  quantity: n,
                  lotNumber: customLot || defaultLotNumber || curLot.lotNumber || '',
                  expiryDate: customExp
                });
              } else {
                dispatchItems.push({
                  catalogProductId: it.catalogProductId,
                  quantity: n,
                  lotNumber: defaultLotNumber || curLot.lotNumber || '',
                  expiryDate: defaultExpiryDate || curLot.expiryDate || ''
                });
              }
            }
          }
          if (!dispatchItems.length) {
            toast('Informe a quantidade (> 0) de pelo menos um material para enviar.', 'warning');
            return;
          }

          await withLock('batch-ward-dispatch', submitBtn, async () => {
            try {
              const res = await executeBatchWardDispatch({
                wardId: currentWardId,
                items: dispatchItems,
                defaultLotNumber,
                defaultExpiryDate,
                observation: observation || 'Envio em lote de unidades fechadas para enfermaria'
              });
              closeModal();
              toast(
                `Envio registrado: ${res.count} material(is) (${formatNum(res.totalQtySent)} unidades fechadas).`,
                'success'
              );
            } catch (err) {
              toast(err.message, 'danger');
            }
          });
        } else {
          const openedDraftMap = getOpenedDraftMap(currentWardId);
          const receivedDraftMap = getReceivedDraftMap(currentWardId);
          const edits = [];
          for (const it of items) {
            const pid = it.catalogProductId;
            const hasC = draftMap.has(pid);
            const hasO = openedDraftMap.has(pid);
            const hasR = receivedDraftMap.has(pid);
            if (!hasC && !hasO && !hasR) continue;

            const editEntry = { catalogProductId: pid };
            let anyChanged = false;

            if (hasC) {
              const rawC = String(draftMap.get(pid)).trim();
              if (!rawC) {
                toast(`Informe um valor fechado válido (>= 0) para "${it.productName}".`, 'warning');
                return;
              }
              const targetC = Number(rawC);
              if (!Number.isFinite(targetC) || targetC < 0) {
                toast(`Quantidade fechada inválida para "${it.productName}".`, 'warning');
                return;
              }
              if (Math.abs(targetC - Number(it.closedQty || 0)) > 1e-9) {
                editEntry.targetClosedQty = targetC;
                anyChanged = true;
              }
            }

            if (hasO) {
              const rawO = String(openedDraftMap.get(pid)).trim();
              if (!rawO) {
                toast(`Informe um valor aberto válido (>= 0) para "${it.productName}".`, 'warning');
                return;
              }
              const targetO = Number(rawO);
              if (!Number.isFinite(targetO) || targetO < 0) {
                toast(`Quantidade aberta inválida para "${it.productName}".`, 'warning');
                return;
              }
              if (Math.abs(targetO - Number(it.openedQty || 0)) > 1e-9) {
                editEntry.targetOpenedQty = targetO;
                anyChanged = true;
              }
            }

            if (hasR) {
              const rawR = String(receivedDraftMap.get(pid)).trim();
              const prevR =
                it.receivedQtyOverride === null || it.receivedQtyOverride === undefined
                  ? null
                  : Number(it.receivedQtyOverride);
              const targetR = rawR === '' ? null : Number(rawR);
              if (targetR !== null && (!Number.isFinite(targetR) || targetR < 0)) {
                toast(`Qntd. que recebeu inválida para "${it.productName}".`, 'warning');
                return;
              }
              if (targetR !== prevR) {
                editEntry.receivedQtyOverride = targetR;
                anyChanged = true;
              }
            }

            if (anyChanged) {
              edits.push(editEntry);
            }
          }
          if (!edits.length) {
            toast('Nenhuma quantidade foi alterada.', 'info');
            return;
          }

          await withLock('batch-ward-edit', submitBtn, async () => {
            try {
              const res = await executeBatchWardClosedEdit({
                wardId: currentWardId,
                edits,
                defaultLotNumber,
                defaultExpiryDate,
                observation: observation || 'Edição administrativa de quantidades em lote'
              });
              closeModal();
              toast(`Quantidades atualizadas para ${res.count} material(is).`, 'success');
            } catch (err) {
              toast(err.message, 'danger');
            }
          });
        }
      });

      hydrateIcons(dlg);
    }
  });
}

export function openBatchDispatchModal(defaultWardId = '') {
  return openWardBatchMatrixModal('dispatch', defaultWardId);
}

export function openBatchEditQuantitiesModal(defaultWardId = '') {
  return openWardBatchMatrixModal('edit', defaultWardId);
}

function toIsoDateLocal(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function openWardConsolidatedReportModal(defaultWardId = 'all') {
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    toast('Apenas o ADM MASTER pode gerar este relatório consolidado.', 'warning');
    return;
  }

  const today = new Date();
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const initialStart = toIsoDateLocal(firstOfMonth);
  const initialEnd = toIsoDateLocal(today);
  const initialWard = defaultWardId || 'all';

  let lastConsolidated = null;
  let lastDaily = null;
  let viewMode = 'daily'; // 'daily' | 'summary'
  let cachedMovementsKey = '';
  let cachedMovementsByWard = null;

  openModal({
    title: 'Relatório Consolidado por Enfermaria (Lista sem Repetição)',
    size: 'lg',
    bodyHtml: `
      <div class="stack-md">
        <div class="row-gap" style="flex-wrap:wrap;justify-content:space-between;align-items:center">
          <div class="tabs" style="margin:0">
            <button type="button" class="tab-btn active" data-wcr-mode="daily">Uso Diário (Dia a Dia)</button>
            <button type="button" class="tab-btn" data-wcr-mode="summary">Resumo do Período</button>
          </div>
          <label class="row-gap" style="font-size:12.5px;cursor:pointer;user-select:none">
            <input type="checkbox" id="wcr-only-consumed" />
            <span>Só itens com consumo</span>
          </label>
        </div>

        <div class="alert-strip info">
          <div style="font-size:12.5px">
            <strong>Lista completa sem repetição:</strong> cada enfermaria aparece individualmente com seus produtos cadastrados, consumo dia a dia, <strong>Dia de Pico</strong> e colunas finais de <strong>Recebida, Utilizada, Fechados, Abertos e Saldo Atual</strong>. No <strong>Excel</strong> cada enfermaria vai em uma aba separada e no <strong>PDF</strong> em páginas próprias.
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Enfermaria</label>
            <select class="select select-sm" id="wcr-ward">
              <option value="all" ${initialWard === 'all' ? 'selected' : ''}>Todas as enfermarias individuais (${s.wards.filter((w) => w.active !== false).length})</option>
              ${s.wards
                .map((w) => `<option value="${esc(w.id)}" ${initialWard === w.id ? 'selected' : ''}>${esc(w.name)}${w.code ? ` (${esc(w.code)})` : ''}</option>`)
                .join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Categoria (opcional)</label>
            <select class="select select-sm" id="wcr-cat">
              <option value="">Todas as categorias</option>
              ${s.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Data Inicial</label>
            <input type="date" class="input input-sm" id="wcr-start" value="${esc(initialStart)}" />
          </div>
          <div class="field">
            <label class="field-label">Data Final</label>
            <input type="date" class="input input-sm" id="wcr-end" value="${esc(initialEnd)}" />
          </div>
        </div>

        <div class="row-gap" style="flex-wrap:wrap;justify-content:space-between;align-items:center">
          <div class="row-gap" style="flex-wrap:wrap">
            <span class="text-muted" style="font-size:12px">Atalhos:</span>
            <button type="button" class="btn btn-secondary btn-sm" data-wcr-preset="current_month">Mês Atual</button>
            <button type="button" class="btn btn-secondary btn-sm" data-wcr-preset="prev_month">Mês Anterior</button>
            <button type="button" class="btn btn-secondary btn-sm" data-wcr-preset="last_7">Últimos 7 dias</button>
            <button type="button" class="btn btn-secondary btn-sm" data-wcr-preset="last_30">Últimos 30 dias</button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="wcr-refresh">
            <i data-lucide="refresh-cw"></i>
            <span>Atualizar Prévia</span>
          </button>
        </div>

        <div id="wcr-summary-bar" class="text-muted" style="font-size:12px"></div>
        <div id="wcr-preview" class="stack-md" style="max-height:50vh;overflow-y:auto;padding-right:4px"></div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-close-modal>Fechar</button>
      <button type="button" class="btn btn-secondary" id="wcr-export-excel">
        <i data-lucide="file-spreadsheet"></i>
        <span>Exportar Excel (Abas)</span>
      </button>
      <button type="button" class="btn btn-primary" id="wcr-export-pdf">
        <i data-lucide="file-down"></i>
        <span>Exportar PDF (Páginas)</span>
      </button>
    `,
    onMount: (dlg) => {
      const wardSel = dlg.querySelector('#wcr-ward');
      const catSel = dlg.querySelector('#wcr-cat');
      const startInp = dlg.querySelector('#wcr-start');
      const endInp = dlg.querySelector('#wcr-end');
      const onlyConsumedChk = dlg.querySelector('#wcr-only-consumed');
      const modeBtns = Array.from(dlg.querySelectorAll('[data-wcr-mode]'));
      const refreshBtn = dlg.querySelector('#wcr-refresh');
      const summaryBar = dlg.querySelector('#wcr-summary-bar');
      const previewEl = dlg.querySelector('#wcr-preview');
      const excelBtn = dlg.querySelector('#wcr-export-excel');
      const pdfBtn = dlg.querySelector('#wcr-export-pdf');

      const renderCurrentData = () => {
        const curState = getState();
        const wardId = wardSel.value || 'all';
        const categoryId = catSel.value || '';
        const startDate = startInp.value || '';
        const endDate = endInp.value || '';
        const onlyConsumed = Boolean(onlyConsumedChk.checked);

        if (!cachedMovementsByWard) return;

        if (viewMode === 'daily') {
          const daily = buildWardDailyUsageSections({
            wards: curState.wards,
            wardProductsByWard: curState.wardProductsByWard,
            movementsByWard: cachedMovementsByWard,
            filters: { wardId, categoryId, startDate, endDate, onlyConsumed }
          });
          lastDaily = daily;
          summaryBar.textContent = daily.globalSummaryText;

          if (!daily.sections.length) {
            previewEl.innerHTML = `<div class="text-muted" style="padding:24px;text-align:center">Nenhuma enfermaria encontrada.</div>`;
            return;
          }

          previewEl.innerHTML = daily.sections
            .map(
              (sec) => `
              <div class="card" style="border:1px solid var(--color-border)">
                <div class="card-header" style="flex-wrap:wrap;gap:8px">
                  <div>
                    <div class="card-title" style="font-size:14px">${esc(sec.wardName)}${sec.wardCode ? ` <span class="text-muted mono" style="font-size:12px">(${esc(sec.wardCode)})</span>` : ''}</div>
                    <div class="text-muted" style="font-size:11.5px;margin-top:2px">${esc(sec.summaryText)}</div>
                  </div>
                  <div class="row-gap">
                    ${sec.summary.globalPeakIdx >= 0 ? `<span class="badge badge-teal">Pico: ${esc(sec.summary.globalPeakLabel)}</span>` : ''}
                    <span class="badge badge-navy">${sec.summary.totalItems} item(ns)</span>
                  </div>
                </div>
                <div class="table-wrap" style="max-height:290px;overflow:auto">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th style="position:sticky;left:0;z-index:2;background:var(--color-surface);border-right:1px solid var(--color-border);white-space:nowrap">Produto</th>
                        ${daily.days
                          .map(
                            (d, dIdx) =>
                              `<th class="num" style="white-space:nowrap;text-align:center;${dIdx === sec.summary.globalPeakIdx ? 'color:var(--color-primary);font-weight:700' : ''}">${esc(d.label)}</th>`
                          )
                          .join('')}
                        <th style="white-space:nowrap;border-left:2px solid var(--color-border)">Dia de Pico</th>
                        <th class="num" style="white-space:nowrap">Qntd. Recebida</th>
                        <th class="num" style="white-space:nowrap">Qntd. Utilizada</th>
                        <th class="num" style="white-space:nowrap">Fechados</th>
                        <th class="num" style="white-space:nowrap">Abertos</th>
                        <th class="num" style="white-space:nowrap">Saldo Atual</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${
                        sec.itemRows.length === 0
                          ? `<tr><td colspan="${daily.columns.length}" class="text-muted" style="text-align:center;padding:16px">Nenhum produto encontrado para os filtros selecionados.</td></tr>`
                          : sec.itemRows
                              .map(
                                (r) => `
                            <tr>
                              <td style="position:sticky;left:0;z-index:1;background:var(--color-bg, #fff);border-right:1px solid var(--color-border);white-space:nowrap;font-weight:500">${esc(r.productLabel)}</td>
                              ${r.dayCells
                                .map((txt, dIdx) => {
                                  const isPeak = dIdx === r.peakIdx;
                                  const style = isPeak
                                    ? 'text-align:center;font-weight:700;color:var(--color-primary);background:rgba(15,118,110,0.12);white-space:nowrap'
                                    : txt === '0'
                                      ? 'text-align:center;opacity:0.45;white-space:nowrap'
                                      : 'text-align:center;font-weight:600;white-space:nowrap';
                                  return `<td class="mono" style="${style}">${esc(txt)}</td>`;
                                })
                                .join('')}
                              <td style="white-space:nowrap;border-left:2px solid var(--color-border)">
                                ${r.peakIdx >= 0 ? `<span class="badge badge-teal mono">${esc(r.peakLabel)}</span>` : '<span class="text-muted">—</span>'}
                              </td>
                              <td class="num mono" style="white-space:nowrap">${esc(r.receivedLabel)}</td>
                              <td class="num mono" style="white-space:nowrap;font-weight:700">${esc(r.usedLabel)}</td>
                              <td class="num mono" style="white-space:nowrap">${esc(r.closedLabel)}</td>
                              <td class="num mono" style="white-space:nowrap">${esc(r.openedLabel)}</td>
                              <td class="num mono" style="white-space:nowrap;font-weight:700">${esc(r.totalLabel)}</td>
                            </tr>
                          `
                              )
                              .join('')
                      }
                    </tbody>
                    ${
                      sec.itemRows.length > 0
                        ? `
                      <tfoot>
                        <tr style="background:var(--color-surface);font-weight:700;border-top:2px solid var(--color-border)">
                          <td style="position:sticky;left:0;z-index:1;background:var(--color-surface);border-right:1px solid var(--color-border);white-space:nowrap">TOTAIS DA ENFERMARIA</td>
                          ${sec.summary.dayTotals
                            .map(
                              (v, dIdx) =>
                                `<td class="mono" style="text-align:center;white-space:nowrap;${dIdx === sec.summary.globalPeakIdx ? 'color:var(--color-primary);font-weight:800' : ''}">${esc(formatNum(v))}</td>`
                            )
                            .join('')}
                          <td class="mono" style="white-space:nowrap;border-left:2px solid var(--color-border);color:var(--color-primary)">${esc(sec.summary.globalPeakLabel)}</td>
                          <td class="num mono" style="white-space:nowrap">${esc(formatNum(sec.summary.totalReceived))}</td>
                          <td class="num mono" style="white-space:nowrap">${esc(formatNum(sec.summary.totalUsed))}</td>
                          <td class="num mono" style="white-space:nowrap">${esc(formatNum(sec.summary.totalClosed))}</td>
                          <td class="num mono" style="white-space:nowrap">${esc(formatNum(sec.summary.totalOpened))}</td>
                          <td class="num mono" style="white-space:nowrap">${esc(formatNum(sec.summary.totalBalance))}</td>
                        </tr>
                      </tfoot>
                    `
                        : ''
                    }
                  </table>
                </div>
              </div>
            `
            )
            .join('');
          return;
        }

        const consolidated = buildWardConsolidatedSections({
          wards: curState.wards,
          wardProductsByWard: curState.wardProductsByWard,
          movementsByWard: cachedMovementsByWard,
          filters: { wardId, categoryId, startDate, endDate }
        });
        lastConsolidated = consolidated;
        summaryBar.textContent = consolidated.globalSummaryText;

        if (!consolidated.sections.length) {
          previewEl.innerHTML = `<div class="text-muted" style="padding:24px;text-align:center">Nenhuma enfermaria encontrada.</div>`;
          return;
        }

        previewEl.innerHTML = consolidated.sections
          .map(
            (sec) => `
            <div class="card" style="border:1px solid var(--color-border)">
              <div class="card-header" style="flex-wrap:wrap;gap:8px">
                <div>
                  <div class="card-title" style="font-size:14px">${esc(sec.wardName)}${sec.wardCode ? ` <span class="text-muted mono" style="font-size:12px">(${esc(sec.wardCode)})</span>` : ''}</div>
                  <div class="text-muted" style="font-size:11.5px;margin-top:2px">${esc(sec.summaryText)}</div>
                </div>
                <span class="badge badge-navy">${sec.summary.totalItems} item(ns)</span>
              </div>
              <div class="table-wrap" style="max-height:260px;overflow-y:auto">
                <table class="data-table">
                  <thead>
                    <tr>
                      ${consolidated.columns.map((c) => `<th>${esc(c)}</th>`).join('')}
                    </tr>
                  </thead>
                  <tbody>
                    ${
                      sec.rows.length === 0
                        ? `<tr><td colspan="${consolidated.columns.length}" class="text-muted" style="text-align:center;padding:16px">Nenhum produto cadastrado nesta enfermaria.</td></tr>`
                        : sec.rows
                            .map(
                              (r) => `
                          <tr>
                            ${r.map((cell, i) => `<td class="${i >= 3 && i <= 5 ? 'num' : ''}">${esc(cell)}</td>`).join('')}
                          </tr>
                        `
                            )
                            .join('')
                    }
                  </tbody>
                </table>
              </div>
            </div>
          `
          )
          .join('');
      };

      const loadAndRender = async (forceFetch = false) => {
        const curState = getState();
        const wardId = wardSel.value || 'all';
        const startDate = startInp.value || '';
        const endDate = endInp.value || '';

        if (startDate && endDate && startDate > endDate) {
          toast('A data inicial não pode ser maior que a data final.', 'warning');
          return;
        }

        const targetWardIds =
          wardId === 'all'
            ? curState.wards.filter((w) => w.active !== false).map((w) => w.id)
            : [wardId];
        const reqKey = `${targetWardIds.join(',')}::${startDate}::${endDate}`;

        if (!forceFetch && cachedMovementsByWard && cachedMovementsKey === reqKey) {
          renderCurrentData();
          return;
        }

        previewEl.innerHTML = `<div class="text-muted" style="padding:24px;text-align:center">Carregando movimentações do período selecionado...</div>`;
        summaryBar.textContent = '';

        try {
          cachedMovementsByWard = await fetchWardMovementsForPeriod(targetWardIds, startDate, endDate);
          cachedMovementsKey = reqKey;
          renderCurrentData();
        } catch (err) {
          console.error('Erro ao carregar relatório consolidado:', err);
          previewEl.innerHTML = `<div class="text-danger" style="padding:20px;text-align:center">Erro ao carregar dados do período: ${esc(err.message)}</div>`;
          toast(err.message || 'Erro ao carregar relatório.', 'danger');
        }
      };

      modeBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          viewMode = btn.dataset.wcrMode;
          modeBtns.forEach((b) => b.classList.toggle('active', b === btn));
          renderCurrentData();
        });
      });

      onlyConsumedChk.addEventListener('change', () => renderCurrentData());

      dlg.querySelectorAll('[data-wcr-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const now = new Date();
          const preset = btn.dataset.wcrPreset;
          if (preset === 'current_month') {
            startInp.value = toIsoDateLocal(new Date(now.getFullYear(), now.getMonth(), 1));
            endInp.value = toIsoDateLocal(now);
          } else if (preset === 'prev_month') {
            const firstPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const lastPrev = new Date(now.getFullYear(), now.getMonth(), 0);
            startInp.value = toIsoDateLocal(firstPrev);
            endInp.value = toIsoDateLocal(lastPrev);
          } else if (preset === 'last_7') {
            const d7 = new Date(now);
            d7.setDate(d7.getDate() - 6);
            startInp.value = toIsoDateLocal(d7);
            endInp.value = toIsoDateLocal(now);
          } else if (preset === 'last_30') {
            const d30 = new Date(now);
            d30.setDate(d30.getDate() - 29);
            startInp.value = toIsoDateLocal(d30);
            endInp.value = toIsoDateLocal(now);
          }
          loadAndRender(true);
        });
      });

      refreshBtn.addEventListener('click', () => loadAndRender(true));
      wardSel.addEventListener('change', () => loadAndRender(true));
      catSel.addEventListener('change', () => renderCurrentData());

      const buildFileBase = () => {
        const modeTag = viewMode === 'daily' ? 'uso-diario' : 'fechamento';
        const wTag = wardSel.value === 'all' ? 'todas-enfermarias' : wardSel.value;
        const pTag = startInp.value && endInp.value ? `${startInp.value}_a_${endInp.value}` : 'periodo';
        return `vfas-${modeTag}-${wTag}-${pTag}`;
      };

      excelBtn.addEventListener('click', async () => {
        if (!cachedMovementsByWard) await loadAndRender(true);
        if (viewMode === 'daily') {
          if (!lastDaily) renderCurrentData();
          if (!lastDaily) return;
          exportWardDailyUsageToExcel(lastDaily, buildFileBase());
          toast('Uso diário exportado em Excel (abas individuais por enfermaria).', 'success');
        } else {
          if (!lastConsolidated) renderCurrentData();
          if (!lastConsolidated) return;
          exportWardConsolidatedToExcel(lastConsolidated, buildFileBase());
          toast('Relatório exportado em Excel (abas individuais por enfermaria).', 'success');
        }
      });

      pdfBtn.addEventListener('click', async () => {
        if (!cachedMovementsByWard) await loadAndRender(true);
        if (viewMode === 'daily') {
          if (!lastDaily) renderCurrentData();
          if (!lastDaily) return;
          exportWardDailyUsageToPDF(lastDaily, buildFileBase());
          toast('Uso diário exportado em PDF (páginas individuais por enfermaria).', 'success');
        } else {
          if (!lastConsolidated) renderCurrentData();
          if (!lastConsolidated) return;
          exportWardConsolidatedToPDF(lastConsolidated, buildFileBase());
          toast('Relatório exportado em PDF (páginas individuais por enfermaria).', 'success');
        }
      });

      hydrateIcons(dlg);
      loadAndRender(true);
    }
  });
}

