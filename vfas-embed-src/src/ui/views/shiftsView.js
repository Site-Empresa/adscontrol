import { getAllShiftsFlat, getState } from '../../state/store.js';
import { esc, formatDateTime, formatNum } from '../../utils/format.js';
import { openCloseShiftModal } from './wardShiftHubView.js';

export function renderShiftsView(container) {
  const s = getState();
  const wardMap = new Map(s.wards.map((w) => [w.id, w.name]));
  const shifts = getAllShiftsFlat(s);
  const openShifts = shifts.filter((sh) => sh.status === 'open');
  const closedShifts = shifts.filter((sh) => sh.status === 'closed');

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>Monitoramento de Plantões — Todas as Enfermarias</h2>
          <p>Acompanhe plantões em andamento, consumo por turno e conferências de troca de equipe.</p>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title"><i data-lucide="activity" style="width:16px;height:16px"></i>Plantões em Andamento (${openShifts.length})</div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Enfermaria</th><th>Turno</th><th>Abertura</th><th>Aberta por</th><th class="actions">Ação</th></tr></thead>
            <tbody>
              ${openShifts.length === 0
      ? '<tr><td colspan="5" class="text-muted" style="text-align:center;padding:24px">Nenhum plantão aberto no momento.</td></tr>'
      : openShifts
        .map(
          (sh) => `
                  <tr>
                    <td><strong>${esc(wardMap.get(sh.wardId) || sh.wardId)}</strong></td>
                    <td><span class="badge badge-teal">${esc(sh.shiftType)}</span></td>
                    <td class="mono">${esc(formatDateTime(sh.openedAt))}</td>
                    <td>${esc(sh.openedByTechName)}</td>
                    <td class="actions">
                      <button type="button" class="btn btn-secondary btn-sm" data-adm-close-shift="${esc(sh.id)}" data-ward="${esc(sh.wardId)}">
                        Encerrar / Conferir
                      </button>
                    </td>
                  </tr>`
        )
        .join('')
    }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title"><i data-lucide="history" style="width:16px;height:16px"></i>Histórico de Plantões Encerrados (${closedShifts.length})</div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Enfermaria</th>
                <th>Turno</th>
                <th>Abertura / Fechamento</th>
                <th>Fechado por</th>
                <th>Conferência Troca de Equipe</th>
                <th class="num">Movs / Consumido</th>
              </tr>
            </thead>
            <tbody>
              ${closedShifts.length === 0
      ? '<tr><td colspan="6" class="text-muted" style="text-align:center;padding:24px">Nenhum plantão encerrado registrado ainda.</td></tr>'
      : closedShifts
        .slice(0, 60)
        .map(
          (sh) => `
                  <tr>
                    <td><strong>${esc(wardMap.get(sh.wardId) || sh.wardId)}</strong></td>
                    <td>${esc(sh.shiftType)}</td>
                    <td class="mono" style="font-size:12px">${esc(formatDateTime(sh.openedAt))} → ${esc(formatDateTime(sh.closedAt))}</td>
                    <td>${esc(sh.closedByTechName || '—')}</td>
                    <td>${esc(sh.handoverCheckedBy || '—')}</td>
                    <td class="num">${sh.summaryStats?.totalMovements || 0} ops / <strong>${formatNum(sh.summaryStats?.totalConsumedUnits || 0)}</strong> unid.</td>
                  </tr>`
        )
        .join('')
    }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-adm-close-shift]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sh = openShifts.find((x) => x.id === btn.dataset.admCloseShift);
      if (sh) openCloseShiftModal(btn.dataset.ward, sh);
    });
  });
}

