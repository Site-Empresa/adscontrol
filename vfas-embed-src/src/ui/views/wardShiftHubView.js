import { isProductIssueAlert } from '../../services/alertService.js';
import { computeLotExpiryStatus, computeShiftSummary, selectQuickConsumeLots, SHIFT_TYPES, WARD_SHIFT_REGIME } from '../../services/domain.js';
import { executeStockMovement } from '../../services/inventoryService.js';
import { formatMovementStateBadge, isOpenInUseZeroMovement } from '../../services/reportService.js';
import { closeWardShift, openWardShift } from '../../services/shiftService.js';
import { getState, setState } from '../../state/store.js';
import { esc, formatDate, formatDateTime, formatNum } from '../../utils/format.js';
import { closeModal, hydrateIcons, openModal, toast, withLock } from '../../utils/dom.js';
import { openTechnicianPinModal } from '../pinModal.js';
import {
  getAuthorizedActiveTechnicians,
  openTechnicianSelectorModal,
  renderTechSelectionCards
} from '../techSelectorModal.js';

export function buildWhoIsOnShiftSectionHtml({ activeSession, activeTechs, techniciansLoaded }) {
  if (activeSession) return '';

  const techCardBodyHtml = !techniciansLoaded && activeTechs.length === 0
    ? '<div class="empty-state"><div class="empty-state-title">Carregando equipe autorizada...</div><div class="empty-state-desc">Buscando profissionais vinculadas a esta unidade.</div></div>'
    : activeTechs.length === 0
      ? '<div class="empty-state"><div class="empty-state-title">Nenhuma técnica vinculada a esta enfermaria</div><div class="empty-state-desc">Solicite ao ADM MASTER o vínculo das profissionais autorizadas.</div></div>'
      : renderTechSelectionCards(activeTechs, null, 'data-auth-tech');

  return `
      <!-- ÁREA OBRIGATÓRIA: QUEM ESTÁ NO PLANTÃO? -->
      <section class="card" id="who-is-on-shift-card">
        <div class="card-header">
          <div>
            <div class="card-title"><i data-lucide="user-check" style="width:16px;height:16px"></i>QUEM ESTÁ NO PLANTÃO?</div>
            <div class="card-subtitle">Toque no ícone/perfil da técnica que está assumindo o plantão e informe seu PIN individual de 4 dígitos.</div>
          </div>
          <span class="badge badge-warning">Nenhuma profissional autenticada</span>
        </div>
        <div class="card-body">
          ${techCardBodyHtml}
        </div>
      </section>
  `;
}

export function renderWardShiftHubView(container) {
  const s = getState();
  const wardId = s.profile?.wardId;
  const ward = s.wards.find((w) => w.id === wardId);
  const wps = (s.wardProductsByWard[wardId] || [])
    .filter((p) => p.active && !p.archivedFromActiveList)
    .slice()
    .sort((a, b) => (a.productName || '').localeCompare(b.productName || '', 'pt-BR'));
  const lots = s.lotsByWard[wardId] || [];
  const shifts = s.shiftsByWard[wardId] || [];
  const currentShift = shifts.find((sh) => sh.id === ward?.activeShiftId || sh.status === 'open') || null;
  const activeTechs = getAuthorizedActiveTechnicians(s, wardId);
  const wardMovs = s.movementsByWard[wardId] || [];
  const shiftMovs = currentShift ? wardMovs.filter((m) => m.shiftId === currentShift.id) : [];
  const activeSession = s.activeTechnician;

  const totalUnits = wps.reduce((sum, p) => sum + Number(p.totalQty || 0), 0);
  const lowCount = wps.filter((p) => Number(p.totalQty || 0) <= Number(p.minStock || 0)).length;
  const unackAlerts = s.alerts.filter((a) => !a.acknowledged && isProductIssueAlert(a)).length;

  const kpisSectionHtml = `
      <section class="grid grid-kpi-4">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Produtos na Lista</span><span class="kpi-icon navy"><i data-lucide="clipboard-list" style="width:15px;height:15px"></i></span></div>
          <div class="kpi-value">${formatNum(wps.length)}</div>
          <div class="kpi-foot">Itens ativos nesta enfermaria</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Unidades em Estoque</span><span class="kpi-icon teal"><i data-lucide="boxes" style="width:15px;height:15px"></i></span></div>
          <div class="kpi-value">${formatNum(totalUnits)}</div>
          <div class="kpi-foot">${lowCount} item(ns) abaixo ou igual ao mínimo</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Plantão Atual</span><span class="kpi-icon ${currentShift ? 'success' : 'warning'}"><i data-lucide="clock-3" style="width:15px;height:15px"></i></span></div>
          <div class="kpi-value" style="font-size:17px">${esc(currentShift ? currentShift.shiftType : 'Não iniciado')}</div>
          <div class="kpi-foot">${currentShift ? `${shiftMovs.length} operação(ões) neste turno` : 'Inicie o plantão após autenticar PIN'}</div>
        </div>
        <div class="kpi-card clickable" data-hub-nav="alerts">
          <div class="kpi-top"><span class="kpi-label">Alertas do Setor</span><span class="kpi-icon ${unackAlerts > 0 ? 'danger' : 'success'}"><i data-lucide="bell-ring" style="width:15px;height:15px"></i></span></div>
          <div class="kpi-value">${formatNum(unackAlerts)}</div>
          <div class="kpi-foot">Em falta ou fora da validade</div>
        </div>
      </section>
  `;

  const whoIsOnShiftHtml = buildWhoIsOnShiftSectionHtml({
    activeSession,
    activeTechs,
    techniciansLoaded: s.techniciansLoaded
  });

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>${esc(ward?.name || 'Enfermaria')} — Painel do Plantão</h2>
          <p>${esc(ward?.identification || '')} • Estoque exclusivo da unidade com rastreabilidade por responsável.</p>
        </div>
        <div class="page-actions">
          ${activeSession
      ? `
            <button type="button" class="btn btn-secondary" id="btn-hub-switch-tech">
              <i data-lucide="user-round-cog"></i>
              <span>Trocar Responsável</span>
            </button>
          `
      : `
            <button type="button" class="btn btn-primary" id="btn-hub-select-tech">
              <i data-lucide="user-check"></i>
              <span>Escolher Técnica</span>
            </button>
          `
    }
          ${currentShift
      ? `
            <button type="button" class="btn btn-danger" id="btn-close-shift">
              <i data-lucide="lock"></i>
              <span>Fechar Plantão</span>
            </button>
          `
      : `
            <button type="button" class="btn btn-teal" id="btn-open-shift">
              <i data-lucide="play"></i>
              <span>Abrir Plantão</span>
            </button>
          `
    }
        </div>
      </div>

      ${whoIsOnShiftHtml}
      ${kpisSectionHtml}

      <!-- REGISTRO RÁPIDO DE CONSUMO POR PLANTÃO -->
      <section class="grid grid-asymmetric">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title"><i data-lucide="syringe" style="width:16px;height:16px"></i>Registro Rápido de Consumo no Plantão</div>
              <div class="card-subtitle">Baixa em tempo real no estoque com validação de lote, validade e proteção contra saldo negativo.</div>
            </div>
          </div>
          <div class="card-body">
            ${!activeSession
      ? `
              <div class="banner banner-warning">
                <div>
                  <strong>Autenticação individual necessária:</strong> selecione sua foto acima em <em>"QUEM ESTÁ NO PLANTÃO?"</em> e digite seu PIN de 4 dígitos para liberar o registro de consumo.
                </div>
              </div>
            `
      : `
              <form id="quick-consume-form" class="stack-md">
                <div class="form-grid-2">
                  <div class="field">
                    <label class="field-label">Produto *</label>
                    <select class="select" name="catalogProductId" id="qc-prod" required>
                      ${wps.length === 0
        ? '<option value="">Sem produtos disponíveis</option>'
        : wps
          .map(
            (p) =>
              `<option value="${esc(p.catalogProductId)}">${esc(p.productName)} (Fech: ${formatNum(p.closedQty)} | Ab: ${formatNum(p.openedQty)} ${esc(p.unit)})</option>`
          )
          .join('')
      }
                    </select>
                  </div>
                  <div class="field">
                    <label class="field-label">Lote (apenas lotes válidos) *</label>
                    <select class="select" name="lotId" id="qc-lot" required></select>
                    <span class="field-hint" id="qc-lot-hint"></span>
                  </div>
                </div>

                <div id="qc-open-box" style="display:none;padding:10px 12px;border:1px solid var(--color-teal, #0d9488);border-radius:var(--radius-md);background:var(--color-surface-subtle)">
                  <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
                    <div id="qc-open-box-info" style="font-size:12.5px;color:var(--color-navy-deep)"></div>
                    <label id="qc-open-finished-wrap" class="checkbox-row" style="margin:0;font-weight:600;color:var(--color-danger, #b91c1c);cursor:pointer">
                      <input type="checkbox" id="qc-open-finished" name="openFinished" />
                      <span>Finalizado (pote/frasco acabou)</span>
                    </label>
                  </div>
                </div>

                <div class="form-grid-3">
                  <div class="field">
                    <label class="field-label">Ação *</label>
                    <select class="select" name="stateAction" id="qc-action">
                      <option value="auto_out">Consumo (padrão)</option>
                      <option value="opened_out">Usar unidade já aberta (pode pôr 0)</option>
                      <option value="closed_out">Consumir de unidade fechada</option>
                    </select>
                  </div>
                  <div class="field">
                    <label class="field-label">Quantidade Utilizada *</label>
                    <input class="input" type="number" step="0.01" min="0.01" name="quantity" id="qc-qty" value="1" required />
                    <span class="field-hint" id="qc-qty-hint"></span>
                  </div>
                  <div class="field">
                    <label class="field-label">Observação</label>
                    <input class="input" name="observation" placeholder="Opcional (sem dados de paciente)" />
                  </div>
                </div>

                <div class="row-between">
                  <span class="text-muted" style="font-size:12px">
                    Responsável: <strong>${esc(activeSession.fullName)}</strong> • Turno: <strong>${esc(currentShift ? currentShift.shiftType : 'Avulso')}</strong>
                  </span>
                  <button type="submit" id="qc-submit-btn" class="btn btn-primary">
                    <i data-lucide="check-circle-2"></i>
                    <span>Confirmar Utilização</span>
                  </button>
                </div>
              </form>
            `
    }
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title"><i data-lucide="list-checks" style="width:16px;height:16px"></i>Consumos do Turno (${shiftMovs.length})</div>
          </div>
          <div class="table-wrap" style="max-height:310px;overflow:auto">
            <table class="data-table">
              <thead><tr><th>Hora</th><th>Produto</th><th class="num">Qtd</th><th>Responsável</th></tr></thead>
              <tbody>
                ${shiftMovs.length === 0
      ? '<tr><td colspan="4" class="text-muted" style="text-align:center;padding:24px">Nenhuma operação neste plantão.</td></tr>'
      : shiftMovs
        .slice(0, 20)
        .map(
          (m) => {
            const stateTxt = formatMovementStateBadge(m);
            return `
                    <tr class="${m.isReversed ? 'table-row-muted' : ''}">
                      <td class="mono">${esc(formatDateTime(m.createdAt).slice(-5))}</td>
                      <td>
                        <div>${esc(m.productName)}</div>
                        ${stateTxt && stateTxt !== '—' && stateTxt !== 'Padrão' ? `<div class="text-muted" style="font-size:11px">${esc(stateTxt)}</div>` : ''}
                      </td>
                      <td class="num">${isOpenInUseZeroMovement(m) ? '<span class="badge badge-teal">Em uso (aberto)</span>' : `<strong>${formatNum(m.quantity)} ${esc(m.unit)}</strong>`}</td>
                      <td style="font-size:12px">${esc(m.technicianName)}</td>
                    </tr>`;
          }
        )
        .join('')
    }
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll('[data-hub-nav]').forEach((el) => {
    el.addEventListener('click', () => setState({ route: el.dataset.hubNav }));
  });

  container.querySelectorAll('[data-auth-tech]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tech = activeTechs.find((t) => t.id === btn.dataset.authTech);
      if (tech) openTechnicianPinModal(tech, wardId);
    });
  });

  container.querySelector('#btn-hub-switch-tech')?.addEventListener('click', () => {
    setState({ activeTechnician: null, techPromptDismissed: false });
    openTechnicianSelectorModal({ wardId });
    toast('Selecione a próxima responsável e informe o PIN.', 'info');
  });

  container.querySelector('#btn-hub-select-tech')?.addEventListener('click', () => {
    openTechnicianSelectorModal({ wardId });
  });

  container.querySelector('#btn-open-shift')?.addEventListener('click', () => openStartShiftModal(wardId));
  container.querySelector('#btn-close-shift')?.addEventListener('click', () => {
    if (currentShift) openCloseShiftModal(wardId, currentShift);
  });

  const prodSel = container.querySelector('#qc-prod');
  const lotSel = container.querySelector('#qc-lot');
  const lotHint = container.querySelector('#qc-lot-hint');
  const openBox = container.querySelector('#qc-open-box');
  const openBoxInfo = container.querySelector('#qc-open-box-info');
  const openFinishedWrap = container.querySelector('#qc-open-finished-wrap');
  const openFinishedChk = container.querySelector('#qc-open-finished');
  const actionSel = container.querySelector('#qc-action');
  const qtyInput = container.querySelector('#qc-qty');
  const qtyHint = container.querySelector('#qc-qty-hint');
  const alertDays = s.settings?.expiryAlertDays || [30, 60, 90];

  const syncLotHint = () => {
    if (!lotHint) return;
    const selectedLot = lots.find((l) => l.id === lotSel?.value);
    if (!selectedLot) {
      lotHint.textContent = '';
      return;
    }
    const exp = computeLotExpiryStatus(selectedLot, alertDays);
    const parts = [];
    if (selectedLot.expiryDate) {
      parts.push(`Validade do lote: ${formatDate(selectedLot.expiryDate)} (${exp.statusLabel})`);
    } else {
      parts.push('Lote sem data de validade cadastrada');
    }
    if (selectedLot.openedExpiresAt && Number(selectedLot.openedQty || 0) > 0) {
      parts.push(`Validade pós-abertura: ${formatDateTime(selectedLot.openedExpiresAt)}`);
    }
    lotHint.textContent = parts.join(' • ');
  };

  const syncQtyBounds = ({ preserveTyping = false } = {}) => {
    if (!actionSel || !qtyInput) return;
    const wp = wps.find((p) => p.catalogProductId === prodSel?.value);
    const selectedLot = lots.find((l) => l.id === lotSel?.value);
    const hasOpen = Number(selectedLot?.openedQty || 0) > 0;
    const isDepletedOpenLot = Boolean(selectedLot) && Number(selectedLot.totalQty || 0) <= 0;
    const allowZero = Boolean(wp?.trackOpenClosed) && actionSel.value === 'opened_out';
    qtyInput.min = allowZero ? '0' : '0.01';
    if (!preserveTyping && !allowZero && Number(qtyInput.value || 0) <= 0) {
      qtyInput.value = '1';
    }
    if (qtyHint) {
      const currentQty = Number(qtyInput.value || 0);
      if (!wp?.trackOpenClosed) {
        qtyHint.textContent = 'Material de uso por unidade: informe a quantidade utilizada.';
      } else if (actionSel.value === 'opened_out') {
        if (isDepletedOpenLot) {
          qtyHint.textContent =
            currentQty > 0
              ? 'Este lote está com saldo 0: deixe 0 para registrar uso parcial do item em aberto.'
              : 'Lote em uso (saldo 0): deixe 0 para registrar uso parcial (ex.: 1 scoop, 1 colher, gotas).';
        } else if (currentQty > 0) {
          qtyHint.textContent =
            'Atenção: informar 1 ou mais vai encerrar/baixar o pote inteiro (use apenas quando o pote acabar). Para uso parcial, deixe 0.';
        } else {
          qtyHint.textContent = hasOpen
            ? `Há ${formatNum(selectedLot.openedQty)} un. aberta(s) neste lote. Com 0, registra o uso parcial e mantém o pote aberto.`
            : 'Uso parcial (ex.: 1 scoop, 1 colher, gotas) — mantém o item em aberto sem baixar unidade inteira.';
        }
      } else {
        qtyHint.textContent = '';
      }
    }
    if (openBox && openBoxInfo && openFinishedWrap && openFinishedChk) {
      const showOpenBox =
        Boolean(wp?.trackOpenClosed) &&
        actionSel.value === 'opened_out' &&
        Boolean(selectedLot) &&
        (hasOpen || isDepletedOpenLot);
      openBox.style.display = showOpenBox ? 'block' : 'none';
      if (showOpenBox) {
        const valTxt = selectedLot.expiryDate ? `Val: ${formatDate(selectedLot.expiryDate)}` : 'Sem validade';
        if (hasOpen) {
          openBoxInfo.innerHTML = `<strong>Item aberto em uso</strong> — ${formatNum(selectedLot.openedQty)} aberto(s) • Lote <span class="mono">${esc(selectedLot.lotNumber)}</span> • ${esc(valTxt)}`;
          openFinishedWrap.style.display = 'inline-flex';
          openFinishedChk.checked = Number(qtyInput.value || 0) >= 1;
        } else {
          openBoxInfo.innerHTML = `<strong>Item em uso (saldo 0)</strong> • Lote <span class="mono">${esc(selectedLot.lotNumber)}</span> • ${esc(valTxt)} — deixe 0 para registrar o uso parcial.`;
          openFinishedWrap.style.display = 'none';
          openFinishedChk.checked = false;
        }
      } else {
        openFinishedChk.checked = false;
      }
    }
    syncLotHint();
  };

  const syncActionOptionsForProduct = (pid, { preferOpenedIfAvailable = false } = {}) => {
    if (!actionSel) return;
    const wp = wps.find((p) => p.catalogProductId === pid);
    const prevVal = actionSel.value;
    if (wp?.trackOpenClosed) {
      actionSel.innerHTML = `
        <option value="auto_out">Consumo (padrão)</option>
        <option value="opened_out">Usar unidade já aberta (pode pôr 0)</option>
        <option value="closed_out">Consumir de unidade fechada</option>
      `;
    } else {
      actionSel.innerHTML = `
        <option value="auto_out">Consumo (padrão)</option>
      `;
    }

    if (preferOpenedIfAvailable && wp?.trackOpenClosed) {
      const productLots = lots.filter(
        (l) => l.catalogProductId === pid && l.status !== 'discarded' && !computeLotExpiryStatus(l, alertDays).isExpired
      );
      const hasAnyOpen = productLots.some((l) => Number(l.openedQty || 0) > 0);
      const hasAnyPositive = productLots.some((l) => Number(l.totalQty || 0) > 0);
      if (hasAnyOpen || (!hasAnyPositive && productLots.length > 0)) {
        actionSel.value = 'opened_out';
        if (qtyInput) qtyInput.value = '0';
        return;
      }
    }

    if (Array.from(actionSel.options).some((o) => o.value === prevVal)) {
      actionSel.value = prevVal;
    }
  };

  if (prodSel && lotSel) {
    const renderLotOptions = (pid) => {
      const wp = wps.find((p) => p.catalogProductId === pid);
      const prevLotId = lotSel.value;
      const validLots = selectQuickConsumeLots(lots, {
        catalogProductId: pid,
        trackOpenClosed: Boolean(wp?.trackOpenClosed),
        stateAction: actionSel?.value || 'auto_out',
        expiryAlertDays: alertDays
      });
      lotSel.innerHTML = validLots.length
        ? validLots
          .map((l) => {
            const isDepleted = Number(l.totalQty || 0) <= 0;
            const balanceTxt = isDepleted
              ? 'Em uso (saldo 0)'
              : Number(l.openedQty || 0) > 0
                ? `ABERTO: ${formatNum(l.openedQty)} | Fech: ${formatNum(l.closedQty)} ${esc(l.unit)}`
                : `Fech: ${formatNum(l.closedQty)} | Ab: ${formatNum(l.openedQty)} ${esc(l.unit)}`;
            const valTxt = l.expiryDate ? ` (Val: ${formatDate(l.expiryDate)})` : '';
            return `<option value="${esc(l.id)}">Lote ${esc(l.lotNumber)} — ${balanceTxt}${valTxt}</option>`;
          })
          .join('')
        : '<option value="">Sem lotes válidos (verifique validade/saldo)</option>';
      if (prevLotId && validLots.some((l) => l.id === prevLotId)) {
        lotSel.value = prevLotId;
      }
      syncQtyBounds();
    };

    const syncLots = () => {
      const pid = prodSel.value;
      syncActionOptionsForProduct(pid, { preferOpenedIfAvailable: true });
      renderLotOptions(pid);
    };

    actionSel?.addEventListener('change', () => {
      if (actionSel.value === 'opened_out' && qtyInput) {
        qtyInput.value = '0';
      }
      if (openFinishedChk) openFinishedChk.checked = false;
      renderLotOptions(prodSel.value);
    });
    openFinishedChk?.addEventListener('change', () => {
      if (!qtyInput) return;
      if (openFinishedChk.checked) {
        if (actionSel) actionSel.value = 'opened_out';
        qtyInput.value = '1';
      } else {
        qtyInput.value = '0';
      }
      syncQtyBounds();
    });
    lotSel?.addEventListener('change', () => syncQtyBounds());
    qtyInput?.addEventListener('input', () => syncQtyBounds({ preserveTyping: true }));
    prodSel.addEventListener('change', syncLots);
    syncLots();

    container.querySelector('#quick-consume-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const isFinishingOpen = Boolean(openFinishedChk?.checked);
      const rawObs = String(fd.get('observation') || '').trim();
      const finalObs = rawObs || (isFinishingOpen ? 'Unidade aberta finalizada no plantão' : '');
      const submitBtn = container.querySelector('#qc-submit-btn');
      await withLock('quick-consume', submitBtn, async () => {
        try {
          const res = await executeStockMovement({
            wardId,
            catalogProductId: fd.get('catalogProductId'),
            lotId: fd.get('lotId'),
            movementType: 'consumo',
            stateAction: fd.get('stateAction'),
            quantity: Number(fd.get('quantity')),
            observation: finalObs,
            shiftId: currentShift?.id || null,
            shiftLabel: currentShift?.shiftType || 'Plantão Avulso'
          });
          const liveForm = document.querySelector('#quick-consume-form');
          if (liveForm) {
            const qtyField = liveForm.querySelector('[name="quantity"]');
            const obsField = liveForm.querySelector('[name="observation"]');
            const liveAction = liveForm.querySelector('#qc-action');
            const liveChk = liveForm.querySelector('#qc-open-finished');
            if (liveChk) liveChk.checked = false;
            if (qtyField) qtyField.value = liveAction?.value === 'opened_out' ? '0' : '1';
            if (obsField) obsField.value = '';
          }
          toast(
            isFinishingOpen
              ? 'Item aberto finalizado e baixado do estoque em tempo real.'
              : res?.convertedFromOpenUnit
                ? 'Registrado como uso da unidade já aberta (Qtd 0), sem abrir outra unidade.'
                : 'Consumo registrado e estoque atualizado em tempo real.',
            'success'
          );
        } catch (err) {
          toast(err.message, 'danger');
        }
      });
    });
  }
}

function openStartShiftModal(wardId) {
  const s = getState();
  if (!s.activeTechnician) {
    toast('Autentique uma técnica com PIN de 4 dígitos antes de iniciar o plantão.', 'warning');
    return;
  }

  openModal({
    title: 'Abrir Novo Plantão',
    size: 'sm',
    bodyHtml: `
      <form id="open-shift-form" class="stack-md">
        <div class="field">
          <label class="field-label">Turno / Plantão *</label>
          <select class="select" name="shiftType">
            ${SHIFT_TYPES.map((st) => {
      const preferred = WARD_SHIFT_REGIME[wardId] === '12h' ? 'Plantão 12h Diurno' : 'Plantão 24h';
      return `<option value="${esc(st)}" ${st === preferred ? 'selected' : ''}>${esc(st)}</option>`;
    }).join('')}
          </select>
        </div>
        <div class="text-muted" style="font-size:12.5px">
          Responsável pela abertura: <strong>${esc(s.activeTechnician.fullName)}</strong>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="confirm-open-shift">Iniciar Plantão</button>
    `,
    onMount: (dlg) => {
      dlg.querySelector('#confirm-open-shift').addEventListener('click', async (ev) => {
        const fd = new FormData(dlg.querySelector('#open-shift-form'));
        await withLock('open-shift', ev.currentTarget, async () => {
          try {
            await openWardShift({ wardId, shiftType: fd.get('shiftType') });
            closeModal();
            toast('Plantão iniciado com sucesso.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}

export function openCloseShiftModal(wardId, shift) {
  const s = getState();
  if (s.profile?.role === 'ward' && !s.activeTechnician) {
    toast('Identifique a técnica responsável com PIN para encerrar o plantão.', 'warning');
    return;
  }

  const shiftMovs = (s.movementsByWard[wardId] || []).filter((m) => m.shiftId === shift.id);
  const summary = computeShiftSummary(shiftMovs);

  openModal({
    title: `Fechamento de Plantão — ${shift.shiftType}`,
    size: 'lg',
    bodyHtml: `
      <div class="stack-md">
        <div class="grid grid-3">
          <div class="kpi-card"><div class="kpi-label">Operações Válidas</div><div class="kpi-value">${summary.totalMovements}</div></div>
          <div class="kpi-card"><div class="kpi-label">Itens Consumidos</div><div class="kpi-value">${summary.distinctProductsCount}</div></div>
          <div class="kpi-card"><div class="kpi-label">Unidades Utilizadas</div><div class="kpi-value">${formatNum(summary.totalConsumedUnits)}</div></div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Resumo de Consumo Antes do Fechamento</div></div>
          <div class="table-wrap" style="max-height:220px;overflow:auto">
            <table class="data-table">
              <thead><tr><th>Produto</th><th class="num">Registros</th><th class="num">Total Utilizado</th></tr></thead>
              <tbody>
                ${summary.byProduct.length === 0
        ? '<tr><td colspan="3" class="text-muted" style="text-align:center">Nenhum consumo registrado neste plantão.</td></tr>'
        : summary.byProduct
          .map(
            (item) => `
                    <tr>
                      <td><strong>${esc(item.productName)}</strong></td>
                      <td class="num">${item.operationsCount}</td>
                      <td class="num"><strong>${formatNum(item.consumedQty)} ${esc(item.unit)}</strong></td>
                    </tr>`
          )
          .join('')
      }
              </tbody>
            </table>
          </div>
        </div>

        <form id="close-shift-form" class="stack-md">
          <div class="field">
            <label class="field-label">Conferência na Troca de Equipe (Nome da profissional que recebe o plantão) *</label>
            <input class="input" name="handoverCheckedBy" required placeholder="Ex: Enf. / Téc. responsável pelo próximo turno" />
          </div>
          <div class="field">
            <label class="field-label">Observações de Encerramento</label>
            <textarea class="textarea" name="handoverNotes" placeholder="Ocorrências de materiais ou observações de passagem de plantão"></textarea>
          </div>
        </form>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-danger" id="confirm-close-shift">Confirmar Fechamento do Plantão</button>
    `,
    onMount: (dlg) => {
      dlg.querySelector('#confirm-close-shift').addEventListener('click', async (ev) => {
        const form = dlg.querySelector('#close-shift-form');
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        await withLock('close-shift', ev.currentTarget, async () => {
          try {
            await closeWardShift({
              wardId,
              shiftId: shift.id,
              handoverCheckedBy: fd.get('handoverCheckedBy'),
              handoverNotes: fd.get('handoverNotes')
            });
            closeModal();
            toast('Plantão fechado e conferência registrada com sucesso.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
      hydrateIcons(dlg);
    }
  });
}
