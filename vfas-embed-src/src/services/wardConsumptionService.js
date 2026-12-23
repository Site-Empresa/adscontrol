import { formatDate, formatNum, formatTime, normalizeStr, toDate } from '../utils/format.js';
import { formatMovementStateBadge, formatMovementTypeLabel } from './reportService.js';

const WEEKDAYS_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado'
];

/**
 * Converte uma data/timestamp para chave local YYYY-MM-DD sem deslocamento UTC.
 */
export function getLocalDateKey(value, referenceNow = new Date()) {
  const d = toDate(value) || referenceNow;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatFriendlyDayHeader(dateKey, referenceNow = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || ''))) {
    return { dateLabel: 'Data pendente', relativeBadge: '' };
  }
  const [y, m, d] = dateKey.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d, 12, 0, 0);
  const todayKey = getLocalDateKey(referenceNow, referenceNow);
  const yesterdayRef = new Date(referenceNow);
  yesterdayRef.setDate(yesterdayRef.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterdayRef, yesterdayRef);

  let relativeBadge = WEEKDAYS_PT[dateObj.getDay()] || '';
  if (dateKey === todayKey) relativeBadge = 'Hoje';
  else if (dateKey === yesterdayKey) relativeBadge = 'Ontem';

  return {
    dateLabel: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`,
    relativeBadge
  };
}

function roundQty(val) {
  return Math.round(Number(val || 0) * 1000) / 1000;
}

export function getMovementBadgeClass(type, isReversed = false) {
  if (isReversed) return 'badge-neutral';
  switch (type) {
    case 'consumo':
      return 'badge-teal';
    case 'entrada':
    case 'transferencia_entrada':
      return 'badge-success';
    case 'transferencia_saida':
    case 'ajuste':
      return 'badge-navy';
    case 'perda':
    case 'descarte':
      return 'badge-danger';
    case 'estorno':
      return 'badge-warning';
    default:
      return 'badge-neutral';
  }
}

/**
 * Agrupa movimentações/consumos de uma enfermaria por data local (mais recente primeiro),
 * consolidando em cada dia os produtos utilizados e o detalhamento horário em tempo real.
 */
export function groupWardMovementsByDate(
  movements = [],
  { mode = 'consumo', startDate = '', endDate = '', search = '', referenceNow = new Date() } = {}
) {
  const queryText = normalizeStr(search);
  const daysMap = new Map();

  for (const m of movements) {
    if (!m) continue;
    if (mode === 'consumo' && m.type !== 'consumo') continue;

    const effectiveDate = toDate(m.createdAt) || referenceNow;
    const dateKey = getLocalDateKey(effectiveDate, referenceNow);

    if (startDate && dateKey < startDate) continue;
    if (endDate && dateKey > endDate) continue;

    const typeLabel = formatMovementTypeLabel(m.type);
    if (queryText) {
      const haystack = normalizeStr(
        [
          m.productName,
          m.internalCode,
          m.lotNumber,
          m.technicianName,
          m.shiftLabel,
          m.observation,
          typeLabel
        ].join(' ')
      );
      if (!haystack.includes(queryText)) continue;
    }

    let dayGroup = daysMap.get(dateKey);
    if (!dayGroup) {
      const { dateLabel, relativeBadge } = formatFriendlyDayHeader(dateKey, referenceNow);
      dayGroup = {
        dateKey,
        dateLabel,
        relativeBadge,
        totalConsumedQty: 0,
        totalReversedConsumedQty: 0,
        totalEntriesQty: 0,
        totalOtherOutQty: 0,
        totalRecords: 0,
        consumedMap: new Map(),
        movements: []
      };
      daysMap.set(dateKey, dayGroup);
    }

    const qty = Number(m.quantity || 0);
    dayGroup.totalRecords += 1;

    if (m.type === 'consumo') {
      if (m.isReversed) {
        dayGroup.totalReversedConsumedQty = roundQty(dayGroup.totalReversedConsumedQty + qty);
      } else {
        dayGroup.totalConsumedQty = roundQty(dayGroup.totalConsumedQty + qty);
        const prodKey = `${m.catalogProductId || m.productName}::${m.unit || ''}`;
        const existingProd = dayGroup.consumedMap.get(prodKey) || {
          catalogProductId: m.catalogProductId || '',
          internalCode: m.internalCode || '',
          productName: m.productName || 'Produto',
          unit: m.unit || '',
          quantity: 0,
          operationsCount: 0
        };
        existingProd.quantity = roundQty(existingProd.quantity + qty);
        existingProd.operationsCount += 1;
        dayGroup.consumedMap.set(prodKey, existingProd);
      }
    } else if (!m.isReversed) {
      if (m.type === 'entrada' || m.type === 'transferencia_entrada') {
        dayGroup.totalEntriesQty = roundQty(dayGroup.totalEntriesQty + qty);
      } else if (m.type === 'transferencia_saida' || m.type === 'perda' || m.type === 'descarte') {
        dayGroup.totalOtherOutQty = roundQty(dayGroup.totalOtherOutQty + qty);
      }
    }

    dayGroup.movements.push({
      id: m.id || '',
      timestampMs: effectiveDate.getTime(),
      timeLabel: m.createdAt ? formatTime(effectiveDate) : 'Agora',
      pendingSync: !m.createdAt,
      type: m.type || 'consumo',
      stateAction: m.stateAction || '',
      typeLabel,
      stateBadge: formatMovementStateBadge(m),
      badgeClass: getMovementBadgeClass(m.type, m.isReversed),
      catalogProductId: m.catalogProductId || '',
      internalCode: m.internalCode || '',
      productName: m.productName || 'Produto',
      lotNumber: m.lotNumber || 'S/L',
      expiryDateLabel: m.expiryDate ? formatDate(m.expiryDate) : '',
      quantity: roundQty(qty),
      unit: m.unit || '',
      previousTotal: m.previousTotal ?? 0,
      newTotal: m.newTotal ?? 0,
      technicianName: m.technicianName || '—',
      shiftLabel: m.shiftLabel || '',
      observation: m.observation || '',
      isReversed: Boolean(m.isReversed),
      reversedBy: m.reversedBy || ''
    });
  }

  const days = Array.from(daysMap.values())
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .map((day) => {
      day.movements.sort((a, b) => b.timestampMs - a.timestampMs);
      const consumedByProduct = Array.from(day.consumedMap.values()).sort((a, b) => {
        if (b.quantity !== a.quantity) return b.quantity - a.quantity;
        return a.productName.localeCompare(b.productName, 'pt-BR');
      });
      return {
        dateKey: day.dateKey,
        dateLabel: day.dateLabel,
        relativeBadge: day.relativeBadge,
        totalConsumedQty: day.totalConsumedQty,
        totalReversedConsumedQty: day.totalReversedConsumedQty,
        totalEntriesQty: day.totalEntriesQty,
        totalOtherOutQty: day.totalOtherOutQty,
        totalRecords: day.totalRecords,
        consumedByProduct,
        movements: day.movements
      };
    });

  const uniqueProductsUsed = new Set();
  let totalConsumedQty = 0;
  let recordsCount = 0;

  for (const day of days) {
    totalConsumedQty = roundQty(totalConsumedQty + day.totalConsumedQty);
    recordsCount += day.totalRecords;
    for (const prod of day.consumedByProduct) {
      uniqueProductsUsed.add(prod.catalogProductId || prod.productName);
    }
  }

  return {
    days,
    totals: {
      daysCount: days.length,
      recordsCount,
      totalConsumedQty,
      uniqueProductsUsedCount: uniqueProductsUsed.size
    }
  };
}

export function buildWardTodaySummary(movements = [], referenceNow = new Date()) {
  const todayKey = getLocalDateKey(referenceNow, referenceNow);
  const grouped = groupWardMovementsByDate(movements, {
    mode: 'consumo',
    startDate: todayKey,
    endDate: todayKey,
    referenceNow
  });
  const todayGroup = grouped.days[0];
  if (!todayGroup) {
    return {
      todayKey,
      dateLabel: formatFriendlyDayHeader(todayKey, referenceNow).dateLabel,
      totalConsumedQty: 0,
      uniqueProductsCount: 0,
      recordsCount: 0,
      summaryText: 'Nenhum consumo registrado hoje'
    };
  }
  return {
    todayKey,
    dateLabel: todayGroup.dateLabel,
    totalConsumedQty: todayGroup.totalConsumedQty,
    uniqueProductsCount: todayGroup.consumedByProduct.length,
    recordsCount: todayGroup.totalRecords,
    summaryText: `Hoje (${todayGroup.dateLabel}): ${formatNum(todayGroup.totalConsumedQty)} unid. em ${todayGroup.consumedByProduct.length} item(ns)`
  };
}
