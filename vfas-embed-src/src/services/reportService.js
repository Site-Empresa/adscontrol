import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { collection, getDocs, orderBy, query, Timestamp, where } from 'firebase/firestore';
import { db } from '../firebase/config.js';
import {
  getAllLotsFlat,
  getAllMovementsFlat,
  getAllPhysicalAuditsFlat,
  getAllWardProductsFlat,
  getState
} from '../state/store.js';
import { formatDate, formatDateTime, formatNum, normalizeStr, toDate } from '../utils/format.js';
import { computeLotExpiryStatus, REPLENISHMENT_STATUS_META } from './domain.js';

export const REPORT_DEFINITIONS = [
  { id: 'fechamento_enfermarias', label: 'Fechamento por enfermaria (lista consolidada)' },
  { id: 'movimentacao_geral', label: 'Movimentação completa (tudo movimentado)' },
  { id: 'consumo_diario', label: 'Movimentações e consumo diário' },
  { id: 'consumo_semanal', label: 'Movimentações e consumo semanal' },
  { id: 'consumo_mensal', label: 'Movimentações e consumo mensal' },
  { id: 'mais_utilizados', label: 'Produtos mais movimentados / utilizados' },
  { id: 'menos_utilizados', label: 'Produtos menos movimentados / utilizados' },
  { id: 'consumo_tecnica', label: 'Movimentações e consumo por técnica' },
  { id: 'consumo_enfermaria', label: 'Movimentações e consumo por enfermaria' },
  { id: 'estoque_atual', label: 'Estoque atual' },
  { id: 'historico_entradas', label: 'Histórico de entradas' },
  { id: 'historico_saidas', label: 'Histórico de saídas' },
  { id: 'produtos_vencidos', label: 'Produtos vencidos' },
  { id: 'validade_proxima', label: 'Produtos próximos do vencimento' },
  { id: 'perdas', label: 'Perdas' },
  { id: 'descartes', label: 'Descartes' },
  { id: 'divergencias', label: 'Divergências' },
  { id: 'solicitacoes', label: 'Solicitações' }
];

const MOVEMENT_TYPE_LABELS = {
  entrada: 'Entrada',
  consumo: 'Consumo / Saída',
  transferencia_entrada: 'Transferência (Entrada)',
  transferencia_saida: 'Transferência (Saída)',
  ajuste: 'Ajuste',
  perda: 'Perda',
  descarte: 'Descarte',
  estorno: 'Estorno'
};

export function formatMovementTypeLabel(type) {
  return MOVEMENT_TYPE_LABELS[type] || String(type || 'Movimentação');
}

function matchDateRange(val, startDate, endDate) {
  if (!startDate && !endDate) return true;
  const d = toDate(val);
  if (!d) return false;
  if (startDate) {
    const start = new Date(`${startDate}T00:00:00`);
    if (d < start) return false;
  }
  if (endDate) {
    const end = new Date(`${endDate}T23:59:59.999`);
    if (d > end) return false;
  }
  return true;
}

function getCategoryByProduct(productId, s) {
  return s.catalogProducts.find((c) => c.id === productId)?.categoryId || '';
}

function round3(val) {
  return Math.round(Number(val || 0) * 1000) / 1000;
}

export function isOpenInUseZeroMovement(m) {
  return Boolean(m && m.type === 'consumo' && m.stateAction === 'opened_out' && Number(m.quantity ?? 0) === 0);
}

export function formatMovementStateBadge(m) {
  if (!m) return '—';
  const qty = Number(m.quantity ?? 0);
  const dClosed = round3(Number(m.newClosed ?? 0) - Number(m.previousClosed ?? 0));
  const dOpened = round3(Number(m.newOpened ?? 0) - Number(m.previousOpened ?? 0));

  switch (m.stateAction) {
    case 'open_unit':
      return 'Abriu fechada → Aberta';
    case 'opened_out':
      return qty === 0 ? 'Consumindo Aberto (Em uso • Qtd 0)' : 'Consumindo Aberto (Em uso)';
    case 'opened_in':
      return 'Entrada Aberta';
    case 'fraction_out':
      return 'Consumindo Aberto (Fracionado)';
    case 'closed_out':
      return 'Consumindo Fechado';
    case 'closed_in':
      return 'Entrada Fechada';
    default:
      if (m.type === 'consumo') {
        if (dOpened < 0 && dClosed < 0) return 'Consumindo Aberto e Fechado';
        if (dOpened < 0) return 'Consumindo Aberto (Em uso)';
        if (dClosed < 0) return 'Consumindo Fechado';
      }
      if (dOpened !== 0 && dClosed !== 0) return 'Aberto e Fechado';
      if (dOpened !== 0) return 'Aberto';
      if (dClosed !== 0) return 'Fechado';
      return 'Padrão';
  }
}

export function matchesStockStateFilter(m, stockState) {
  if (!stockState || stockState === 'all') return true;
  const hasClosedOpened = m.newClosed !== undefined || m.newOpened !== undefined;
  const dClosed = hasClosedOpened ? round3(Number(m.newClosed ?? 0) - Number(m.previousClosed ?? 0)) : 0;
  const dOpened = hasClosedOpened ? round3(Number(m.newOpened ?? 0) - Number(m.previousOpened ?? 0)) : 0;

  if (stockState === 'opened') {
    return ['opened_in', 'opened_out', 'open_unit', 'fraction_out'].includes(m.stateAction) || dOpened !== 0;
  }
  if (stockState === 'closed') {
    return ['closed_in', 'closed_out'].includes(m.stateAction) || dClosed !== 0;
  }
  return true;
}

function getStockBalanceForState(wp, stockState) {
  if (!wp) return 0;
  if (stockState === 'closed') return round3(wp.closedQty);
  if (stockState === 'opened') return round3(wp.openedQty);
  return round3(wp.totalQty);
}

function getMovementNewBalanceForState(m, stockState) {
  if (!m) return 0;
  if (stockState === 'closed' && m.newClosed !== undefined) return round3(m.newClosed);
  if (stockState === 'opened' && m.newOpened !== undefined) return round3(m.newOpened);
  return round3(m.newTotal);
}

function computeStockTotalsSnapshot(filters, s) {
  const byWardProductMap = new Map();
  let closedQty = 0;
  let openedQty = 0;
  let fractionatedQty = 0;
  let totalQty = 0;
  let filteredStateQty = 0;

  const wps = getAllWardProductsFlat(s);
  for (const wp of wps) {
    if (wp.archivedFromActiveList) continue;
    if (filters.wardId && filters.wardId !== 'all' && wp.wardId !== filters.wardId) continue;
    if (filters.catalogProductId && wp.catalogProductId !== filters.catalogProductId) continue;
    if (filters.categoryId && wp.categoryId !== filters.categoryId) continue;

    const c = round3(wp.closedQty);
    const o = round3(wp.openedQty);
    const t = round3(wp.totalQty);
    byWardProductMap.set(`${wp.wardId}::${wp.catalogProductId}`, wp);

    if (filters.stockState === 'closed' && c <= 0) continue;
    if (filters.stockState === 'opened' && o <= 0) continue;

    closedQty += c;
    openedQty += o;
    fractionatedQty += round3(wp.fractionatedQty);
    totalQty += t;
    filteredStateQty += getStockBalanceForState(wp, filters.stockState);
  }

  return {
    closedQty: round3(closedQty),
    openedQty: round3(openedQty),
    fractionatedQty: round3(fractionatedQty),
    totalQty: round3(totalQty),
    filteredStateQty: round3(filteredStateQty),
    byWardProductMap
  };
}

const OUTFLOW_TYPES = new Set(['consumo', 'perda', 'descarte', 'transferencia_saida']);

function computeRemovedByItem(movements, stockState) {
  const byItem = new Map();
  const byProduct = new Map();

  for (const m of movements) {
    if (m.isReversed || !OUTFLOW_TYPES.has(m.type)) continue;
    let qty = round3(m.quantity);
    if (stockState === 'closed' && m.previousClosed !== undefined && m.newClosed !== undefined) {
      qty = round3(Math.max(0, Number(m.previousClosed) - Number(m.newClosed)));
    } else if (stockState === 'opened' && m.previousOpened !== undefined && m.newOpened !== undefined) {
      qty = round3(Math.max(0, Number(m.previousOpened) - Number(m.newOpened)));
    }

    const itemKey = `${m.wardId}::${m.catalogProductId}`;
    byItem.set(itemKey, round3((byItem.get(itemKey) || 0) + qty));
    byProduct.set(m.catalogProductId, round3((byProduct.get(m.catalogProductId) || 0) + qty));
  }

  return { byItem, byProduct };
}

function resolveReceivedQty(wp, autoFallback) {
  if (wp && wp.receivedQtyOverride !== null && wp.receivedQtyOverride !== undefined) {
    const n = Number(wp.receivedQtyOverride);
    if (Number.isFinite(n) && n >= 0) return round3(n);
  }
  return round3(autoFallback);
}

function computeReportBalanceTotals(movements, stockSnapshot, stockState, isStockOnlyReport = false) {
  const { byItem: removedByItem, byProduct: removedByProduct } = computeRemovedByItem(movements, stockState);
  const itemBalances = new Map();

  if (isStockOnlyReport || movements.length === 0) {
    let qtdFinalQty = 0;
    let qtdFinalClosedQty = 0;
    let qtdFinalOpenedQty = 0;
    let qtdJaTiradaQty = 0;
    let saldoTotalGeralQty = 0;

    for (const [key, wp] of stockSnapshot.byWardProductMap.entries()) {
      const c = round3(wp.closedQty);
      const o = round3(wp.openedQty);
      if (stockState === 'closed' && c <= 0) continue;
      if (stockState === 'opened' && o <= 0) continue;

      const finalQty = getStockBalanceForState(wp, stockState);
      const removedQty = round3(removedByItem.get(key) || 0);
      const generalQty = resolveReceivedQty(wp, finalQty + removedQty);

      itemBalances.set(key, { qtdFinal: finalQty, qtdTirada: removedQty, saldoTotalGeral: generalQty });
      qtdFinalQty += finalQty;
      qtdFinalClosedQty += c;
      qtdFinalOpenedQty += o;
      qtdJaTiradaQty += removedQty;
      saldoTotalGeralQty += generalQty;
    }

    return {
      itemBalances,
      removedByItem,
      removedByProduct,
      qtdJaTiradaQty: round3(qtdJaTiradaQty),
      qtdFinalQty: round3(qtdFinalQty),
      qtdFinalClosedQty: round3(qtdFinalClosedQty),
      qtdFinalOpenedQty: round3(qtdFinalOpenedQty),
      saldoTotalGeralQty: round3(saldoTotalGeralQty),
      saldoTotalGeralClosedQty: round3(qtdFinalClosedQty + (stockState === 'opened' ? 0 : qtdJaTiradaQty)),
      saldoTotalGeralOpenedQty: round3(qtdFinalOpenedQty + (stockState === 'opened' ? qtdJaTiradaQty : 0))
    };
  }

  const latestByItem = new Map();
  movements.forEach((m, idx) => {
    const key = `${m.wardId}::${m.catalogProductId}`;
    const ts = toDate(m.createdAt)?.getTime() || 0;
    const prev = latestByItem.get(key);
    if (!prev || ts > prev.ts || (ts === prev.ts && idx > prev.idx)) {
      latestByItem.set(key, { m, ts, idx });
    }
  });

  let qtdFinalQty = 0;
  let qtdFinalClosedQty = 0;
  let qtdFinalOpenedQty = 0;
  let qtdJaTiradaQty = 0;
  let saldoTotalGeralQty = 0;

  for (const [key, { m }] of latestByItem.entries()) {
    const wp = stockSnapshot.byWardProductMap.get(key);
    const finalQty = getMovementNewBalanceForState(m, stockState);
    const removedQty = round3(removedByItem.get(key) || 0);
    const generalQty = resolveReceivedQty(wp, finalQty + removedQty);

    itemBalances.set(key, { qtdFinal: finalQty, qtdTirada: removedQty, saldoTotalGeral: generalQty });
    qtdFinalQty += finalQty;
    qtdJaTiradaQty += removedQty;
    saldoTotalGeralQty += generalQty;

    if (m.newClosed !== undefined || m.newOpened !== undefined) {
      qtdFinalClosedQty += round3(m.newClosed);
      qtdFinalOpenedQty += round3(m.newOpened);
    } else {
      qtdFinalClosedQty += round3(m.newTotal);
    }
  }

  return {
    itemBalances,
    removedByItem,
    removedByProduct,
    qtdJaTiradaQty: round3(qtdJaTiradaQty),
    qtdFinalQty: round3(qtdFinalQty),
    qtdFinalClosedQty: round3(qtdFinalClosedQty),
    qtdFinalOpenedQty: round3(qtdFinalOpenedQty),
    saldoTotalGeralQty: round3(saldoTotalGeralQty),
    saldoTotalGeralClosedQty: round3(qtdFinalClosedQty + (stockState === 'opened' ? 0 : qtdJaTiradaQty)),
    saldoTotalGeralOpenedQty: round3(qtdFinalOpenedQty + (stockState === 'opened' ? qtdJaTiradaQty : 0))
  };
}

export function filterMovements(filters, s) {
  const all = getAllMovementsFlat(s);
  return all.filter((m) => {
    if (filters.wardId && filters.wardId !== 'all' && m.wardId !== filters.wardId) return false;
    if (filters.catalogProductId && m.catalogProductId !== filters.catalogProductId) return false;
    if (filters.technicianId && m.technicianId !== filters.technicianId) return false;
    if (filters.movementType && filters.movementType !== 'all' && m.type !== filters.movementType) return false;
    if (filters.stockState && filters.stockState !== 'all' && !matchesStockStateFilter(m, filters.stockState)) return false;
    if (filters.shiftType && !normalizeStr(m.shiftLabel).includes(normalizeStr(filters.shiftType))) return false;
    if (filters.categoryId && getCategoryByProduct(m.catalogProductId, s) !== filters.categoryId) return false;
    if (filters.lotNumber && !normalizeStr(m.lotNumber).includes(normalizeStr(filters.lotNumber))) return false;
    if (!matchDateRange(m.createdAt, filters.startDate, filters.endDate)) return false;
    return true;
  });
}

export function summarizeFilteredMovements(movements) {
  const summary = {
    totalOps: movements.length,
    entradasQty: 0,
    consumosQty: 0,
    transferenciasQty: 0,
    ajustesQty: 0,
    perdasDescartesQty: 0,
    estornosQty: 0,
    totalMovimentadoQty: 0
  };

  for (const m of movements) {
    const qty = Number(m.quantity || 0);
    if (m.type === 'estorno') {
      summary.estornosQty += qty;
      summary.totalMovimentadoQty += qty;
      continue;
    }
    if (m.isReversed) continue;

    summary.totalMovimentadoQty += qty;
    if (m.type === 'entrada' || m.type === 'transferencia_entrada') {
      summary.entradasQty += qty;
    } else if (m.type === 'consumo') {
      summary.consumosQty += qty;
    } else if (m.type === 'transferencia_saida') {
      summary.transferenciasQty += qty;
    } else if (m.type === 'ajuste') {
      summary.ajustesQty += qty;
    } else if (m.type === 'perda' || m.type === 'descarte') {
      summary.perdasDescartesQty += qty;
    }
  }

  for (const k of Object.keys(summary)) {
    if (k !== 'totalOps') {
      summary[k] = Math.round(summary[k] * 1000) / 1000;
    }
  }
  return summary;
}

const REPORT_BALANCE_COLUMNS = ['Qntd que recebeu', 'Quantidade utilizada', 'Saldo atual'];

function formatSummaryLine(summary) {
  const base = `Operações: ${summary.totalOps} | Entradas: ${formatNum(summary.entradasQty)} | Consumo: ${formatNum(summary.consumosQty)} | Transf.: ${formatNum(summary.transferenciasQty)} | Ajustes: ${formatNum(summary.ajustesQty)} | Perdas/Descartes: ${formatNum(summary.perdasDescartesQty)} | Estornos: ${formatNum(summary.estornosQty)}`;
  if (summary.saldoTotalGeralQty !== undefined) {
    return `${base} | Qntd que recebeu: ${formatNum(summary.saldoTotalGeralQty)} | Quantidade utilizada: ${formatNum(summary.qtdJaTiradaQty)} | Saldo atual: ${formatNum(summary.qtdFinalQty)} (Fech: ${formatNum(summary.qtdFinalClosedQty)} / Ab: ${formatNum(summary.qtdFinalOpenedQty)})`;
  }
  return base;
}

function getPeriodLabel(val, mode) {
  const d = toDate(val);
  if (!d) return '—';
  if (mode === 'day') {
    return d.toLocaleDateString('pt-BR');
  }
  if (mode === 'month') {
    return `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }
  const copy = new Date(d);
  const day = copy.getDay();
  const diff = copy.getDate() - day + (day === 0 ? -6 : 1);
  copy.setDate(diff);
  return `Sem. ${copy.toLocaleDateString('pt-BR')}`;
}

function formatQuantityFinalCell(m, stockState) {
  const finalQty = getMovementNewBalanceForState(m, stockState);
  if (m.newClosed !== undefined || m.newOpened !== undefined) {
    return `${formatNum(finalQty)} ${m.unit} (F:${formatNum(m.newClosed)} A:${formatNum(m.newOpened)})`;
  }
  return `${formatNum(finalQty)} ${m.unit}`;
}

function getMovementItemBalanceCells(m, balanceTotals, stockState) {
  const key = `${m.wardId}::${m.catalogProductId}`;
  const agg = balanceTotals.itemBalances.get(key) || {
    saldoTotalGeral: round3(m.newTotal),
    qtdTirada: 0
  };
  return {
    saldoTotalGeral: `${formatNum(agg.saldoTotalGeral)} ${m.unit}`,
    qtdJaTirada: `${formatNum(agg.qtdTirada)} ${m.unit}`,
    quantidadeFinal: formatQuantityFinalCell(m, stockState)
  };
}

function buildDetailedMovementRows(movements, balanceTotals, stockState, includePeriodMode = null) {
  return movements.map((m) => {
    const productLabel = m.internalCode ? `[${m.internalCode}] ${m.productName}` : m.productName;
    const lotLabel = `${m.lotNumber || 'S/L'}${m.expiryDate ? ` • Val: ${formatDate(m.expiryDate)}` : ''}`;
    const techShift = m.shiftLabel ? `${m.technicianName} • ${m.shiftLabel}` : m.technicianName;
    const obsStatus = m.isReversed
      ? `${m.observation ? `${m.observation} ` : ''}[ESTORNADA${m.reversedBy ? ` por ${m.reversedBy}` : ''}]`
      : m.observation || 'Confirmada';
    const cells = getMovementItemBalanceCells(m, balanceTotals, stockState);

    const base = [
      formatDateTime(m.createdAt),
      m.wardName,
      formatMovementTypeLabel(m.type),
      formatMovementStateBadge(m),
      productLabel,
      lotLabel,
      cells.saldoTotalGeral,
      cells.qtdJaTirada,
      cells.quantidadeFinal,
      techShift,
      obsStatus
    ];
    return includePeriodMode ? [getPeriodLabel(m.createdAt, includePeriodMode), ...base] : base;
  });
}

function enrichSummaryWithBalances(baseSummary, movList, stockSnapshot, stockState, isStockOnlyReport = false) {
  const balanceTotals = computeReportBalanceTotals(movList, stockSnapshot, stockState, isStockOnlyReport);
  return {
    balanceTotals,
    summary: {
      ...baseSummary,
      saldoTotalGeralQty: balanceTotals.saldoTotalGeralQty,
      saldoTotalGeralClosedQty: balanceTotals.saldoTotalGeralClosedQty,
      saldoTotalGeralOpenedQty: balanceTotals.saldoTotalGeralOpenedQty,
      qtdJaTiradaQty: balanceTotals.qtdJaTiradaQty,
      qtdFinalQty: balanceTotals.qtdFinalQty,
      qtdFinalClosedQty: balanceTotals.qtdFinalClosedQty,
      qtdFinalOpenedQty: balanceTotals.qtdFinalOpenedQty
    }
  };
}

export function buildReportData(reportId, filters = {}) {
  const s = getState();
  const def = REPORT_DEFINITIONS.find((r) => r.id === reportId) || REPORT_DEFINITIONS[0];
  const now = new Date();
  const thresholds = s.settings?.expiryAlertDays || [30, 60, 90];
  const stockState = filters.stockState || 'all';

  const stockSnapshot = computeStockTotalsSnapshot(filters, s);
  const movements = filterMovements(filters, s);
  const { summary, balanceTotals } = enrichSummaryWithBalances(
    summarizeFilteredMovements(movements),
    movements,
    stockSnapshot,
    stockState,
    reportId === 'estoque_atual'
  );
  const summaryText = formatSummaryLine(summary);

  switch (reportId) {
    case 'fechamento_enfermarias': {
      const consolidated = buildWardConsolidatedSections({
        wards: s.wards,
        wardProductsByWard: s.wardProductsByWard,
        movementsByWard: s.movementsByWard,
        filters
      });
      const flatRows = [];
      for (const sec of consolidated.sections) {
        for (const r of sec.rows) {
          flatRows.push([sec.wardName, ...r]);
        }
      }
      return {
        title: `${def.label} — ${consolidated.periodLabel}`,
        summary,
        summaryText: consolidated.globalSummaryText,
        columns: ['Enfermaria', ...consolidated.columns],
        rows: flatRows,
        consolidated
      };
    }

    case 'movimentacao_geral':
      return {
        title: def.label,
        summary,
        summaryText,
        columns: [
          'Data/Hora',
          'Enfermaria',
          'Operação',
          'Aberto / Fechado',
          'Produto Movimentado',
          'Lote / Validade',
          ...REPORT_BALANCE_COLUMNS,
          'Responsável / Plantão',
          'Observação / Status'
        ],
        rows: buildDetailedMovementRows(movements, balanceTotals, stockState)
      };

    case 'consumo_diario':
    case 'consumo_semanal':
    case 'consumo_mensal': {
      const mode = reportId === 'consumo_diario' ? 'day' : reportId === 'consumo_semanal' ? 'week' : 'month';
      const periodHeader = mode === 'day' ? 'Dia' : mode === 'week' ? 'Semana' : 'Mês/Ano';
      return {
        title: def.label,
        summary,
        summaryText,
        columns: [
          periodHeader,
          'Data/Hora',
          'Enfermaria',
          'Operação',
          'Aberto / Fechado',
          'Produto Movimentado',
          'Lote / Validade',
          ...REPORT_BALANCE_COLUMNS,
          'Responsável / Plantão',
          'Observação / Status'
        ],
        rows: buildDetailedMovementRows(movements, balanceTotals, stockState, mode)
      };
    }

    case 'mais_utilizados':
    case 'menos_utilizados': {
      const map = new Map();
      const wps = getAllWardProductsFlat(s).filter((wp) => {
        if (filters.wardId && filters.wardId !== 'all' && wp.wardId !== filters.wardId) return false;
        if (filters.catalogProductId && wp.catalogProductId !== filters.catalogProductId) return false;
        if (filters.categoryId && wp.categoryId !== filters.categoryId) return false;
        if (stockState === 'closed' && Number(wp.closedQty || 0) <= 0) return false;
        if (stockState === 'opened' && Number(wp.openedQty || 0) <= 0) return false;
        return wp.active && !wp.archivedFromActiveList;
      });
      for (const wp of wps) {
        const cur = map.get(wp.catalogProductId) || {
          code: wp.internalCode,
          name: wp.productName,
          category: wp.categoryName,
          unit: wp.unit,
          entradas: 0,
          consumo: 0,
          transfSaida: 0,
          ajustes: 0,
          perdasDescartes: 0,
          estornos: 0,
          totalMov: 0,
          qtdTirada: 0,
          qtdFinal: 0,
          ops: 0
        };
        cur.qtdFinal = round3(cur.qtdFinal + getStockBalanceForState(wp, stockState));
        map.set(wp.catalogProductId, cur);
      }

      for (const m of movements) {
        const cur = map.get(m.catalogProductId) || {
          code: m.internalCode,
          name: m.productName,
          category: m.categoryName,
          unit: m.unit,
          entradas: 0,
          consumo: 0,
          transfSaida: 0,
          ajustes: 0,
          perdasDescartes: 0,
          estornos: 0,
          totalMov: 0,
          qtdTirada: 0,
          qtdFinal: 0,
          ops: 0
        };
        const qty = Number(m.quantity || 0);
        cur.ops += 1;
        if (m.type === 'estorno') {
          cur.estornos += qty;
          cur.totalMov += qty;
        } else if (!m.isReversed) {
          cur.totalMov += qty;
          if (m.type === 'entrada' || m.type === 'transferencia_entrada') cur.entradas += qty;
          else if (m.type === 'consumo') cur.consumo += qty;
          else if (m.type === 'transferencia_saida') cur.transfSaida += qty;
          else if (m.type === 'ajuste') cur.ajustes += qty;
          else if (m.type === 'perda' || m.type === 'descarte') cur.perdasDescartes += qty;
          if (OUTFLOW_TYPES.has(m.type)) {
            cur.qtdTirada = round3(cur.qtdTirada + qty);
          }
        }
        map.set(m.catalogProductId, cur);
      }

      const list = Array.from(map.values()).sort((a, b) =>
        reportId === 'mais_utilizados' ? b.totalMov - a.totalMov : a.totalMov - b.totalMov
      );
      return {
        title: def.label,
        summary,
        summaryText,
        columns: [
          'Produto',
          'Categoria',
          'Unid.',
          'Entradas',
          'Consumo',
          'Transf. / Aj.',
          'Perdas / Est.',
          'Total Movimentado',
          ...REPORT_BALANCE_COLUMNS,
          'Ops'
        ],
        rows: list.map((x) => [
          x.code ? `[${x.code}] ${x.name}` : x.name,
          x.category || '—',
          x.unit,
          formatNum(x.entradas),
          formatNum(x.consumo),
          `${formatNum(x.transfSaida)} / ${formatNum(x.ajustes)}`,
          `${formatNum(x.perdasDescartes)} / ${formatNum(x.estornos)}`,
          formatNum(x.totalMov),
          formatNum(round3(x.qtdFinal + x.qtdTirada)),
          formatNum(x.qtdTirada),
          formatNum(x.qtdFinal),
          String(x.ops)
        ])
      };
    }

    case 'consumo_tecnica': {
      const sorted = [...movements].sort((a, b) =>
        String(a.technicianName || '').localeCompare(String(b.technicianName || ''), 'pt-BR')
      );
      return {
        title: def.label,
        summary,
        summaryText,
        columns: [
          'Profissional / Plantão',
          'Enfermaria',
          'Data/Hora',
          'Operação',
          'Aberto / Fechado',
          'Produto / Lote',
          ...REPORT_BALANCE_COLUMNS,
          'Observação / Status'
        ],
        rows: sorted.map((m) => {
          const cells = getMovementItemBalanceCells(m, balanceTotals, stockState);
          const profLabel = `${m.technicianName}${m.shiftLabel ? ` • ${m.shiftLabel}` : ''}`;
          const prodLot = `${m.productName}${m.lotNumber ? ` (${m.lotNumber})` : ''}`;
          const obsStatus = m.isReversed ? `${m.observation ? `${m.observation} ` : ''}[ESTORNADA]` : m.observation || 'Confirmada';
          return [
            profLabel,
            m.wardName,
            formatDateTime(m.createdAt),
            formatMovementTypeLabel(m.type),
            formatMovementStateBadge(m),
            prodLot,
            cells.saldoTotalGeral,
            cells.qtdJaTirada,
            cells.quantidadeFinal,
            obsStatus
          ];
        })
      };
    }

    case 'consumo_enfermaria': {
      const sorted = [...movements].sort((a, b) =>
        String(a.wardName || '').localeCompare(String(b.wardName || ''), 'pt-BR')
      );
      return {
        title: def.label,
        summary,
        summaryText,
        columns: [
          'Enfermaria',
          'Data/Hora',
          'Operação',
          'Aberto / Fechado',
          'Produto / Lote',
          ...REPORT_BALANCE_COLUMNS,
          'Responsável / Plantão',
          'Observação / Status'
        ],
        rows: sorted.map((m) => {
          const cells = getMovementItemBalanceCells(m, balanceTotals, stockState);
          const prodLabel = m.internalCode ? `[${m.internalCode}] ${m.productName}` : m.productName;
          const prodLot = `${prodLabel}${m.lotNumber ? ` (${m.lotNumber})` : ''}`;
          const respShift = `${m.technicianName}${m.shiftLabel ? ` • ${m.shiftLabel}` : ''}`;
          const obsStatus = m.isReversed ? `${m.observation ? `${m.observation} ` : ''}[ESTORNADA]` : m.observation || 'Confirmada';
          return [
            m.wardName,
            formatDateTime(m.createdAt),
            formatMovementTypeLabel(m.type),
            formatMovementStateBadge(m),
            prodLot,
            cells.saldoTotalGeral,
            cells.qtdJaTirada,
            cells.quantidadeFinal,
            respShift,
            obsStatus
          ];
        })
      };
    }

    case 'estoque_atual': {
      const wps = getAllWardProductsFlat(s).filter((wp) => {
        if (filters.wardId && filters.wardId !== 'all' && wp.wardId !== filters.wardId) return false;
        if (filters.catalogProductId && wp.catalogProductId !== filters.catalogProductId) return false;
        if (filters.categoryId && wp.categoryId !== filters.categoryId) return false;
        if (stockState === 'closed' && Number(wp.closedQty || 0) <= 0) return false;
        if (stockState === 'opened' && Number(wp.openedQty || 0) <= 0) return false;
        return !wp.archivedFromActiveList;
      });
      const wardNameMap = new Map(s.wards.map((w) => [w.id, w.name]));
      return {
        title: def.label,
        summary,
        summaryText,
        columns: [
          'Enfermaria',
          'Produto',
          'Fechadas',
          'Abertas',
          'Frac.',
          ...REPORT_BALANCE_COLUMNS,
          'Mín/Máx',
          'Unid.'
        ],
        rows: wps.map((wp) => {
          const key = `${wp.wardId}::${wp.catalogProductId}`;
          const qtdFinal = getStockBalanceForState(wp, stockState);
          const qtdTirada = round3(balanceTotals.removedByItem.get(key) || 0);
          const saldoGeral = round3(qtdFinal + qtdTirada);
          return [
            wardNameMap.get(wp.wardId) || wp.wardId,
            wp.internalCode ? `[${wp.internalCode}] ${wp.productName}` : wp.productName,
            formatNum(wp.closedQty),
            formatNum(wp.openedQty),
            formatNum(wp.fractionatedQty),
            formatNum(saldoGeral),
            formatNum(qtdTirada),
            formatNum(qtdFinal),
            `${formatNum(wp.minStock)} / ${formatNum(wp.maxStock)}`,
            wp.unit
          ];
        })
      };
    }

    case 'historico_entradas':
    case 'historico_saidas':
    case 'perdas':
    case 'descartes': {
      const typeFilter = {
        historico_entradas: (m) => m.type === 'entrada' || m.type === 'transferencia_entrada',
        historico_saidas: (m) => m.type === 'consumo' || m.type === 'transferencia_saida',
        perdas: (m) => m.type === 'perda',
        descartes: (m) => m.type === 'descarte'
      }[reportId];

      const filtered = movements.filter(typeFilter);
      const { summary: subSummary, balanceTotals: subTotals } = enrichSummaryWithBalances(
        summarizeFilteredMovements(filtered),
        filtered,
        stockSnapshot,
        stockState,
        false
      );
      return {
        title: def.label,
        summary: subSummary,
        summaryText: formatSummaryLine(subSummary),
        columns: [
          'Data/Hora',
          'Enfermaria',
          'Operação',
          'Aberto / Fechado',
          'Produto Movimentado',
          'Lote / Validade',
          ...REPORT_BALANCE_COLUMNS,
          'Responsável / Plantão',
          'Observação / Status'
        ],
        rows: buildDetailedMovementRows(filtered, subTotals, stockState)
      };
    }

    case 'produtos_vencidos':
    case 'validade_proxima': {
      const wardNameMap = new Map(s.wards.map((w) => [w.id, w.name]));
      const lots = getAllLotsFlat(s).filter((l) => {
        if (Number(l.totalQty || 0) <= 0) return false;
        if (filters.wardId && filters.wardId !== 'all' && l.wardId !== filters.wardId) return false;
        if (filters.catalogProductId && l.catalogProductId !== filters.catalogProductId) return false;
        if (filters.categoryId && getCategoryByProduct(l.catalogProductId, s) !== filters.categoryId) return false;
        if (filters.lotNumber && !normalizeStr(l.lotNumber).includes(normalizeStr(filters.lotNumber))) return false;
        if (stockState === 'closed' && Number(l.closedQty || 0) <= 0) return false;
        if (stockState === 'opened' && Number(l.openedQty || 0) <= 0) return false;
        const exp = computeLotExpiryStatus(l, thresholds, now);
        return reportId === 'produtos_vencidos' ? exp.isExpired : !exp.isExpired && exp.alertBucket !== null;
      });
      return {
        title: def.label,
        summary,
        summaryText,
        columns: ['Enfermaria', 'Produto', 'Lote', 'Validade', 'Fechadas', 'Abertas', 'Qntd que recebeu', 'Saldo atual', 'Unid.', 'Situação'],
        rows: lots.map((l) => {
          const exp = computeLotExpiryStatus(l, thresholds, now);
          const stateQty =
            stockState === 'closed'
              ? Number(l.closedQty || 0)
              : stockState === 'opened'
                ? Number(l.openedQty || 0)
                : Number(l.totalQty || 0);
          return [
            wardNameMap.get(l.wardId) || l.wardId,
            l.productName,
            l.lotNumber,
            l.expiryDate ? formatDate(l.expiryDate) : 'Pós-abertura',
            formatNum(l.closedQty),
            formatNum(l.openedQty),
            formatNum(l.totalQty),
            formatNum(stateQty),
            l.unit,
            exp.statusLabel
          ];
        })
      };
    }

    case 'divergencias': {
      const audits = getAllPhysicalAuditsFlat(s).filter((a) => {
        if (a.difference === 0) return false;
        if (filters.wardId && filters.wardId !== 'all' && a.wardId !== filters.wardId) return false;
        if (filters.catalogProductId && a.catalogProductId !== filters.catalogProductId) return false;
        if (filters.technicianId && a.technicianId !== filters.technicianId) return false;
        if (!matchDateRange(a.createdAt, filters.startDate, filters.endDate)) return false;
        return true;
      });
      return {
        title: def.label,
        summary,
        summaryText,
        columns: ['Data/Hora', 'Enfermaria', 'Produto', 'Lote', 'Sistema', 'Físico', 'Diferença', 'Responsável', 'Justificativa', 'Status'],
        rows: audits.map((a) => [
          formatDateTime(a.createdAt),
          a.wardName,
          a.productName,
          a.lotNumber,
          formatNum(a.systemQty),
          formatNum(a.physicalQty),
          `${a.difference > 0 ? '+' : ''}${formatNum(a.difference)}`,
          a.technicianName,
          a.justification,
          a.status
        ])
      };
    }

    case 'solicitacoes': {
      const reqs = s.replenishments.filter((r) => {
        if (filters.wardId && filters.wardId !== 'all' && r.wardId !== filters.wardId) return false;
        if (filters.catalogProductId && r.catalogProductId !== filters.catalogProductId) return false;
        if (!matchDateRange(r.createdAt, filters.startDate, filters.endDate)) return false;
        return true;
      });
      return {
        title: def.label,
        summary,
        summaryText,
        columns: ['Data', 'Enfermaria', 'Produto', 'Qtd Solicitada', 'Autorizada', 'Entregue', 'Prioridade', 'Responsável', 'Status'],
        rows: reqs.map((r) => [
          formatDateTime(r.createdAt),
          r.wardName,
          r.productName,
          `${formatNum(r.requestedQty)} ${r.unit}`,
          r.approvedQty !== null ? `${formatNum(r.approvedQty)} ${r.unit}` : '—',
          r.deliveredQty !== null ? `${formatNum(r.deliveredQty)} ${r.unit}` : '—',
          String(r.priority || '').toUpperCase(),
          r.requestedByName,
          REPLENISHMENT_STATUS_META[r.status]?.label || String(r.status || '').toUpperCase()
        ])
      };
    }

    default:
      return { title: 'Relatório', summary, summaryText, columns: [], rows: [] };
  }
}

export function formatPeriodLabel(startDate = '', endDate = '') {
  if (startDate && endDate) return `${formatDate(startDate)} a ${formatDate(endDate)}`;
  if (startDate) return `A partir de ${formatDate(startDate)}`;
  if (endDate) return `Até ${formatDate(endDate)}`;
  return 'Todo o período carregado';
}

export async function fetchWardMovementsForPeriod(wardIds = [], startDate = '', endDate = '') {
  const uniqueIds = Array.from(new Set((wardIds || []).filter(Boolean)));
  const constraints = [];
  if (startDate) {
    const start = new Date(`${startDate}T00:00:00`);
    if (!Number.isNaN(start.getTime())) {
      constraints.push(where('createdAt', '>=', Timestamp.fromDate(start)));
    }
  }
  if (endDate) {
    const end = new Date(`${endDate}T23:59:59.999`);
    if (!Number.isNaN(end.getTime())) {
      constraints.push(where('createdAt', '<=', Timestamp.fromDate(end)));
    }
  }
  constraints.push(orderBy('createdAt', 'desc'));

  const result = {};
  await Promise.all(
    uniqueIds.map(async (wid) => {
      const q = query(collection(db, 'wards', wid, 'movements'), ...constraints);
      const snap = await getDocs(q);
      result[wid] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    })
  );
  return result;
}

export function buildWardConsolidatedSections({
  wards = [],
  wardProductsByWard = {},
  movementsByWard = {},
  filters = {}
}) {
  const targetWardId = filters.wardId || 'all';
  const startDate = filters.startDate || '';
  const endDate = filters.endDate || '';
  const categoryId = filters.categoryId || '';
  const catalogProductId = filters.catalogProductId || '';
  const periodLabel = formatPeriodLabel(startDate, endDate);

  const selectedWards = (wards || [])
    .filter((w) => (targetWardId === 'all' ? w.active !== false : w.id === targetWardId))
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR'));

  const columns = [
    'Produto',
    'Categoria',
    'Unid.',
    'Recebido no Período',
    'Consumo no Período',
    'Perdas / Desc.',
    'Saldo Atual (Fech. / Ab.)',
    'Detalhes / Status'
  ];

  let globalItems = 0;
  let globalRecebido = 0;
  let globalConsumo = 0;
  let globalPerdas = 0;
  let globalSaldo = 0;

  const sections = selectedWards.map((ward) => {
    const rawWps = (wardProductsByWard[ward.id] || []).filter((wp) => {
      if (wp.archivedFromActiveList) return false;
      if (categoryId && wp.categoryId !== categoryId) return false;
      if (catalogProductId && wp.catalogProductId !== catalogProductId) return false;
      return true;
    });

    // Deduplicate strictly by catalogProductId so no product is ever repeated
    const wpByProductId = new Map();
    for (const wp of rawWps) {
      if (!wpByProductId.has(wp.catalogProductId)) {
        wpByProductId.set(wp.catalogProductId, wp);
      }
    }

    const sortedWps = Array.from(wpByProductId.values()).sort((a, b) =>
      String(a.productName || '').localeCompare(String(b.productName || ''), 'pt-BR')
    );

    const wardMovs = (movementsByWard[ward.id] || []).filter((m) => {
      if (m.isReversed || m.type === 'estorno') return false;
      if (!matchDateRange(m.createdAt, startDate, endDate)) return false;
      if (catalogProductId && m.catalogProductId !== catalogProductId) return false;
      return true;
    });

    const statsByProd = new Map();
    for (const m of wardMovs) {
      const pid = m.catalogProductId;
      if (!pid) continue;
      const cur = statsByProd.get(pid) || {
        recebido: 0,
        consumo: 0,
        openInUseCount: 0,
        perdasDescartes: 0,
        transfSaida: 0,
        ops: 0
      };
      const qty = Number(m.quantity || 0);
      cur.ops += 1;
      if (
        m.type === 'entrada' ||
        m.type === 'transferencia_entrada' ||
        (m.type === 'ajuste' && (m.stateAction === 'closed_in' || m.stateAction === 'opened_in'))
      ) {
        cur.recebido = round3(cur.recebido + qty);
      } else if (m.type === 'consumo') {
        if (isOpenInUseZeroMovement(m)) {
          cur.openInUseCount += 1;
        } else {
          cur.consumo = round3(cur.consumo + qty);
        }
      } else if (m.type === 'perda' || m.type === 'descarte') {
        cur.perdasDescartes = round3(cur.perdasDescartes + qty);
      } else if (m.type === 'transferencia_saida') {
        cur.transfSaida = round3(cur.transfSaida + qty);
      }
      statsByProd.set(pid, cur);
    }

    let totalRecebido = 0;
    let totalConsumo = 0;
    let totalPerdasDescartes = 0;
    let totalSaldoAtual = 0;
    let totalFechado = 0;
    let totalAberto = 0;
    let itemsWithConsumption = 0;

    const rows = sortedWps.map((wp) => {
      const st = statsByProd.get(wp.catalogProductId) || {
        recebido: 0,
        consumo: 0,
        openInUseCount: 0,
        perdasDescartes: 0,
        transfSaida: 0,
        ops: 0
      };

      const closedQty = round3(wp.closedQty);
      const openedQty = round3(wp.openedQty);
      const totalQty = round3(wp.totalQty);
      const minStock = Number(wp.minStock ?? 0);

      totalRecebido = round3(totalRecebido + st.recebido);
      totalConsumo = round3(totalConsumo + st.consumo);
      totalPerdasDescartes = round3(totalPerdasDescartes + st.perdasDescartes);
      totalSaldoAtual = round3(totalSaldoAtual + totalQty);
      totalFechado = round3(totalFechado + closedQty);
      totalAberto = round3(totalAberto + openedQty);
      if (st.consumo > 0 || st.openInUseCount > 0) {
        itemsWithConsumption += 1;
      }

      const consumoLabel =
        st.openInUseCount > 0
          ? st.consumo > 0
            ? `${formatNum(st.consumo)} (+${st.openInUseCount}x em uso)`
            : `0 (${st.openInUseCount}x em uso)`
          : formatNum(st.consumo);

      const statusParts = [];
      if (totalQty <= 0) {
        statusParts.push('Zerado');
      } else if (totalQty <= minStock) {
        statusParts.push('Estoque baixo');
      } else if (openedQty > 0 && closedQty === 0) {
        statusParts.push('Em uso (aberto)');
      } else {
        statusParts.push('Normal');
      }
      if (st.transfSaida > 0) {
        statusParts.push(`Transf. saída: ${formatNum(st.transfSaida)}`);
      }
      if (st.ops === 0) {
        statusParts.push('Sem mov. no período');
      }

      return [
        wp.internalCode ? `[${wp.internalCode}] ${wp.productName}` : wp.productName,
        wp.categoryName || '—',
        wp.unit || 'UN',
        formatNum(st.recebido),
        consumoLabel,
        formatNum(st.perdasDescartes),
        `${formatNum(totalQty)} (F: ${formatNum(closedQty)} / A: ${formatNum(openedQty)})`,
        statusParts.join(' • ')
      ];
    });

    globalItems += sortedWps.length;
    globalRecebido = round3(globalRecebido + totalRecebido);
    globalConsumo = round3(globalConsumo + totalConsumo);
    globalPerdas = round3(globalPerdas + totalPerdasDescartes);
    globalSaldo = round3(globalSaldo + totalSaldoAtual);

    const summary = {
      totalItems: sortedWps.length,
      itemsWithConsumption,
      totalRecebido,
      totalConsumo,
      totalPerdasDescartes,
      totalSaldoAtual,
      totalFechado,
      totalAberto
    };

    const summaryText = `Itens cadastrados: ${sortedWps.length} | Com consumo: ${itemsWithConsumption} | Recebido no período: ${formatNum(totalRecebido)} | Consumo no período: ${formatNum(totalConsumo)} | Perdas/Desc.: ${formatNum(totalPerdasDescartes)} | Saldo atual: ${formatNum(totalSaldoAtual)} (Fech: ${formatNum(totalFechado)} / Ab: ${formatNum(totalAberto)})`;

    return {
      wardId: ward.id,
      wardName: ward.name || ward.id,
      wardCode: ward.code || '',
      summary,
      summaryText,
      rows
    };
  });

  const globalSummaryText = `Enfermarias: ${sections.length} | Período: ${periodLabel} | Itens listados: ${globalItems} | Recebido: ${formatNum(globalRecebido)} | Consumo: ${formatNum(globalConsumo)} | Perdas/Desc.: ${formatNum(globalPerdas)} | Saldo atual: ${formatNum(globalSaldo)}`;

  return {
    title: 'Fechamento por Enfermaria (Lista Consolidada)',
    periodLabel,
    columns,
    sections,
    globalSummaryText
  };
}

function sanitizeSheetName(raw, usedNames) {
  const cleaned = String(raw || 'Enfermaria')
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 31) || 'Enfermaria';
  let candidate = cleaned;
  let suffix = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    const tag = ` (${suffix++})`;
    candidate = `${cleaned.slice(0, 31 - tag.length)}${tag}`;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

export function exportWardConsolidatedToExcel(consolidatedData, filenameBase = 'vfas-fechamento-enfermarias') {
  const brand = getState().settings?.institutionName || 'VFAS CONTROL';
  const wb = XLSX.utils.book_new();
  const usedNames = new Set();
  const generatedAt = formatDateTime(new Date());

  const sections = consolidatedData?.sections || [];
  if (sections.length === 0) {
    const ws = XLSX.utils.aoa_to_sheet([
      [`${brand} — Fechamento por Enfermaria`],
      ['Nenhuma enfermaria encontrada para os filtros selecionados.']
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'Resumo');
  } else {
    for (const sec of sections) {
      const sheetName = sanitizeSheetName(sec.wardName, usedNames);
      const aoa = [
        [`${brand} — Fechamento Consolidado por Enfermaria`],
        [`Enfermaria: ${sec.wardName}${sec.wardCode ? ` (${sec.wardCode})` : ''}`, `Período: ${consolidatedData.periodLabel}`, `Gerado em: ${generatedAt}`],
        [`Resumo: ${sec.summaryText}`],
        [],
        consolidatedData.columns,
        ...(sec.rows.length > 0 ? sec.rows : [['Nenhum produto cadastrado nesta enfermaria.']]),
        [],
        [
          'TOTAIS DA ENFERMARIA',
          `${sec.summary.totalItems} item(ns)`,
          '',
          formatNum(sec.summary.totalRecebido),
          formatNum(sec.summary.totalConsumo),
          formatNum(sec.summary.totalPerdasDescartes),
          `${formatNum(sec.summary.totalSaldoAtual)} (F: ${formatNum(sec.summary.totalFechado)} / A: ${formatNum(sec.summary.totalAberto)})`,
          `${sec.summary.itemsWithConsumption} item(ns) com consumo`
        ]
      ];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    }
  }

  XLSX.writeFile(wb, `${filenameBase}.xlsx`);
}

export function exportWardConsolidatedToPDF(consolidatedData, filenameBase = 'vfas-fechamento-enfermarias') {
  const brand = getState().settings?.institutionName || 'VFAS CONTROL';
  const docPdf = new jsPDF({ orientation: 'landscape' });
  const pageWidth = docPdf.internal.pageSize.getWidth();
  const generatedAt = formatDateTime(new Date());
  const sections = consolidatedData?.sections || [];

  if (sections.length === 0) {
    docPdf.setFontSize(12);
    docPdf.text(`${brand} — Nenhuma enfermaria encontrada.`, 10, 20);
    docPdf.save(`${filenameBase}.pdf`);
    return;
  }

  sections.forEach((sec, idx) => {
    if (idx > 0) docPdf.addPage();

    docPdf.setFillColor(16, 29, 45);
    docPdf.rect(0, 0, pageWidth, 24, 'F');
    docPdf.setTextColor(255, 255, 255);
    docPdf.setFontSize(12);
    docPdf.text(`${brand} — ${sec.wardName}${sec.wardCode ? ` (${sec.wardCode})` : ''}`, 8, 10);
    docPdf.setFontSize(8.5);
    docPdf.text(`Fechamento Consolidado (Lista Cadastrada sem Repetição) • Período: ${consolidatedData.periodLabel}`, 8, 17.5);
    docPdf.text(`Emitido em: ${generatedAt}`, pageWidth - 58, 17.5);

    docPdf.setTextColor(40, 50, 65);
    docPdf.setFontSize(7.8);
    const wrappedSummary = docPdf.splitTextToSize(sec.summaryText, pageWidth - 16);
    docPdf.text(wrappedSummary, 8, 29);
    const startY = 29 + wrappedSummary.length * 4 + 2;

    const bodyRows =
      sec.rows.length > 0
        ? [
            ...sec.rows,
            [
              'TOTAIS DA ENFERMARIA',
              `${sec.summary.totalItems} item(ns)`,
              '',
              formatNum(sec.summary.totalRecebido),
              formatNum(sec.summary.totalConsumo),
              formatNum(sec.summary.totalPerdasDescartes),
              `${formatNum(sec.summary.totalSaldoAtual)} (F: ${formatNum(sec.summary.totalFechado)} / A: ${formatNum(sec.summary.totalAberto)})`,
              `${sec.summary.itemsWithConsumption} com consumo`
            ]
          ]
        : [['Nenhum produto cadastrado nesta enfermaria.']];

    autoTable(docPdf, {
      startY,
      margin: { left: 6, right: 6 },
      head: [consolidatedData.columns],
      body: bodyRows,
      styles: {
        fontSize: 7.2,
        cellPadding: 1.8,
        overflow: 'linebreak'
      },
      headStyles: {
        fillColor: [24, 59, 86],
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 7.2,
        valign: 'bottom'
      },
      alternateRowStyles: { fillColor: [243, 245, 247] },
      didParseCell: (hookData) => {
        if (sec.rows.length > 0 && hookData.section === 'body' && hookData.row.index === bodyRows.length - 1) {
          hookData.cell.styles.fontStyle = 'bold';
          hookData.cell.styles.fillColor = [226, 236, 245];
        }
      }
    });
  });

  docPdf.save(`${filenameBase}.pdf`);
}

function toLocalIsoDateKey(val) {
  const d = toDate(val);
  if (!d) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function enumeratePeriodDays(startDate = '', endDate = '', movementsByWard = {}) {
  const toLabel = (iso) => {
    const [, mm, dd] = iso.split('-');
    return `${dd}/${mm}`;
  };

  let sIso = String(startDate || '').trim();
  let eIso = String(endDate || '').trim();

  if (!sIso || !eIso) {
    const allIsos = [];
    for (const list of Object.values(movementsByWard || {})) {
      for (const m of list || []) {
        const k = toLocalIsoDateKey(m.createdAt);
        if (k) allIsos.push(k);
      }
    }
    allIsos.sort();
    if (!sIso) sIso = allIsos[0] || toLocalIsoDateKey(new Date());
    if (!eIso) eIso = allIsos[allIsos.length - 1] || sIso;
  }

  const start = new Date(`${sIso}T00:00:00`);
  const end = new Date(`${eIso}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return [];
  }

  const days = [];
  const cur = new Date(start);
  const maxDays = 62;
  while (cur <= end && days.length < maxDays) {
    const iso = toLocalIsoDateKey(cur);
    days.push({ iso, label: toLabel(iso) });
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

export function buildWardDailyUsageSections({
  wards = [],
  wardProductsByWard = {},
  movementsByWard = {},
  filters = {}
}) {
  const targetWardId = filters.wardId || 'all';
  const startDate = filters.startDate || '';
  const endDate = filters.endDate || '';
  const categoryId = filters.categoryId || '';
  const catalogProductId = filters.catalogProductId || '';
  const onlyConsumed = Boolean(filters.onlyConsumed);
  const periodLabel = formatPeriodLabel(startDate, endDate);
  const days = enumeratePeriodDays(startDate, endDate, movementsByWard);
  const dayIndexByIso = new Map(days.map((d, idx) => [d.iso, idx]));

  const selectedWards = (wards || [])
    .filter((w) => (targetWardId === 'all' ? w.active !== false : w.id === targetWardId))
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR'));

  const columns = [
    'Produto',
    ...days.map((d) => d.label),
    'Dia de Pico',
    'Qntd. Recebida',
    'Qntd. Utilizada',
    'Fechados',
    'Abertos',
    'Saldo Atual'
  ];

  let globalItems = 0;
  let globalReceived = 0;
  let globalUsed = 0;
  let globalClosed = 0;
  let globalOpened = 0;

  const sections = selectedWards.map((ward) => {
    const rawWps = (wardProductsByWard[ward.id] || []).filter((wp) => {
      if (wp.archivedFromActiveList) return false;
      if (categoryId && wp.categoryId !== categoryId) return false;
      if (catalogProductId && wp.catalogProductId !== catalogProductId) return false;
      return true;
    });

    const wpByProductId = new Map();
    for (const wp of rawWps) {
      if (!wpByProductId.has(wp.catalogProductId)) {
        wpByProductId.set(wp.catalogProductId, wp);
      }
    }

    const sortedWps = Array.from(wpByProductId.values()).sort((a, b) =>
      String(a.productName || '').localeCompare(String(b.productName || ''), 'pt-BR')
    );

    const wardMovs = (movementsByWard[ward.id] || []).filter((m) => {
      if (m.isReversed || m.type === 'estorno') return false;
      if (!matchDateRange(m.createdAt, startDate, endDate)) return false;
      if (catalogProductId && m.catalogProductId !== catalogProductId) return false;
      return true;
    });

    const statsByProd = new Map();
    const ensureProdStat = (pid) => {
      let st = statsByProd.get(pid);
      if (!st) {
        st = {
          daily: new Array(days.length).fill(0),
          openUses: new Array(days.length).fill(0),
          received: 0,
          used: 0,
          openUseTotal: 0
        };
        statsByProd.set(pid, st);
      }
      return st;
    };

    for (const m of wardMovs) {
      const pid = m.catalogProductId;
      if (!pid) continue;
      const st = ensureProdStat(pid);
      const qty = Number(m.quantity || 0);
      const iso = toLocalIsoDateKey(m.createdAt);
      const dIdx = dayIndexByIso.get(iso);

      if (
        m.type === 'entrada' ||
        m.type === 'transferencia_entrada' ||
        (m.type === 'ajuste' && (m.stateAction === 'closed_in' || m.stateAction === 'opened_in'))
      ) {
        st.received = round3(st.received + qty);
      } else if (m.type === 'consumo') {
        if (isOpenInUseZeroMovement(m)) {
          st.openUseTotal += 1;
          if (dIdx !== undefined) st.openUses[dIdx] += 1;
        } else {
          st.used = round3(st.used + qty);
          if (dIdx !== undefined) st.daily[dIdx] = round3(st.daily[dIdx] + qty);
        }
      }
    }

    const dayTotals = new Array(days.length).fill(0);
    let totalReceived = 0;
    let totalUsed = 0;
    let totalClosed = 0;
    let totalOpened = 0;
    let totalBalance = 0;
    let itemsWithConsumption = 0;

    const itemRows = [];
    for (const wp of sortedWps) {
      const st = statsByProd.get(wp.catalogProductId) || {
        daily: new Array(days.length).fill(0),
        openUses: new Array(days.length).fill(0),
        received: 0,
        used: 0,
        openUseTotal: 0
      };

      if (onlyConsumed && st.used <= 0 && st.openUseTotal <= 0) {
        continue;
      }

      const closedQty = round3(wp.closedQty);
      const openedQty = round3(wp.openedQty);
      const totalQty = round3(wp.totalQty);

      totalReceived = round3(totalReceived + st.received);
      totalUsed = round3(totalUsed + st.used);
      totalClosed = round3(totalClosed + closedQty);
      totalOpened = round3(totalOpened + openedQty);
      totalBalance = round3(totalBalance + totalQty);
      if (st.used > 0 || st.openUseTotal > 0) itemsWithConsumption += 1;

      let peakIdx = -1;
      let peakVal = 0;
      let peakIsOpen = false;
      if (st.used > 0) {
        st.daily.forEach((v, idx) => {
          dayTotals[idx] = round3(dayTotals[idx] + v);
          if (v > peakVal) {
            peakVal = v;
            peakIdx = idx;
          }
        });
      } else if (st.openUseTotal > 0) {
        peakIsOpen = true;
        st.openUses.forEach((v, idx) => {
          if (v > peakVal) {
            peakVal = v;
            peakIdx = idx;
          }
        });
      }

      const peakLabel =
        peakIdx >= 0
          ? peakIsOpen
            ? `${days[peakIdx].label} (${peakVal}x)`
            : `${days[peakIdx].label} (${formatNum(peakVal)})`
          : '—';

      const usedLabel =
        st.openUseTotal > 0
          ? st.used > 0
            ? `${formatNum(st.used)} (+${st.openUseTotal}x)`
            : `0 (${st.openUseTotal}x uso)`
          : formatNum(st.used);

      const dayCells = days.map((_, idx) => {
        const v = st.daily[idx];
        const ov = st.openUses[idx];
        if (v > 0) return ov > 0 ? `${formatNum(v)}+${ov}x` : formatNum(v);
        if (ov > 0) return `${ov}x`;
        return '0';
      });

      const activeDayBreakdown = days
        .map((d, idx) => {
          const v = st.daily[idx];
          const ov = st.openUses[idx];
          if (v <= 0 && ov <= 0) return '';
          const txt = v > 0 ? (ov > 0 ? `${formatNum(v)}+${ov}x` : formatNum(v)) : `${ov}x uso`;
          return `${d.label}: ${txt}`;
        })
        .filter(Boolean)
        .join(' • ');

      const productLabel = `${wp.internalCode ? `[${wp.internalCode}] ` : ''}${wp.productName} (${wp.unit || 'UN'})`;
      const flatRow = [
        productLabel,
        ...dayCells,
        peakLabel,
        formatNum(st.received),
        usedLabel,
        formatNum(closedQty),
        formatNum(openedQty),
        formatNum(totalQty)
      ];

      itemRows.push({
        productLabel,
        dayCells,
        peakIdx,
        peakLabel,
        receivedLabel: formatNum(st.received),
        usedLabel,
        closedLabel: formatNum(closedQty),
        openedLabel: formatNum(openedQty),
        totalLabel: formatNum(totalQty),
        activeDayBreakdown: activeDayBreakdown || 'Sem consumo no período',
        flatRow
      });
    }

    let globalPeakIdx = -1;
    let globalPeakVal = 0;
    dayTotals.forEach((v, idx) => {
      if (v > globalPeakVal) {
        globalPeakVal = v;
        globalPeakIdx = idx;
      }
    });
    const globalPeakLabel =
      globalPeakIdx >= 0 ? `${days[globalPeakIdx].label} (${formatNum(globalPeakVal)})` : '—';

    const footerRow = [
      'TOTAIS DA ENFERMARIA',
      ...dayTotals.map((v) => formatNum(v)),
      globalPeakLabel,
      formatNum(totalReceived),
      formatNum(totalUsed),
      formatNum(totalClosed),
      formatNum(totalOpened),
      formatNum(totalBalance)
    ];

    globalItems += itemRows.length;
    globalReceived = round3(globalReceived + totalReceived);
    globalUsed = round3(globalUsed + totalUsed);
    globalClosed = round3(globalClosed + totalClosed);
    globalOpened = round3(globalOpened + totalOpened);

    const summary = {
      totalItems: itemRows.length,
      itemsWithConsumption,
      totalReceived,
      totalUsed,
      totalClosed,
      totalOpened,
      totalBalance,
      globalPeakIdx,
      globalPeakLabel,
      dayTotals
    };

    const summaryText = `Itens: ${itemRows.length} | Com consumo: ${itemsWithConsumption} | Pico: ${globalPeakLabel} | Recebido: ${formatNum(totalReceived)} | Utilizado: ${formatNum(totalUsed)} | Fechados: ${formatNum(totalClosed)} | Abertos: ${formatNum(totalOpened)} | Saldo: ${formatNum(totalBalance)}`;

    return {
      wardId: ward.id,
      wardName: ward.name || ward.id,
      wardCode: ward.code || '',
      summary,
      summaryText,
      itemRows,
      footerRow
    };
  });

  const globalSummaryText = `Enfermarias: ${sections.length} | Período: ${periodLabel} (${days.length} dia(s)) | Itens: ${globalItems} | Recebido: ${formatNum(globalReceived)} | Utilizado: ${formatNum(globalUsed)} | Fechados: ${formatNum(globalClosed)} | Abertos: ${formatNum(globalOpened)}`;

  return {
    title: 'Uso Diário por Enfermaria (Lista Consolidada)',
    periodLabel,
    days,
    columns,
    sections,
    globalSummaryText
  };
}

export function exportWardDailyUsageToExcel(dailyData, filenameBase = 'vfas-uso-diario-enfermarias') {
  const brand = getState().settings?.institutionName || 'VFAS CONTROL';
  const wb = XLSX.utils.book_new();
  const usedNames = new Set();
  const generatedAt = formatDateTime(new Date());
  const sections = dailyData?.sections || [];

  if (sections.length === 0) {
    const ws = XLSX.utils.aoa_to_sheet([
      [`${brand} — Uso Diário por Enfermaria`],
      ['Nenhuma enfermaria encontrada para os filtros selecionados.']
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'Resumo');
  } else {
    for (const sec of sections) {
      const sheetName = sanitizeSheetName(sec.wardName, usedNames);
      const aoa = [
        [`${brand} — Uso Diário Consolidado por Enfermaria`],
        [`Enfermaria: ${sec.wardName}${sec.wardCode ? ` (${sec.wardCode})` : ''}`, `Período: ${dailyData.periodLabel}`, `Gerado em: ${generatedAt}`],
        [`Resumo: ${sec.summaryText}`],
        [],
        dailyData.columns,
        ...(sec.itemRows.length > 0 ? sec.itemRows.map((r) => r.flatRow) : [['Nenhum produto encontrado para os filtros aplicados.']]),
        [],
        sec.footerRow
      ];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    }
  }

  XLSX.writeFile(wb, `${filenameBase}.xlsx`);
}

export function exportWardDailyUsageToPDF(dailyData, filenameBase = 'vfas-uso-diario-enfermarias') {
  const brand = getState().settings?.institutionName || 'VFAS CONTROL';
  const docPdf = new jsPDF({ orientation: 'landscape' });
  const pageWidth = docPdf.internal.pageSize.getWidth();
  const generatedAt = formatDateTime(new Date());
  const sections = dailyData?.sections || [];
  const days = dailyData?.days || [];
  const useCompactGrid = days.length > 0 && days.length <= 15;

  if (sections.length === 0) {
    docPdf.setFontSize(12);
    docPdf.text(`${brand} — Nenhuma enfermaria encontrada.`, 10, 20);
    docPdf.save(`${filenameBase}.pdf`);
    return;
  }

  sections.forEach((sec, idx) => {
    if (idx > 0) docPdf.addPage();

    docPdf.setFillColor(16, 29, 45);
    docPdf.rect(0, 0, pageWidth, 24, 'F');
    docPdf.setTextColor(255, 255, 255);
    docPdf.setFontSize(12);
    docPdf.text(`${brand} — ${sec.wardName}${sec.wardCode ? ` (${sec.wardCode})` : ''}`, 8, 10);
    docPdf.setFontSize(8.5);
    docPdf.text(`Uso Diário por Produto (Sem Repetição) • Período: ${dailyData.periodLabel}`, 8, 17.5);
    docPdf.text(`Emitido em: ${generatedAt}`, pageWidth - 58, 17.5);

    docPdf.setTextColor(40, 50, 65);
    docPdf.setFontSize(7.6);
    const wrappedSummary = docPdf.splitTextToSize(sec.summaryText, pageWidth - 16);
    docPdf.text(wrappedSummary, 8, 29);
    const startY = 29 + wrappedSummary.length * 4 + 2;

    let headCols;
    let bodyRows;

    if (useCompactGrid) {
      headCols = [
        'Produto',
        ...days.map((d) => d.label),
        'Dia de Pico',
        'Receb.',
        'Utiliz.',
        'Fech.',
        'Ab.',
        'Saldo'
      ];
      bodyRows =
        sec.itemRows.length > 0
          ? [...sec.itemRows.map((r) => r.flatRow), sec.footerRow]
          : [['Nenhum produto encontrado para os filtros aplicados.']];
    } else {
      headCols = [
        'Produto',
        'Consumo por Dia (datas com uso)',
        'Dia de Pico',
        'Qntd. Recebida',
        'Qntd. Utilizada',
        'Fechados',
        'Abertos',
        'Saldo Atual'
      ];
      bodyRows =
        sec.itemRows.length > 0
          ? [
              ...sec.itemRows.map((r) => [
                r.productLabel,
                r.activeDayBreakdown,
                r.peakLabel,
                r.receivedLabel,
                r.usedLabel,
                r.closedLabel,
                r.openedLabel,
                r.totalLabel
              ]),
              [
                'TOTAIS DA ENFERMARIA',
                `${sec.summary.itemsWithConsumption} de ${sec.summary.totalItems} item(ns) com consumo`,
                sec.summary.globalPeakLabel,
                formatNum(sec.summary.totalReceived),
                formatNum(sec.summary.totalUsed),
                formatNum(sec.summary.totalClosed),
                formatNum(sec.summary.totalOpened),
                formatNum(sec.summary.totalBalance)
              ]
            ]
          : [['Nenhum produto encontrado para os filtros aplicados.']];
    }

    autoTable(docPdf, {
      startY,
      margin: { left: 5, right: 5 },
      head: [headCols],
      body: bodyRows,
      styles: {
        fontSize: useCompactGrid && days.length > 10 ? 6.0 : 6.8,
        cellPadding: useCompactGrid && days.length > 10 ? 1.2 : 1.6,
        overflow: 'linebreak'
      },
      headStyles: {
        fillColor: [24, 59, 86],
        textColor: 255,
        fontStyle: 'bold',
        fontSize: useCompactGrid && days.length > 10 ? 6.0 : 6.8,
        valign: 'bottom'
      },
      alternateRowStyles: { fillColor: [243, 245, 247] },
      didParseCell: (hookData) => {
        if (sec.itemRows.length > 0 && hookData.section === 'body') {
          if (hookData.row.index === bodyRows.length - 1) {
            hookData.cell.styles.fontStyle = 'bold';
            hookData.cell.styles.fillColor = [226, 236, 245];
          } else if (useCompactGrid) {
            const item = sec.itemRows[hookData.row.index];
            if (item && item.peakIdx >= 0 && hookData.column.index === item.peakIdx + 1) {
              hookData.cell.styles.fontStyle = 'bold';
              hookData.cell.styles.fillColor = [219, 234, 254];
            }
          }
        }
      }
    });
  });

  docPdf.save(`${filenameBase}.pdf`);
}



export function exportReportToExcel(reportData, filenameBase = 'vfas-relatorio') {
  if (reportData?.consolidated) {
    return exportWardConsolidatedToExcel(reportData.consolidated, filenameBase);
  }
  const brand = getState().settings?.institutionName || 'VFAS CONTROL';
  const aoa = [
    [`${brand} — Sistema Integrado de Gestão de Estoque Hospitalar`],
    [`Relatório: ${reportData.title}`, `Gerado em: ${formatDateTime(new Date())}`],
    ...(reportData.summaryText ? [[`Resumo: ${reportData.summaryText}`]] : []),
    [],
    reportData.columns,
    ...reportData.rows
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Relatório');
  XLSX.writeFile(wb, `${filenameBase}.xlsx`);
}

export function exportReportToPDF(reportData, filenameBase = 'vfas-relatorio') {
  if (reportData?.consolidated) {
    return exportWardConsolidatedToPDF(reportData.consolidated, filenameBase);
  }
  const brand = getState().settings?.institutionName || 'VFAS CONTROL';
  const docPdf = new jsPDF({ orientation: reportData.columns.length > 6 ? 'landscape' : 'portrait' });
  const pageWidth = docPdf.internal.pageSize.getWidth();
  docPdf.setFillColor(16, 29, 45);
  docPdf.rect(0, 0, pageWidth, 22, 'F');
  docPdf.setTextColor(255, 255, 255);
  docPdf.setFontSize(12);
  docPdf.text(brand, 8, 10);
  docPdf.setFontSize(8.5);
  docPdf.text(`Relatório Institucional: ${reportData.title}`, 8, 16.5);
  docPdf.text(`Emitido em: ${formatDateTime(new Date())}`, pageWidth - 58, 16.5);

  let startY = 27;
  if (reportData.summaryText) {
    docPdf.setTextColor(40, 50, 65);
    docPdf.setFontSize(7.5);
    const wrappedSummary = docPdf.splitTextToSize(reportData.summaryText, pageWidth - 16);
    docPdf.text(wrappedSummary, 8, 27);
    startY = 27 + wrappedSummary.length * 3.8 + 2;
  }

  autoTable(docPdf, {
    startY,
    margin: { left: 6, right: 6 },
    head: [reportData.columns],
    body: reportData.rows.length > 0 ? reportData.rows : [['Nenhum registro encontrado para os filtros selecionados.']],
    styles: {
      fontSize: reportData.columns.length >= 10 ? 6.4 : 7.5,
      cellPadding: 1.6,
      overflow: 'linebreak'
    },
    headStyles: {
      fillColor: [24, 59, 86],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: reportData.columns.length >= 10 ? 6.4 : 7.2,
      valign: 'bottom'
    },
    alternateRowStyles: { fillColor: [243, 245, 247] }
  });

  docPdf.save(`${filenameBase}.pdf`);
}

