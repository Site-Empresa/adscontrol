import { reverseMovementAuditable } from '../../services/inventoryService.js';
import { isOpenInUseZeroMovement } from '../../services/reportService.js';
import { getAllMovementsFlat, getState } from '../../state/store.js';
import { esc, formatDateTime, formatNum, normalizeStr } from '../../utils/format.js';
import { closeModal, openModal, toast, withLock } from '../../utils/dom.js';
import { openMovementModal } from './stockView.js';

let movSearch = '';
let movTypeFilter = 'all';
let movWardFilter = 'all';

export function renderMovementsView(container) {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';
  const all = getAllMovementsFlat(s);

  const filtered = all.filter((m) => {
    if (isAdm && movWardFilter !== 'all' && m.wardId !== movWardFilter) return false;
    if (movTypeFilter !== 'all' && m.type !== movTypeFilter) return false;
    if (movSearch) {
      const n = normalizeStr(movSearch);
      return (
        normalizeStr(m.productName).includes(n) ||
        normalizeStr(m.lotNumber).includes(n) ||
        normalizeStr(m.technicianName).includes(n) ||
        normalizeStr(m.observation).includes(n)
      );
    }
    return true;
  });

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>Histórico de Movimentações</h2>
          <p>Registro cronológico imutável de entradas, consumos, transferências, ajustes, perdas, descartes e estornos auditáveis.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="btn-mov-new">
            <i data-lucide="plus"></i>
            <span>Nova Movimentação</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-filters">
              <div class="search-input-wrap">
                <i data-lucide="search"></i>
                <input id="mov-search" class="input input-sm" placeholder="Buscar produto, lote, técnica ou observação..." value="${esc(movSearch)}" />
              </div>
              ${isAdm
      ? `
                <select id="mov-ward" class="select select-sm" style="max-width:190px">
                  <option value="all">Todas as enfermarias</option>
                  ${s.wards.map((w) => `<option value="${esc(w.id)}" ${movWardFilter === w.id ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
                </select>
              `
      : ''
    }
              <select id="mov-type" class="select select-sm" style="max-width:190px">
                <option value="all">Todos os tipos</option>
                <option value="consumo" ${movTypeFilter === 'consumo' ? 'selected' : ''}>Consumo</option>
                <option value="entrada" ${movTypeFilter === 'entrada' ? 'selected' : ''}>Entrada</option>
                <option value="transferencia_entrada" ${movTypeFilter === 'transferencia_entrada' ? 'selected' : ''}>Transferência (Entrada)</option>
                <option value="transferencia_saida" ${movTypeFilter === 'transferencia_saida' ? 'selected' : ''}>Transferência (Saída)</option>
                <option value="ajuste" ${movTypeFilter === 'ajuste' ? 'selected' : ''}>Ajuste</option>
                <option value="perda" ${movTypeFilter === 'perda' ? 'selected' : ''}>Perda</option>
                <option value="descarte" ${movTypeFilter === 'descarte' ? 'selected' : ''}>Descarte</option>
                <option value="estorno" ${movTypeFilter === 'estorno' ? 'selected' : ''}>Estorno</option>
              </select>
            </div>
            <span class="badge badge-navy">${filtered.length} registro(s)</span>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Data/Hora</th>
                  ${isAdm ? '<th>Enfermaria</th>' : ''}
                  <th>Operação</th>
                  <th>Produto / Lote</th>
                  <th class="num">Qtd</th>
                  <th class="num">Saldo Ant. → Novo</th>
                  <th>Responsável / Plantão</th>
                  <th>Observação</th>
                  <th class="actions">Estorno</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0
      ? `<tr><td colspan="${isAdm ? 9 : 8}" class="text-muted" style="text-align:center;padding:28px">Nenhuma movimentação encontrada.</td></tr>`
      : filtered
        .slice(0, 150)
        .map((m) => {
          const canReverse = !m.isReversed && m.type !== 'estorno';
          const typeBadge =
            m.type === 'entrada' || m.type === 'transferencia_entrada'
              ? 'badge-success'
              : m.type === 'descarte' || m.type === 'perda'
                ? 'badge-danger'
                : m.type === 'estorno'
                  ? 'badge-warning'
                  : 'badge-navy';
          return `
                            <tr class="${m.isReversed ? 'table-row-muted' : ''}">
                              <td class="mono">${esc(formatDateTime(m.createdAt))}</td>
                              ${isAdm ? `<td>${esc(m.wardName)}</td>` : ''}
                              <td>
                                <span class="badge ${typeBadge}">${esc(m.type.replace('_', ' '))}</span>
                                ${m.isReversed ? '<div class="text-danger" style="font-size:11px;margin-top:2px">Estornada</div>' : ''}
                              </td>
                              <td>
                                <strong>${esc(m.productName)}</strong>
                                <div class="text-muted mono" style="font-size:11.5px">Lote: ${esc(m.lotNumber || '—')}</div>
                              </td>
                              <td class="num">${isOpenInUseZeroMovement(m) ? '<span class="badge badge-teal">Em uso (aberto)</span>' : `<strong>${formatNum(m.quantity)} ${esc(m.unit)}</strong>`}</td>
                              <td class="num mono">${formatNum(m.previousTotal)} → ${formatNum(m.newTotal)}</td>
                              <td>
                                <div>${esc(m.technicianName)}</div>
                                <div class="text-muted" style="font-size:11px">${esc(m.shiftLabel || '')}</div>
                              </td>
                              <td style="font-size:12px;max-width:220px">${esc(m.observation || '—')}</td>
                              <td class="actions">
                                ${canReverse
              ? `<button type="button" class="btn btn-secondary btn-sm" data-reverse-id="${esc(m.id)}" data-reverse-ward="${esc(m.wardId)}">Estornar</button>`
              : '<span class="text-muted" style="font-size:11px">—</span>'
            }
                              </td>
                            </tr>
                          `;
        })
        .join('')
    }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#mov-search')?.addEventListener('input', (e) => {
    movSearch = e.target.value;
    renderMovementsView(container);
    const inp = container.querySelector('#mov-search');
    inp.focus();
    inp.setSelectionRange(movSearch.length, movSearch.length);
  });

  container.querySelector('#mov-ward')?.addEventListener('change', (e) => {
    movWardFilter = e.target.value;
    renderMovementsView(container);
  });

  container.querySelector('#mov-type')?.addEventListener('change', (e) => {
    movTypeFilter = e.target.value;
    renderMovementsView(container);
  });

  container.querySelector('#btn-mov-new')?.addEventListener('click', () => {
    const wid = isAdm ? (movWardFilter !== 'all' ? movWardFilter : s.wards[0]?.id || 'enf-01') : s.profile.wardId;
    openMovementModal({ wardId: wid });
  });

  container.querySelectorAll('[data-reverse-id]').forEach((btn) => {
    btn.addEventListener('click', () => openReverseModal(btn.dataset.reverseWard, btn.dataset.reverseId));
  });
}

function openReverseModal(wardId, movementId) {
  openModal({
    title: 'Estorno Auditável de Movimentação',
    size: 'sm',
    bodyHtml: `
      <form id="rev-form" class="stack-md">
        <div class="banner banner-warning">
          Movimentações confirmadas nunca são excluídas. O estorno recompõe o saldo e gera novo registro imutável na auditoria.
        </div>
        <div class="field">
          <label class="field-label">Justificativa Obrigatória do Estorno *</label>
          <textarea class="textarea" name="justification" required placeholder="Descreva o motivo do estorno..."></textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-danger" id="confirm-rev-btn">Confirmar Estorno</button>
    `,
    onMount: (dlg) => {
      dlg.querySelector('#confirm-rev-btn').addEventListener('click', async (ev) => {
        const form = dlg.querySelector('#rev-form');
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        await withLock('reverse-mov', ev.currentTarget, async () => {
          try {
            await reverseMovementAuditable({
              wardId,
              movementId,
              justification: fd.get('justification')
            });
            closeModal();
            toast('Estorno auditável registrado e saldo recomposto.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}

