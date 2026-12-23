import { computeLotExpiryStatus } from '../../services/domain.js';
import { transferStockBetweenWards } from '../../services/inventoryService.js';
import { isOpenInUseZeroMovement } from '../../services/reportService.js';
import { buildWardTodaySummary, groupWardMovementsByDate } from '../../services/wardConsumptionService.js';
import { toggleWardActive, updateWardDetails } from '../../services/wardService.js';
import { getState, setState, subscribeStore } from '../../state/store.js';
import { esc, formatDateTime, formatNum, normalizeStr } from '../../utils/format.js';
import { closeModal, hydrateIcons, openModal, toast, withLock } from '../../utils/dom.js';

export function renderWardsView(container) {
  const s = getState();
  const now = new Date();
  const thresholds = s.settings?.expiryAlertDays || [30, 60, 90];

  const cardsHtml = s.wards
    .map((ward) => {
      const wps = (s.wardProductsByWard[ward.id] || []).filter((p) => p.active && !p.archivedFromActiveList);
      const lots = (s.lotsByWard[ward.id] || []).filter((l) => Number(l.totalQty || 0) > 0);
      const movs = s.movementsByWard[ward.id] || [];
      const techs = s.technicians.filter(
        (t) => t.active && Array.isArray(t.authorizedWards) && t.authorizedWards.includes(ward.id)
      );

      const totalUnits = wps.reduce((sum, p) => sum + Number(p.totalQty || 0), 0);
      const lowStock = wps.filter((p) => Number(p.totalQty || 0) <= Number(p.minStock || 0)).length;
      const expiredLots = lots.filter((l) => computeLotExpiryStatus(l, thresholds, now).isExpired).length;

      return `
        <article class="ward-card">
          <div class="row-between">
            <div>
              <div class="row-gap">
                <span class="badge badge-navy">${esc(ward.code)}</span>
                <span class="badge ${ward.active ? 'badge-success' : 'badge-danger'}">${ward.active ? 'Ativa' : 'Desativada'}</span>
              </div>
              <h3 style="font-size:16px;margin-top:6px">${esc(ward.name)}</h3>
              <div class="text-muted" style="font-size:12px">${esc(ward.identification || 'Setor hospitalar')}</div>
            </div>
            <div class="row-gap">
              <button type="button" class="btn btn-secondary btn-sm" data-edit-ward="${esc(ward.id)}" title="Editar enfermaria">
                <i data-lucide="pencil"></i>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" data-toggle-ward="${esc(ward.id)}" title="${ward.active ? 'Desativar' : 'Ativar'}">
                <i data-lucide="${ward.active ? 'power-off' : 'power'}"></i>
              </button>
            </div>
          </div>

          <div class="ward-card-metrics">
            <div class="ward-metric-item">
              <span class="ward-metric-label">Produtos</span>
              <span class="ward-metric-val">${formatNum(wps.length)}</span>
            </div>
            <div class="ward-metric-item">
              <span class="ward-metric-label">Total Estoque</span>
              <span class="ward-metric-val">${formatNum(totalUnits)}</span>
            </div>
            <div class="ward-metric-item">
              <span class="ward-metric-label">Estoque Baixo</span>
              <span class="ward-metric-val ${lowStock > 0 ? 'text-warning' : ''}">${formatNum(lowStock)}</span>
            </div>
            <div class="ward-metric-item">
              <span class="ward-metric-label">Vencidos</span>
              <span class="ward-metric-val ${expiredLots > 0 ? 'text-danger' : ''}">${formatNum(expiredLots)}</span>
            </div>
          </div>

          <div class="stack-sm" style="font-size:12.5px">
            <div class="row-between">
              <span class="text-muted">Plantão atual:</span>
              <strong>${ward.activeShiftId
          ? `<span class="badge badge-teal">${esc(ward.activeShiftSummary?.shiftName || 'Em andamento')}</span>`
          : '<span class="text-muted">Nenhum plantão aberto</span>'
        }</strong>
            </div>
            <div class="row-between">
              <span class="text-muted">Técnicas vinculadas:</span>
              <strong>${techs.length} profissional(is)</strong>
            </div>
            <div class="row-between">
              <span class="text-muted">Movimentações recentes:</span>
              <strong>${movs.length} registro(s)</strong>
            </div>
          </div>

          <div class="row-gap" style="padding-top:6px;border-top:1px solid var(--color-border)">
            <button type="button" class="btn btn-primary btn-sm" data-open-ward-detail="${esc(ward.id)}">
              <i data-lucide="folder-open"></i>
              <span>Detalhes e Consumo</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-open-ward-list="${esc(ward.id)}">
              <i data-lucide="clipboard-list"></i>
              <span>Lista</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-transfer-ward="${esc(ward.id)}">
              <i data-lucide="arrow-right-left"></i>
              <span>Transferir</span>
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>Gerenciamento das 7 Enfermarias</h2>
          <p>Controle setorial independente: inventário, consumo, profissionais, transferências e histórico de cada unidade.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-teal" id="btn-global-transfer">
            <i data-lucide="arrow-left-right"></i>
            <span>Transferir Entre Enfermarias</span>
          </button>
        </div>
      </div>

      <section class="grid grid-2">
        ${cardsHtml || '<div class="card card-body text-muted">Nenhuma enfermaria encontrada.</div>'}
      </section>
    </div>
  `;

  container.querySelectorAll('[data-edit-ward]').forEach((btn) => {
    btn.addEventListener('click', () => openEditWardModal(btn.dataset.editWard));
  });

  container.querySelectorAll('[data-toggle-ward]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ward = s.wards.find((w) => w.id === btn.dataset.toggleWard);
      if (!ward) return;
      await withLock(`toggle-ward-${ward.id}`, btn, async () => {
        try {
          await toggleWardActive(ward.id, !ward.active);
          toast(`${ward.name} ${!ward.active ? 'ativada' : 'desativada'}.`, 'success');
        } catch (err) {
          toast(err.message, 'danger');
        }
      });
    });
  });

  container.querySelectorAll('[data-open-ward-list]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setState({ route: 'ward_lists', selectedWardIdForView: btn.dataset.openWardList });
    });
  });

  container.querySelectorAll('[data-open-ward-detail]').forEach((btn) => {
    btn.addEventListener('click', () => openWardDetailModal(btn.dataset.openWardDetail));
  });

  container.querySelectorAll('[data-transfer-ward]').forEach((btn) => {
    btn.addEventListener('click', () => openTransferModal(btn.dataset.transferWard));
  });

  container.querySelector('#btn-global-transfer')?.addEventListener('click', () => openTransferModal(s.wards[0]?.id));
}

function openEditWardModal(wardId) {
  const ward = getState().wards.find((w) => w.id === wardId);
  if (!ward) return;

  openModal({
    title: `Editar Setor — ${ward.code}`,
    bodyHtml: `
      <form id="edit-ward-form" class="stack-md">
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Sigla / Identificador Curto *</label>
            <input class="input" name="code" maxlength="20" value="${esc(ward.code)}" required />
          </div>
          <div class="field">
            <label class="field-label">Nome da Unidade / Enfermaria *</label>
            <input class="input" name="name" value="${esc(ward.name)}" required />
          </div>
        </div>
        <div class="field">
          <label class="field-label">Identificação / Ala / Paciente</label>
          <input class="input" name="identification" value="${esc(ward.identification || '')}" />
        </div>
        <div class="field">
          <label class="field-label">Descrição Operacional</label>
          <textarea class="textarea" name="description">${esc(ward.description || '')}</textarea>
        </div>
        <label class="checkbox-row">
          <input type="checkbox" name="active" ${ward.active ? 'checked' : ''} />
          <span>Setor ativo para movimentações</span>
        </label>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="save-ward-btn">Salvar Alterações</button>
    `,
    onMount: (dlg) => {
      const form = dlg.querySelector('#edit-ward-form');
      const saveBtn = dlg.querySelector('#save-ward-btn');
      saveBtn.addEventListener('click', async () => {
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        await withLock('save-ward', saveBtn, async () => {
          try {
            await updateWardDetails(wardId, {
              code: fd.get('code'),
              name: fd.get('name'),
              identification: fd.get('identification'),
              description: fd.get('description'),
              active: fd.get('active') === 'on'
            });
            closeModal();
            toast('Unidade atualizada com sucesso.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}

export function openTransferModal(defaultSourceId = 'enf-01') {
  const s = getState();
  const activeWards = s.wards.filter((w) => w.active);

  openModal({
    title: 'Transferência de Produtos Entre Enfermarias',
    bodyHtml: `
      <form id="transfer-form" class="stack-md">
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Enfermaria de Origem</label>
            <select class="select" name="sourceWardId" id="trf-src">
              ${activeWards.map((w) => `<option value="${esc(w.id)}" ${w.id === defaultSourceId ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Enfermaria de Destino</label>
            <select class="select" name="targetWardId" id="trf-dst">
              ${activeWards.map((w) => `<option value="${esc(w.id)}" ${w.id !== defaultSourceId ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field-label">Produto (com saldo fechado na origem)</label>
          <select class="select" name="catalogProductId" id="trf-prod" required></select>
        </div>
        <div class="field">
          <label class="field-label">Lote de Origem</label>
          <select class="select" name="sourceLotId" id="trf-lot" required></select>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Quantidade a Transferir</label>
            <input class="input" type="number" step="0.01" min="0.01" name="quantity" required />
          </div>
          <div class="field">
            <label class="field-label">Observação / Justificativa</label>
            <input class="input" name="observation" placeholder="Ex: Remanejamento emergencial de turno" />
          </div>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="confirm-trf-btn">Confirmar Transferência</button>
    `,
    onMount: (dlg) => {
      const srcSel = dlg.querySelector('#trf-src');
      const prodSel = dlg.querySelector('#trf-prod');
      const lotSel = dlg.querySelector('#trf-lot');
      const confirmBtn = dlg.querySelector('#confirm-trf-btn');

      const refreshLots = () => {
        const srcId = srcSel.value;
        const prodId = prodSel.value;
        const lots = (s.lotsByWard[srcId] || []).filter(
          (l) => l.catalogProductId === prodId && Number(l.closedQty || 0) > 0 && !computeLotExpiryStatus(l).isExpired
        );
        lotSel.innerHTML = lots.length
          ? lots
            .map(
              (l) =>
                `<option value="${esc(l.id)}">Lote ${esc(l.lotNumber)} — Fechado: ${formatNum(l.closedQty)} ${esc(l.unit)} ${l.expiryDate ? `(Val: ${l.expiryDate})` : ''}</option>`
            )
            .join('')
          : '<option value="">Nenhum lote válido com saldo fechado</option>';
      };

      const refreshProducts = () => {
        const srcId = srcSel.value;
        const wps = (s.wardProductsByWard[srcId] || []).filter(
          (p) => p.active && !p.archivedFromActiveList && Number(p.closedQty || 0) > 0
        );
        prodSel.innerHTML = wps.length
          ? wps
            .map(
              (p) =>
                `<option value="${esc(p.catalogProductId)}">${esc(p.productName)} (Fechado: ${formatNum(p.closedQty)} ${esc(p.unit)})</option>`
            )
            .join('')
          : '<option value="">Sem produtos com saldo fechado</option>';
        refreshLots();
      };

      srcSel.addEventListener('change', refreshProducts);
      prodSel.addEventListener('change', refreshLots);
      refreshProducts();

      confirmBtn.addEventListener('click', async () => {
        const form = dlg.querySelector('#transfer-form');
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        await withLock('transfer-stock', confirmBtn, async () => {
          try {
            await transferStockBetweenWards({
              sourceWardId: fd.get('sourceWardId'),
              targetWardId: fd.get('targetWardId'),
              catalogProductId: fd.get('catalogProductId'),
              sourceLotId: fd.get('sourceLotId'),
              quantity: Number(fd.get('quantity')),
              observation: fd.get('observation')
            });
            closeModal();
            toast('Transferência entre enfermarias concluída com sucesso.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}

function openWardDetailModal(wardId) {
  const readSlice = (s = getState()) => {
    const ward = s.wards.find((w) => w.id === wardId);
    const wps = (s.wardProductsByWard[wardId] || []).filter((p) => !p.archivedFromActiveList);
    const movs = s.movementsByWard[wardId] || [];
    const techs = s.technicians.filter((t) => Array.isArray(t.authorizedWards) && t.authorizedWards.includes(wardId));
    const audits = s.auditLogs.filter((a) => a.wardId === wardId).slice(0, 60);
    return {
      ward,
      wps,
      movs,
      techs,
      audits,
      realtimeConnected: s.realtimeConnected
    };
  };

  let current = readSlice();
  if (!current.ward) return;

  let activeTab = 'movs';
  let movMode = 'consumo';
  let startDate = '';
  let endDate = '';
  let searchTerm = '';
  let invSearch = '';

  const renderLiveBarAndTabs = (dlg, slice) => {
    const titleEl = dlg.querySelector('.modal-title');
    if (titleEl && slice.ward) {
      titleEl.textContent = `${slice.ward.code} — ${slice.ward.name}`;
    }

    const todaySummary = buildWardTodaySummary(slice.movs);
    const liveBar = dlg.querySelector('#ward-detail-live-bar');
    if (liveBar) {
      liveBar.innerHTML = `
        <div class="row-gap">
          <span class="realtime-pill ${slice.realtimeConnected ? '' : 'offline'}">
            <span class="realtime-dot"></span>
            <span>${slice.realtimeConnected ? 'Tempo real ativo' : 'Sincronizando...'}</span>
          </span>
          <span class="text-muted">${esc(todaySummary.summaryText)}</span>
        </div>
        <span class="text-muted" style="font-size:12px">Últimos ${slice.movs.length} registro(s) sincronizados</span>
      `;
    }

    const consumoCount = slice.movs.filter((m) => m.type === 'consumo' && !m.isReversed).length;
    const counts = {
      movs: `Consumo por Data (${consumoCount})`,
      inv: `Inventário (${slice.wps.length})`,
      techs: `Profissionais (${slice.techs.length})`,
      hist: `Histórico / Auditoria (${slice.audits.length})`
    };
    dlg.querySelectorAll('[data-tab]').forEach((btn) => {
      const key = btn.dataset.tab;
      if (counts[key]) btn.textContent = counts[key];
      btn.classList.toggle('active', key === activeTab);
    });
  };

  const renderMovsResults = (dlg, slice) => {
    const resultsEl = dlg.querySelector('#ward-consumption-results');
    if (!resultsEl) return;

    const { days, totals } = groupWardMovementsByDate(slice.movs, {
      mode: movMode,
      startDate,
      endDate,
      search: searchTerm
    });

    const daysHtml = days.length === 0
      ? `
        <div class="empty-state">
          <i data-lucide="calendar-x"></i>
          <div class="empty-state-title">Nenhum registro encontrado para os filtros atuais</div>
          <div class="empty-state-desc">
            ${movMode === 'consumo'
        ? 'Ainda não há consumos registrados neste filtro. Assim que houver uso no plantão, ele aparecerá aqui em tempo real.'
        : 'Sem movimentações para este período ou busca.'}
          </div>
        </div>
      `
      : days
        .map((day) => {
          const badgeClass =
            day.relativeBadge === 'Hoje'
              ? 'badge-success'
              : day.relativeBadge === 'Ontem'
                ? 'badge-teal'
                : 'badge-neutral';

          const chipsHtml = day.consumedByProduct.length > 0
            ? day.consumedByProduct
              .map(
                (p) => `
                  <span class="used-item-chip" title="${esc(p.internalCode || '')}">
                    <span>${esc(p.productName)}</span>
                    <strong>${formatNum(p.quantity)} ${esc(p.unit)}</strong>
                    ${p.operationsCount > 1 ? `<span class="text-muted" style="font-size:11px">(${p.operationsCount}x)</span>` : ''}
                  </span>`
              )
              .join('')
            : '<span class="text-muted" style="font-size:12px">Nenhum consumo líquido nesta data (apenas outras movimentações ou lançamentos estornados).</span>';

          const rowsHtml = day.movements
            .map((m) => {
              const obsParts = [];
              if (m.observation) obsParts.push(m.observation);
              if (m.isReversed) obsParts.push(`ESTORNADO${m.reversedBy ? ` por ${m.reversedBy}` : ''}`);
              else if (m.pendingSync) obsParts.push('Salvando...');
              const obsText = obsParts.join(' • ') || '—';

              return `
                <tr class="${m.isReversed ? 'mov-reversed-row' : ''}">
                  <td class="mono">${esc(m.timeLabel)}</td>
                  <td>
                    <span class="badge ${esc(m.badgeClass)}">${esc(m.typeLabel)}</span>
                    ${m.stateBadge && m.stateBadge !== '—' && m.stateBadge !== 'Padrão' ? `<div class="text-muted" style="font-size:11px;margin-top:2px">${esc(m.stateBadge)}</div>` : ''}
                  </td>
                  <td>
                    <strong class="${m.isReversed ? 'mov-reversed-text' : ''}">${esc(m.productName)}</strong>
                    ${m.internalCode ? `<div class="text-muted" style="font-size:11px">${esc(m.internalCode)}</div>` : ''}
                  </td>
                  <td>
                    <div>${esc(m.lotNumber)}</div>
                    ${m.expiryDateLabel ? `<div class="text-muted" style="font-size:11px">Val: ${esc(m.expiryDateLabel)}</div>` : ''}
                  </td>
                  <td class="num ${m.isReversed ? 'mov-reversed-text' : ''}">${isOpenInUseZeroMovement(m) ? '<span class="badge badge-teal">Em uso (aberto)</span>' : `<strong>${formatNum(m.quantity)} ${esc(m.unit)}</strong>`}</td>
                  <td class="mono">${formatNum(m.previousTotal)} → ${formatNum(m.newTotal)}</td>
                  <td>
                    <div>${esc(m.technicianName)}</div>
                    ${m.shiftLabel ? `<div class="text-muted" style="font-size:11px">${esc(m.shiftLabel)}</div>` : ''}
                  </td>
                  <td style="font-size:12px">${esc(obsText)}</td>
                </tr>`;
            })
            .join('');

          return `
            <article class="consumption-day-card">
              <div class="consumption-day-header">
                <div class="consumption-day-title">
                  <i data-lucide="calendar"></i>
                  <span>${esc(day.dateLabel)}</span>
                  <span class="badge ${badgeClass}">${esc(day.relativeBadge)}</span>
                </div>
                <div class="consumption-day-metrics">
                  <span class="badge badge-teal">Usado no dia: ${formatNum(day.totalConsumedQty)} unid.</span>
                  ${movMode === 'all' && day.totalEntriesQty > 0 ? `<span class="badge badge-success">Entradas: +${formatNum(day.totalEntriesQty)}</span>` : ''}
                  ${movMode === 'all' && day.totalOtherOutQty > 0 ? `<span class="badge badge-warning">Outras saídas: ${formatNum(day.totalOtherOutQty)}</span>` : ''}
                  ${day.totalReversedConsumedQty > 0 ? `<span class="badge badge-neutral">Estornado: ${formatNum(day.totalReversedConsumedQty)}</span>` : ''}
                  <span class="badge badge-neutral">${day.totalRecords} reg.</span>
                </div>
              </div>

              <div class="used-items-strip">
                <div class="used-items-strip-title">O que foi usado nesta data (${day.consumedByProduct.length} item(ns)):</div>
                <div class="used-items-chips">${chipsHtml}</div>
              </div>

              <div class="table-wrap" style="border:none;border-radius:0">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Hora</th>
                      <th>Operação</th>
                      <th>Produto</th>
                      <th>Lote / Validade</th>
                      <th class="num">Qtd</th>
                      <th>Saldo</th>
                      <th>Responsável / Plantão</th>
                      <th>Obs.</th>
                    </tr>
                  </thead>
                  <tbody>${rowsHtml}</tbody>
                </table>
              </div>
            </article>
          `;
        })
        .join('');

    resultsEl.innerHTML = `
      <div class="consumption-kpi-strip">
        <div class="consumption-kpi-box">
          <div class="consumption-kpi-box-label">Dias com registro</div>
          <div class="consumption-kpi-box-val">${formatNum(totals.daysCount)}</div>
        </div>
        <div class="consumption-kpi-box">
          <div class="consumption-kpi-box-label">Total consumido (unid.)</div>
          <div class="consumption-kpi-box-val">${formatNum(totals.totalConsumedQty)}</div>
        </div>
        <div class="consumption-kpi-box">
          <div class="consumption-kpi-box-label">Itens distintos usados</div>
          <div class="consumption-kpi-box-val">${formatNum(totals.uniqueProductsUsedCount)}</div>
        </div>
        <div class="consumption-kpi-box">
          <div class="consumption-kpi-box-label">Lançamentos exibidos</div>
          <div class="consumption-kpi-box-val">${formatNum(totals.recordsCount)}</div>
        </div>
      </div>
      <div class="stack-md">${daysHtml}</div>
    `;
    hydrateIcons(resultsEl);
  };

  const renderInvTable = (dlg, slice) => {
    const wrapEl = dlg.querySelector('#ward-inv-table-wrap');
    if (!wrapEl) return;
    const q = normalizeStr(invSearch);
    const filteredWps = q
      ? slice.wps.filter((p) => normalizeStr(`${p.productName} ${p.internalCode} ${p.categoryName}`).includes(q))
      : slice.wps;

    wrapEl.innerHTML = `
      <table class="data-table">
        <thead><tr><th>Produto</th><th>Unid.</th><th class="num">Fechadas</th><th class="num">Abertas</th><th class="num">Total</th><th class="num">Mínimo</th></tr></thead>
        <tbody>
          ${filteredWps.length === 0
        ? '<tr><td colspan="6" class="text-muted" style="text-align:center">Sem itens encontrados nesta enfermaria.</td></tr>'
        : filteredWps
          .map(
            (p) => `
              <tr>
                <td><strong>${esc(p.productName)}</strong><div class="text-muted" style="font-size:11.5px">${esc(p.internalCode)}</div></td>
                <td>${esc(p.unit)}</td>
                <td class="num">${formatNum(p.closedQty)}</td>
                <td class="num">${formatNum(p.openedQty)}</td>
                <td class="num"><strong>${formatNum(p.totalQty)}</strong></td>
                <td class="num">${formatNum(p.minStock)}</td>
              </tr>`
          )
          .join('')
      }
        </tbody>
      </table>
    `;
  };

  const renderTabBody = (dlg, slice) => {
    const body = dlg.querySelector('#ward-detail-body');
    if (!body) return;

    if (activeTab === 'movs') {
      const hasFilters = Boolean(startDate || endDate || searchTerm || movMode !== 'consumo');
      body.innerHTML = `
        <div class="toolbar" id="ward-mov-toolbar">
          <div class="toolbar-filters">
            <select class="select select-sm" id="ward-mov-mode" style="width:auto;min-width:215px">
              <option value="consumo" ${movMode === 'consumo' ? 'selected' : ''}>Somente o que foi usado (Consumo)</option>
              <option value="all" ${movMode === 'all' ? 'selected' : ''}>Todas as movimentações</option>
            </select>
            <input type="date" class="input input-sm" id="ward-mov-start" value="${esc(startDate)}" title="Data inicial" style="width:auto" />
            <input type="date" class="input input-sm" id="ward-mov-end" value="${esc(endDate)}" title="Data final" style="width:auto" />
            <div class="search-input-wrap" style="min-width:190px">
              <i data-lucide="search"></i>
              <input type="text" class="input input-sm" id="ward-mov-search" value="${esc(searchTerm)}" placeholder="Buscar produto, lote ou técnica..." />
            </div>
            ${hasFilters ? '<button type="button" class="btn btn-secondary btn-sm" id="ward-mov-clear">Limpar</button>' : ''}
          </div>
        </div>
        <div id="ward-consumption-results"></div>
      `;
      hydrateIcons(body);

      body.querySelector('#ward-mov-mode')?.addEventListener('change', (e) => {
        movMode = e.target.value;
        renderTabBody(dlg, current);
      });
      body.querySelector('#ward-mov-start')?.addEventListener('change', (e) => {
        startDate = e.target.value;
        renderTabBody(dlg, current);
      });
      body.querySelector('#ward-mov-end')?.addEventListener('change', (e) => {
        endDate = e.target.value;
        renderTabBody(dlg, current);
      });
      body.querySelector('#ward-mov-search')?.addEventListener('input', (e) => {
        searchTerm = e.target.value;
        renderMovsResults(dlg, current);
      });
      body.querySelector('#ward-mov-clear')?.addEventListener('click', () => {
        movMode = 'consumo';
        startDate = '';
        endDate = '';
        searchTerm = '';
        renderTabBody(dlg, current);
      });

      renderMovsResults(dlg, slice);
      return;
    }

    if (activeTab === 'inv') {
      body.innerHTML = `
        <div class="toolbar">
          <div class="search-input-wrap">
            <i data-lucide="search"></i>
            <input type="text" class="input input-sm" id="ward-inv-search" value="${esc(invSearch)}" placeholder="Filtrar item no inventário..." />
          </div>
        </div>
        <div class="table-wrap" id="ward-inv-table-wrap"></div>
      `;
      hydrateIcons(body);
      body.querySelector('#ward-inv-search')?.addEventListener('input', (e) => {
        invSearch = e.target.value;
        renderInvTable(dlg, current);
      });
      renderInvTable(dlg, slice);
      return;
    }

    if (activeTab === 'techs') {
      body.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Profissional</th><th>Identificação</th><th>Status</th></tr></thead>
            <tbody>
              ${slice.techs.length === 0
          ? '<tr><td colspan="3" class="text-muted" style="text-align:center">Nenhuma técnica vinculada a este setor.</td></tr>'
          : slice.techs
            .map(
              (t) => `
                  <tr>
                    <td><strong>${esc(t.fullName)}</strong></td>
                    <td>${esc(t.professionalId || '—')}</td>
                    <td><span class="badge ${t.active ? 'badge-success' : 'badge-danger'}">${t.active ? 'Ativa' : 'Inativa'}</span></td>
                  </tr>`
            )
            .join('')
        }
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    body.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Data/Hora</th><th>Operação</th><th>Produto</th><th>Usuário / Técnica</th><th>Detalhes</th></tr></thead>
          <tbody>
            ${slice.audits.length === 0
        ? '<tr><td colspan="5" class="text-muted" style="text-align:center">Nenhum histórico de auditoria para este setor.</td></tr>'
        : slice.audits
          .map(
            (a) => `
                <tr>
                  <td class="mono">${esc(formatDateTime(a.createdAt))}</td>
                  <td><span class="badge badge-navy">${esc(a.operationType)}</span></td>
                  <td>${esc(a.productName || '—')}</td>
                  <td>${esc(a.technicianName)}</td>
                  <td style="font-size:12px">${esc(a.details)}</td>
                </tr>`
          )
          .join('')
      }
          </tbody>
        </table>
      </div>
    `;
  };

  openModal({
    title: `${current.ward.code} — ${current.ward.name}`,
    size: 'xl',
    bodyHtml: `
      <div class="ward-detail-live-bar" id="ward-detail-live-bar"></div>
      <div class="tabs" id="ward-detail-tabs">
        <button type="button" class="tab-btn active" data-tab="movs">Consumo por Data</button>
        <button type="button" class="tab-btn" data-tab="inv">Inventário (${current.wps.length})</button>
        <button type="button" class="tab-btn" data-tab="techs">Profissionais (${current.techs.length})</button>
        <button type="button" class="tab-btn" data-tab="hist">Histórico / Auditoria (${current.audits.length})</button>
      </div>
      <div id="ward-detail-body"></div>
    `,
    footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Fechar</button>`,
    onMount: (dlg) => {
      renderLiveBarAndTabs(dlg, current);
      renderTabBody(dlg, current);

      dlg.querySelectorAll('[data-tab]').forEach((b) => {
        b.addEventListener('click', () => {
          activeTab = b.dataset.tab;
          renderLiveBarAndTabs(dlg, current);
          renderTabBody(dlg, current);
        });
      });

      const hasArrayChanged = (a, b) => a.length !== b.length || a.some((item, idx) => item !== b[idx]);

      const unsub = subscribeStore((nextState) => {
        if (!dlg.isConnected) return;
        const next = readSlice(nextState);
        if (!next.ward) return;

        const changed =
          next.ward !== current.ward ||
          next.movs !== current.movs ||
          next.realtimeConnected !== current.realtimeConnected ||
          hasArrayChanged(next.wps, current.wps) ||
          hasArrayChanged(next.techs, current.techs) ||
          hasArrayChanged(next.audits, current.audits);

        if (!changed) return;

        current = next;
        renderLiveBarAndTabs(dlg, current);

        if (activeTab === 'movs') {
          renderMovsResults(dlg, current);
        } else if (activeTab === 'inv') {
          renderInvTable(dlg, current);
        } else {
          renderTabBody(dlg, current);
        }
      });

      return unsub;
    }
  });
}

