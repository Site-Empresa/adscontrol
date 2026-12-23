import { acknowledgeAlert, formatAlertSeverityLabel, isProductIssueAlert } from '../../services/alertService.js';
import { getState } from '../../state/store.js';
import { esc, formatDateTime } from '../../utils/format.js';
import { toast, withLock } from '../../utils/dom.js';

let typeFilter = 'all';
let showAck = false;

export function renderAlertsView(container) {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';

  const filtered = s.alerts.filter((a) => {
    if (!isProductIssueAlert(a)) return false;
    if (!showAck && a.acknowledged) return false;
    if (typeFilter !== 'all' && a.type !== typeFilter) return false;
    return true;
  });

  const typeLabels = {
    estoque_zerado: 'Em falta (Estoque zerado)',
    estoque_baixo: 'Estoque abaixo do mínimo',
    produto_vencido: 'Fora da validade (Vencido)'
  };

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>Alertas — Falta e Validade</h2>
          <p>Monitoramento exclusivo de produtos em falta (zerado ou abaixo do mínimo) e itens fora da validade.</p>
        </div>
        <div class="page-actions">
          <label class="checkbox-row">
            <input type="checkbox" id="toggle-ack" ${showAck ? 'checked' : ''} />
            <span>Exibir alertas já tratados</span>
          </label>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-filters">
              <select id="alert-type" class="select select-sm" style="max-width:260px">
                <option value="all">Todos os alertas (Falta e Validade)</option>
                ${Object.entries(typeLabels)
                  .map(([k, lbl]) => `<option value="${k}" ${typeFilter === k ? 'selected' : ''}>${esc(lbl)}</option>`)
                  .join('')}
              </select>
            </div>
            <span class="badge badge-navy">${filtered.length} alerta(s)</span>
          </div>

          ${
            filtered.length === 0
              ? '<div class="empty-state"><div class="empty-state-title">Nenhum produto em falta ou fora da validade</div><div class="empty-state-desc">Todos os estoques e validades monitorados estão regulares.</div></div>'
              : `
            <div>
              ${filtered
                .map((a) => {
                  const sevClass = a.severity === 'critical' ? 'badge-danger' : 'badge-warning';
                  const sevLabel = formatAlertSeverityLabel(a.severity);
                  return `
                    <div class="alert-list-item">
                      <div style="min-width:0;flex:1">
                        <div class="row-gap">
                          <span class="badge ${sevClass}">${esc(sevLabel)}</span>
                          <span class="badge badge-neutral">${esc(typeLabels[a.type] || a.type)}</span>
                          ${isAdm ? `<span class="badge badge-navy">${esc(a.wardName)}</span>` : ''}
                          <span class="text-muted mono" style="font-size:11.5px">${esc(formatDateTime(a.updatedAt || a.createdAt))}</span>
                        </div>
                        <div style="font-weight:700;margin-top:6px">${esc(a.title)}</div>
                        <div class="text-muted" style="font-size:13px;margin-top:2px">${esc(a.message)}</div>
                        ${
                          a.acknowledged
                            ? `<div class="text-success" style="font-size:11.5px;margin-top:4px">Ciência registrada por ${esc(a.acknowledgedBy)} em ${esc(formatDateTime(a.acknowledgedAt))}</div>`
                            : ''
                        }
                      </div>
                      <div class="row-gap">
                        ${
                          !a.acknowledged
                            ? `<button type="button" class="btn btn-secondary btn-sm" data-ack-alert="${esc(a.id)}">Registrar Ciência</button>`
                            : ''
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          `
          }
        </div>
      </div>
    </div>
  `;

  container.querySelector('#toggle-ack')?.addEventListener('change', (e) => {
    showAck = e.target.checked;
    renderAlertsView(container);
  });

  container.querySelector('#alert-type')?.addEventListener('change', (e) => {
    typeFilter = e.target.value;
    renderAlertsView(container);
  });

  container.querySelectorAll('[data-ack-alert]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await withLock(`ack-${btn.dataset.ackAlert}`, btn, async () => {
        try {
          await acknowledgeAlert(btn.dataset.ackAlert);
          toast('Ciência do alerta registrada.', 'success');
        } catch (err) {
          toast(err.message, 'danger');
        }
      });
    });
  });
}

