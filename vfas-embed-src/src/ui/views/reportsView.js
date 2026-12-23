import { SHIFT_TYPES } from '../../services/domain.js';
import {
  buildReportData,
  exportReportToExcel,
  exportReportToPDF,
  REPORT_DEFINITIONS
} from '../../services/reportService.js';
import { getState } from '../../state/store.js';
import { esc, formatNum } from '../../utils/format.js';
import { toast } from '../../utils/dom.js';

const defaultFilters = () => ({
  reportId: 'movimentacao_geral',
  wardId: 'all',
  catalogProductId: '',
  technicianId: '',
  movementType: 'all',
  stockState: 'all',
  startDate: '',
  endDate: '',
  shiftType: '',
  categoryId: '',
  lotNumber: ''
});

let reportFilters = defaultFilters();

export function renderReportsView(container) {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';
  if (!isAdm) {
    reportFilters.wardId = s.profile.wardId;
  }

  const reportData = buildReportData(reportFilters.reportId, reportFilters);
  const sum = reportData.summary;

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>Relatórios Gerenciais e Operacionais</h2>
          <p>Consulte todas as movimentações detalhadas (entradas, consumos, transferências, ajustes, perdas, descartes e estornos) com exportação PDF e Excel.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="btn-clear-rep-filters">
            <i data-lucide="rotate-ccw"></i>
            <span>Limpar Filtros</span>
          </button>
          <button type="button" class="btn btn-secondary" id="btn-export-excel">
            <i data-lucide="file-spreadsheet"></i>
            <span>Exportar Excel</span>
          </button>
          <button type="button" class="btn btn-primary" id="btn-export-pdf">
            <i data-lucide="file-down"></i>
            <span>Exportar PDF</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-body stack-md">
          <div class="form-grid-3">
            <div class="field">
              <label class="field-label">Tipo de Relatório</label>
              <select class="select select-sm" id="rep-type">
                ${REPORT_DEFINITIONS.map((r) => `<option value="${esc(r.id)}" ${r.id === reportFilters.reportId ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}
              </select>
            </div>
            ${
              isAdm
                ? `
              <div class="field">
                <label class="field-label">Enfermaria</label>
                <select class="select select-sm" id="rep-ward">
                  <option value="all">Todas as enfermarias</option>
                  ${s.wards.map((w) => `<option value="${esc(w.id)}" ${reportFilters.wardId === w.id ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
                </select>
              </div>
            `
                : ''
            }
            <div class="field">
              <label class="field-label">Operação Movimentada</label>
              <select class="select select-sm" id="rep-mov-type">
                <option value="all" ${reportFilters.movementType === 'all' ? 'selected' : ''}>Todas as operações</option>
                <option value="entrada" ${reportFilters.movementType === 'entrada' ? 'selected' : ''}>Entrada</option>
                <option value="consumo" ${reportFilters.movementType === 'consumo' ? 'selected' : ''}>Consumo / Saída</option>
                <option value="transferencia_entrada" ${reportFilters.movementType === 'transferencia_entrada' ? 'selected' : ''}>Transferência (Entrada)</option>
                <option value="transferencia_saida" ${reportFilters.movementType === 'transferencia_saida' ? 'selected' : ''}>Transferência (Saída)</option>
                <option value="ajuste" ${reportFilters.movementType === 'ajuste' ? 'selected' : ''}>Ajuste</option>
                <option value="perda" ${reportFilters.movementType === 'perda' ? 'selected' : ''}>Perda</option>
                <option value="descarte" ${reportFilters.movementType === 'descarte' ? 'selected' : ''}>Descarte</option>
                <option value="estorno" ${reportFilters.movementType === 'estorno' ? 'selected' : ''}>Estorno</option>
              </select>
            </div>
            <div class="field">
              <label class="field-label">Categoria</label>
              <select class="select select-sm" id="rep-cat">
                <option value="">Todas as categorias</option>
                ${s.categories.map((c) => `<option value="${esc(c.id)}" ${reportFilters.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label class="field-label">Produto</label>
              <select class="select select-sm" id="rep-prod">
                <option value="">Todos os produtos</option>
                ${s.catalogProducts.map((p) => `<option value="${esc(p.id)}" ${reportFilters.catalogProductId === p.id ? 'selected' : ''}>[${esc(p.internalCode)}] ${esc(p.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label class="field-label">Técnica</label>
              <select class="select select-sm" id="rep-tech">
                <option value="">Todas as profissionais</option>
                ${s.technicians.map((t) => `<option value="${esc(t.id)}" ${reportFilters.technicianId === t.id ? 'selected' : ''}>${esc(t.fullName)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label class="field-label">Plantão</label>
              <select class="select select-sm" id="rep-shift">
                <option value="">Todos os plantões</option>
                ${SHIFT_TYPES.map((st) => `<option value="${esc(st)}" ${reportFilters.shiftType === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label class="field-label">Data Inicial</label>
              <input type="date" class="input input-sm" id="rep-start" value="${esc(reportFilters.startDate)}" />
            </div>
            <div class="field">
              <label class="field-label">Data Final</label>
              <input type="date" class="input input-sm" id="rep-end" value="${esc(reportFilters.endDate)}" />
            </div>
            <div class="field">
              <label class="field-label">Estado (Aberto / Fechado)</label>
              <select class="select select-sm" id="rep-stock-state">
                <option value="all" ${reportFilters.stockState === 'all' ? 'selected' : ''}>Todos (Aberto e Fechado)</option>
                <option value="closed" ${reportFilters.stockState === 'closed' ? 'selected' : ''}>Fechado</option>
                <option value="opened" ${reportFilters.stockState === 'opened' ? 'selected' : ''}>Aberto</option>
              </select>
            </div>
            <div class="field">
              <label class="field-label">Lote</label>
              <input class="input input-sm" id="rep-lot" value="${esc(reportFilters.lotNumber)}" placeholder="Filtrar número de lote..." />
            </div>
          </div>
        </div>
      </div>

      ${
        sum
          ? `
        <section class="grid grid-kpi-5">
          <div class="kpi-card">
            <div class="kpi-label">Registros Movimentados</div>
            <div class="kpi-value">${formatNum(sum.totalOps)}</div>
            <div class="kpi-foot">Total filtrado: ${formatNum(sum.totalMovimentadoQty)} unid.</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Entradas / Transf. In</div>
            <div class="kpi-value text-success">${formatNum(sum.entradasQty)}</div>
            <div class="kpi-foot">Unidades adicionadas</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Consumo / Saídas</div>
            <div class="kpi-value">${formatNum(sum.consumosQty)}</div>
            <div class="kpi-foot">Unidades utilizadas</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Transf. Saída / Ajustes</div>
            <div class="kpi-value">${formatNum(sum.transferenciasQty + sum.ajustesQty)}</div>
            <div class="kpi-foot">Transf: ${formatNum(sum.transferenciasQty)} | Aj: ${formatNum(sum.ajustesQty)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Perdas / Descartes / Estornos</div>
            <div class="kpi-value text-warning">${formatNum(sum.perdasDescartesQty + sum.estornosQty)}</div>
            <div class="kpi-foot">Perda/Desc: ${formatNum(sum.perdasDescartesQty)} | Est: ${formatNum(sum.estornosQty)}</div>
          </div>
        </section>

        <section class="grid grid-3">
          <div class="kpi-card" data-tone="navy">
            <div class="kpi-label">Qntd que recebeu</div>
            <div class="kpi-value">${formatNum(sum.saldoTotalGeralQty)}</div>
            <div class="kpi-foot">Geral antes das retiradas • Fech: ${formatNum(sum.saldoTotalGeralClosedQty)} | Ab: ${formatNum(sum.saldoTotalGeralOpenedQty)}</div>
          </div>
          <div class="kpi-card" data-tone="warning">
            <div class="kpi-label">Quantidade utilizada</div>
            <div class="kpi-value">${formatNum(sum.qtdJaTiradaQty)}</div>
            <div class="kpi-foot">Consumo: ${formatNum(sum.consumosQty)} | Outras saídas: ${formatNum(sum.transferenciasQty + sum.perdasDescartesQty)}</div>
          </div>
          <div class="kpi-card" data-tone="teal">
            <div class="kpi-label">Saldo atual</div>
            <div class="kpi-value">${formatNum(sum.qtdFinalQty)}</div>
            <div class="kpi-foot">Restante • Fechado: ${formatNum(sum.qtdFinalClosedQty)} | Aberto: ${formatNum(sum.qtdFinalOpenedQty)}</div>
          </div>
        </section>
      `
          : ''
      }

      ${
        reportData.consolidated
          ? reportData.consolidated.sections
              .map(
                (sec) => `
          <div class="card">
            <div class="card-header" style="flex-wrap:wrap;gap:8px">
              <div>
                <div class="card-title"><i data-lucide="building-2" style="width:16px;height:16px"></i>${esc(sec.wardName)}${sec.wardCode ? ` (${esc(sec.wardCode)})` : ''} — ${esc(reportData.consolidated.periodLabel)}</div>
                <div class="text-muted" style="font-size:12px;margin-top:2px">${esc(sec.summaryText)}</div>
              </div>
              <span class="badge badge-navy">${sec.summary.totalItems} item(ns)</span>
            </div>
            <div class="table-wrap report-table-wrap">
              <table class="data-table report-table">
                <thead>
                  <tr>
                    ${reportData.consolidated.columns.map((c) => `<th>${esc(c)}</th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${
                    sec.rows.length === 0
                      ? `<tr><td colspan="${reportData.consolidated.columns.length}" class="text-muted" style="text-align:center;padding:24px">Nenhum produto cadastrado nesta enfermaria.</td></tr>`
                      : sec.rows
                          .map(
                            (row) => `
                      <tr>
                        ${row
                          .map((cell, idx) => `<td data-label="${esc(reportData.consolidated.columns[idx] || '')}">${esc(cell)}</td>`)
                          .join('')}
                      </tr>`
                          )
                          .join('')
                  }
                </tbody>
              </table>
            </div>
          </div>
        `
              )
              .join('')
          : `
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i data-lucide="table" style="width:16px;height:16px"></i>${esc(reportData.title)}</div>
          <span class="badge badge-navy">${reportData.rows.length} linha(s)</span>
        </div>
        <div class="table-wrap report-table-wrap">
          <table class="data-table report-table">
            <thead>
              <tr>
                ${reportData.columns.map((c) => `<th>${esc(c)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${
                reportData.rows.length === 0
                  ? `<tr><td colspan="${Math.max(1, reportData.columns.length)}" class="text-muted" style="text-align:center;padding:28px">Nenhum dado encontrado para os filtros aplicados.</td></tr>`
                  : reportData.rows
                      .map(
                        (row) => `
                  <tr>
                    ${row
                      .map((cell, idx) => {
                        const colName = reportData.columns[idx] || '';
                        const isBalanceCol =
                          colName === 'Qntd que recebeu' ||
                          colName === 'Quantidade utilizada' ||
                          colName === 'Saldo atual';
                        return `<td data-label="${esc(colName)}" class="${isBalanceCol ? 'report-balance-cell' : ''}">${esc(cell)}</td>`;
                      })
                      .join('')}
                  </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
      `
      }
    </div>
  `;

  const bindFilter = (selector, key, evt = 'change') => {
    container.querySelector(selector)?.addEventListener(evt, (e) => {
      reportFilters[key] = e.target.value;
      renderReportsView(container);
    });
  };

  bindFilter('#rep-type', 'reportId');
  bindFilter('#rep-ward', 'wardId');
  bindFilter('#rep-mov-type', 'movementType');
  bindFilter('#rep-stock-state', 'stockState');
  bindFilter('#rep-cat', 'categoryId');
  bindFilter('#rep-prod', 'catalogProductId');
  bindFilter('#rep-tech', 'technicianId');
  bindFilter('#rep-shift', 'shiftType');
  bindFilter('#rep-start', 'startDate');
  bindFilter('#rep-end', 'endDate');

  container.querySelector('#rep-lot')?.addEventListener('input', (e) => {
    reportFilters.lotNumber = e.target.value;
    renderReportsView(container);
    const inp = container.querySelector('#rep-lot');
    inp.focus();
    inp.setSelectionRange(reportFilters.lotNumber.length, reportFilters.lotNumber.length);
  });

  container.querySelector('#btn-clear-rep-filters')?.addEventListener('click', () => {
    const keepReportId = reportFilters.reportId;
    reportFilters = { ...defaultFilters(), reportId: keepReportId };
    renderReportsView(container);
  });

  container.querySelector('#btn-export-excel')?.addEventListener('click', () => {
    exportReportToExcel(reportData, `vfas-control-${reportFilters.reportId}`);
    toast('Relatório exportado em Excel (.xlsx).', 'success');
  });

  container.querySelector('#btn-export-pdf')?.addEventListener('click', () => {
    exportReportToPDF(reportData, `vfas-control-${reportFilters.reportId}`);
    toast('Relatório exportado em PDF institucional.', 'success');
  });
}
