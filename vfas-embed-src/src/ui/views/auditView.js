import { getState } from '../../state/store.js';
import { esc, formatDateTime, formatNum, normalizeStr } from '../../utils/format.js';
import { hydrateIcons } from '../../utils/dom.js';
import { renderPhysicalAuditView } from './physicalAuditView.js';

let auditTab = 'logs';
let auditSearch = '';
let auditWard = 'all';

export function renderAuditView(container) {
  const s = getState();
  const pendingDivCount = Object.values(s.physicalAuditsByWard)
    .flat()
    .filter((a) => a.status === 'pending_review').length;

  const filteredLogs = s.auditLogs.filter((l) => {
    if (auditWard !== 'all' && l.wardId !== auditWard) return false;
    if (auditSearch) {
      const n = normalizeStr(auditSearch);
      return (
        normalizeStr(l.operationType).includes(n) ||
        normalizeStr(l.technicianName).includes(n) ||
        normalizeStr(l.productName).includes(n) ||
        normalizeStr(l.details).includes(n) ||
        normalizeStr(l.operationId).includes(n)
      );
    }
    return true;
  });

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>Auditoria e Conferência Física</h2>
          <p>Trilha imutável de operações críticas (usuário, técnica, data/hora, setor, saldo anterior/posterior, justificativa e ID).</p>
        </div>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn ${auditTab === 'logs' ? 'active' : ''}" data-aud-tab="logs">
          Registro de Auditoria Imutável (${filteredLogs.length})
        </button>
        <button type="button" class="tab-btn ${auditTab === 'physical' ? 'active' : ''}" data-aud-tab="physical">
          Conferência Física e Divergências ${pendingDivCount > 0 ? `(${pendingDivCount} pendentes)` : ''}
        </button>
      </div>

      <div id="audit-tab-body"></div>
    </div>
  `;

  const body = container.querySelector('#audit-tab-body');
  if (auditTab === 'physical') {
    renderPhysicalAuditView(body);
  } else {
    body.innerHTML = `
      <div class="card">
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-filters">
              <div class="search-input-wrap">
                <i data-lucide="search"></i>
                <input id="aud-search" class="input input-sm" placeholder="Buscar por operação, técnica, produto, ID ou detalhe..." value="${esc(auditSearch)}" />
              </div>
              <select id="aud-ward" class="select select-sm" style="max-width:220px">
                <option value="all">Todos os setores</option>
                <option value="ADM" ${auditWard === 'ADM' ? 'selected' : ''}>Administração Geral</option>
                ${s.wards.map((w) => `<option value="${esc(w.id)}" ${auditWard === w.id ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
              </select>
            </div>
            <span class="badge badge-navy">Histórico protegido contra edição/exclusão</span>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Data/Hora</th>
                  <th>ID Operação</th>
                  <th>Setor</th>
                  <th>Operação</th>
                  <th>Produto</th>
                  <th class="num">Ant. → Post.</th>
                  <th>Responsável</th>
                  <th>Justificativa / Detalhes</th>
                </tr>
              </thead>
              <tbody>
                ${
                  filteredLogs.length === 0
                    ? '<tr><td colspan="8" class="text-muted" style="text-align:center;padding:28px">Nenhum evento de auditoria encontrado.</td></tr>'
                    : filteredLogs
                        .slice(0, 180)
                        .map(
                          (l) => `
                      <tr>
                        <td class="mono">${esc(formatDateTime(l.createdAt))}</td>
                        <td class="mono" style="font-size:11px">${esc(l.operationId || l.id)}</td>
                        <td>${esc(l.wardName || l.wardId)}</td>
                        <td><span class="badge badge-navy">${esc(l.operationType)}</span></td>
                        <td>${esc(l.productName || '—')}</td>
                        <td class="num mono">${
                          l.previousQty !== null && l.newQty !== null
                            ? `${formatNum(l.previousQty)} → ${formatNum(l.newQty)}`
                            : '—'
                        }</td>
                        <td>${esc(l.technicianName || '—')}</td>
                        <td style="font-size:12px;max-width:280px">
                          <div>${esc(l.details)}</div>
                          ${l.justification ? `<div class="text-muted"><em>Justificativa: ${esc(l.justification)}</em></div>` : ''}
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
    `;

    body.querySelector('#aud-search')?.addEventListener('input', (e) => {
      auditSearch = e.target.value;
      renderAuditView(container);
      const inp = container.querySelector('#aud-search');
      inp.focus();
      inp.setSelectionRange(auditSearch.length, auditSearch.length);
    });

    body.querySelector('#aud-ward')?.addEventListener('change', (e) => {
      auditWard = e.target.value;
      renderAuditView(container);
    });
  }

  container.querySelectorAll('[data-aud-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      auditTab = btn.dataset.audTab;
      renderAuditView(container);
    });
  });

  hydrateIcons(container);
}

