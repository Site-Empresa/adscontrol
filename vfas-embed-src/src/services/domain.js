import { daysUntilDate, normalizeStr, toDate } from '../utils/format.js';

export const WARDS_SEED = [
  { id: 'enf-01', code: 'KARLA JUSSANA', name: 'Karla Jussana', identification: 'Unidade Assistencial — Karla Jussana Lima de Almeida', active: true, email: 'enfermaria01@sigehospitalar.local' },
  { id: 'enf-02', code: 'ALEXANDRE SALOMÃO', name: 'Alexandre Salomão', identification: 'Unidade Assistencial — Alexandre do Nascimento Salomão (Pós PCR)', active: true, email: 'enfermaria02@sigehospitalar.local' },
  { id: 'enf-03', code: 'ANTONIO GUALBERTO', name: 'Antônio Gualberto', identification: 'Unidade Assistencial — Antônio Gualberto de Freitas', active: true, email: 'enfermaria03@sigehospitalar.local' },
  { id: 'enf-04', code: 'DIEGO LUIZ', name: 'Diego Luiz', identification: 'Unidade Assistencial — Diego Luiz Lima de Medeiros', active: true, email: 'enfermaria04@sigehospitalar.local' },
  { id: 'enf-05', code: 'LUCICARLOS', name: 'Lucicarlos', identification: 'Unidade Assistencial — Lucicarlos Cavalcanti Moura', active: true, email: 'enfermaria05@sigehospitalar.local' },
  { id: 'enf-06', code: 'THYAGO LIMA', name: 'Thyago Lima', identification: 'Unidade Assistencial — Thyago Lima de Medeiros', active: true, email: 'enfermaria06@sigehospitalar.local' },
  { id: 'enf-07', code: 'FRANCISCO CANINDÉ', name: 'Francisco Canindé', identification: 'Unidade Assistencial — Francisco Canindé de Lima Rodrigues', active: true, email: 'enfermaria07@sigehospitalar.local' }
];

export const DEFAULT_CATEGORIES = [
  { id: 'cat-medicamentos', name: 'Medicamentos', typeGroup: 'medication' },
  { id: 'cat-descartaveis', name: 'Materiais descartáveis', typeGroup: 'hospital_material' },
  { id: 'cat-curativo', name: 'Materiais de curativo', typeGroup: 'hospital_material' },
  { id: 'cat-epis', name: 'EPIs', typeGroup: 'hospital_material' },
  { id: 'cat-limpeza', name: 'Materiais de limpeza', typeGroup: 'general' },
  { id: 'cat-hospitalares', name: 'Materiais hospitalares', typeGroup: 'hospital_material' },
  { id: 'cat-uso-geral', name: 'Materiais de uso geral', typeGroup: 'general' },
  { id: 'cat-dieta-suplemento', name: 'Dieta e Suplemento', typeGroup: 'general' },
  { id: 'cat-outros', name: 'Outros', typeGroup: 'general' }
];

export const DEFAULT_SYSTEM_SETTINGS = {
  institutionName: 'VFAS CONTROL',
  expiryAlertDays: [30, 60, 90],
  inactivityTimeoutMinutes: 5,
  maxPinAttempts: 5,
  pinLockoutMinutes: 5
};

export const REPLENISHMENT_STATUS_META = {
  pendente: { badgeClass: 'badge-warning', label: 'Pendente' },
  em_analise: { badgeClass: 'badge-navy', label: 'Em análise' },
  aprovada: { badgeClass: 'badge-teal', label: 'Aprovada (Aguard. Entrega Física)' },
  parcial: { badgeClass: 'badge-teal', label: 'Parcial (Aguard. Entrega Física)' },
  recusada: { badgeClass: 'badge-danger', label: 'Recusada' },
  entregue: { badgeClass: 'badge-success', label: 'Confirmada / Entregue no Estoque' }
};

export function isReplenishmentOpenStatus(status) {
  return status === 'pendente' || status === 'em_analise';
}

export function isCustomNewReplenishmentItem(catalogProductId) {
  return String(catalogProductId || '').startsWith('NOVO-ITEM-');
}

export const SHIFT_TYPES = [
  'Plantão 24h',
  'Plantão 12h Diurno',
  'Plantão 12h Noturno',
  'Manhã (07:00-13:00)',
  'Tarde (13:00-19:00)',
  'Noite (19:00-07:00)'
];

export const WARD_SHIFT_REGIME = {
  'enf-01': '24h',
  'enf-02': '12h',
  'enf-03': '24h',
  'enf-04': '24h',
  'enf-05': '24h',
  'enf-06': '24h',
  'enf-07': '24h'
};

export const PRODUCT_UNITS = ['UN', 'AMP', 'FR', 'CX', 'PCT', 'ROL', 'PAR', 'KIT', 'TB', 'ML', 'L'];

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function generateSaltHex() {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export function isValidPinFormat(pin) {
  return /^\d{4}$/.test(String(pin || ''));
}

export async function hashPin(pin, saltHex) {
  if (!isValidPinFormat(pin)) {
    throw new Error('O PIN deve conter exatamente 4 dígitos numéricos.');
  }
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(pin)),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(saltHex),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function verifyPinHash(pin, saltHex, expectedHashHex) {
  if (!isValidPinFormat(pin) || !saltHex || !expectedHashHex) return false;
  const computed = await hashPin(pin, saltHex);
  if (computed.length !== expectedHashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i += 1) {
    diff |= computed.charCodeAt(i) ^ expectedHashHex.charCodeAt(i);
  }
  return diff === 0;
}

export function computeLotExpiryStatus(lot, alertDays = [30, 60, 90], now = new Date()) {
  const sortedDays = [...(alertDays || [30, 60, 90])].sort((a, b) => a - b);
  const maxThreshold = sortedDays[sortedDays.length - 1] ?? 90;

  let daysToExpire = null;
  if (lot?.expiryDate) {
    daysToExpire = daysUntilDate(lot.expiryDate, now);
  }

  let isPostOpenExpired = false;
  let postOpenHoursLeft = null;
  if (lot?.openedExpiresAt && Number(lot.openedQty ?? 0) > 0) {
    const exp = toDate(lot.openedExpiresAt);
    if (exp) {
      const diffHours = (exp.getTime() - now.getTime()) / 3600000;
      postOpenHoursLeft = Math.round(diffHours * 10) / 10;
      if (diffHours <= 0) {
        isPostOpenExpired = true;
      }
    }
  }

  const isBatchExpired = daysToExpire !== null && daysToExpire < 0;
  const isExpired = isBatchExpired || isPostOpenExpired;

  let alertBucket = null;
  if (!isExpired && daysToExpire !== null && daysToExpire <= maxThreshold) {
    alertBucket = sortedDays.find((d) => daysToExpire <= d) ?? maxThreshold;
  }

  let statusLabel = 'Válido';
  if (isBatchExpired) statusLabel = 'Lote Vencido';
  else if (isPostOpenExpired) statusLabel = 'Validade Pós-Abertura Expirada';
  else if (alertBucket !== null) statusLabel = `Vence em ${daysToExpire}d (≤ ${alertBucket}d)`;
  else if (!lot?.expiryDate) statusLabel = 'Sem validade';

  return {
    isExpired,
    isBatchExpired,
    isPostOpenExpired,
    postOpenHoursLeft,
    daysToExpire,
    alertBucket,
    statusLabel
  };
}

export function selectQuickConsumeLots(
  lots = [],
  { catalogProductId, trackOpenClosed = false, stateAction = 'auto_out', expiryAlertDays = [30, 60, 90], now = new Date() }
) {
  const candidates = lots.filter(
    (l) =>
      l &&
      l.catalogProductId === catalogProductId &&
      l.status !== 'discarded' &&
      !computeLotExpiryStatus(l, expiryAlertDays, now).isExpired
  );

  const byPriority = (a, b) => {
    const aOpen = Number(a.openedQty || 0) > 0 ? 1 : 0;
    const bOpen = Number(b.openedQty || 0) > 0 ? 1 : 0;
    if (aOpen !== bOpen) return bOpen - aOpen;
    const aTotal = Number(a.totalQty || 0) > 0 ? 1 : 0;
    const bTotal = Number(b.totalQty || 0) > 0 ? 1 : 0;
    if (aTotal !== bTotal) return bTotal - aTotal;
    const aExp = a.expiryDate || '9999-12-31';
    const bExp = b.expiryDate || '9999-12-31';
    if (aExp !== bExp) return aExp.localeCompare(bExp);
    const aUpd = a.updatedAt?.seconds || 0;
    const bUpd = b.updatedAt?.seconds || 0;
    return bUpd - aUpd;
  };

  const activeLots = candidates.filter((l) => Number(l.totalQty || 0) > 0).sort(byPriority);
  if (activeLots.length > 0) {
    return activeLots;
  }

  // Para itens de uso aberto já zerados, permite reutilizar o lote não vencido com Qtd = 0
  if (trackOpenClosed && stateAction === 'opened_out') {
    return candidates.sort(byPriority);
  }

  return [];
}

export function resolveEffectiveConsumeAction(lot, { movementType, stateAction, quantity }) {
  const qty = Number(quantity);
  if (movementType === 'consumo' && stateAction === 'open_unit' && qty === 0) {
    if (Number(lot?.openedQty ?? 0) > 0) {
      return { effectiveStateAction: 'opened_out', convertedFromOpenUnit: true };
    }
    throw new Error(
      'Nenhuma unidade deste lote está aberta ainda. Para abrir 1 unidade fechada informe 1 ou mais, ou escolha "Usar unidade já aberta (pode pôr 0)".'
    );
  }
  return { effectiveStateAction: stateAction, convertedFromOpenUnit: false };
}

/**
 * Calcula novos saldos de lote para movimentações garantindo:
 * - Impossibilidade de estoque negativo
 * - Bloqueio de uso/consumo/transferência de lote vencido
 * - Consistência totalQty = closedQty + openedQty
 */
export function applyLotMovementDelta(
  lot,
  { movementType, stateAction, quantity, openedShelfLifeHours = null, now = new Date() }
) {
  const qty = Number(quantity);
  const { effectiveStateAction } = resolveEffectiveConsumeAction(lot, { movementType, stateAction, quantity: qty });
  const allowZeroQty = movementType === 'consumo' && effectiveStateAction === 'opened_out';
  if (!Number.isFinite(qty) || (allowZeroQty ? qty < 0 : qty <= 0)) {
    throw new Error(
      allowZeroQty
        ? 'A quantidade ao usar unidade aberta deve ser zero ou maior.'
        : 'A quantidade da movimentação deve ser maior que zero.'
    );
  }

  const expiryInfo = computeLotExpiryStatus(lot, [30, 60, 90], now);
  const blockExpiredTypes = new Set(['consumo', 'transferencia_saida']);
  if (expiryInfo.isExpired && blockExpiredTypes.has(movementType)) {
    throw new Error(
      `Operação bloqueada: o lote ${lot.lotNumber || 'S/L'} está vencido (${expiryInfo.statusLabel}) e não pode ser utilizado.`
    );
  }

  let closedQty = Number(lot.closedQty ?? 0);
  let openedQty = Number(lot.openedQty ?? 0);
  let fractionatedQty = Number(lot.fractionatedQty ?? 0);
  let openedAt = lot.openedAt ?? null;
  let openedExpiresAt = lot.openedExpiresAt ?? null;

  switch (effectiveStateAction) {
    case 'closed_in': {
      closedQty += qty;
      break;
    }
    case 'opened_in': {
      openedQty += qty;
      if (!openedAt) {
        openedAt = now;
        if (openedShelfLifeHours && Number(openedShelfLifeHours) > 0) {
          openedExpiresAt = new Date(now.getTime() + Number(openedShelfLifeHours) * 3600000);
        }
      }
      break;
    }
    case 'closed_out': {
      if (closedQty < qty) {
        throw new Error(`Saldo fechado insuficiente no lote (${closedQty} disponível, solicitado ${qty}).`);
      }
      closedQty -= qty;
      break;
    }
    case 'open_unit': {
      if (expiryInfo.isBatchExpired) {
        throw new Error('Não é permitido abrir unidade de um lote vencido.');
      }
      if (closedQty < qty) {
        throw new Error(`Saldo fechado insuficiente para abertura (${closedQty} disponível).`);
      }
      closedQty -= qty;
      openedQty += qty;
      openedAt = now;
      if (openedShelfLifeHours && Number(openedShelfLifeHours) > 0) {
        openedExpiresAt = new Date(now.getTime() + Number(openedShelfLifeHours) * 3600000);
      }
      break;
    }
    case 'opened_out': {
      if (openedQty < qty) {
        throw new Error(`Saldo aberto insuficiente no lote (${openedQty} disponível, solicitado ${qty}).`);
      }
      openedQty -= qty;
      if (openedQty === 0) {
        openedAt = null;
        openedExpiresAt = null;
      }
      break;
    }
    case 'fraction_out': {
      // Fracionamento: se houver saldo aberto, registra consumo fracionado; se aberto ficar zerado, opcionalmente abate fechado
      if (openedQty === 0 && closedQty < 1) {
        throw new Error('Não há unidades abertas ou fechadas disponíveis para fracionamento.');
      }
      if (openedQty === 0 && closedQty >= 1) {
        closedQty -= 1;
        openedQty += 1;
        openedAt = now;
        if (openedShelfLifeHours && Number(openedShelfLifeHours) > 0) {
          openedExpiresAt = new Date(now.getTime() + Number(openedShelfLifeHours) * 3600000);
        }
      }
      if (qty > openedQty) {
        throw new Error(`Quantidade fracionada (${qty}) excede o saldo aberto disponível (${openedQty}).`);
      }
      openedQty -= qty;
      fractionatedQty += qty;
      if (openedQty === 0) {
        openedAt = null;
        openedExpiresAt = null;
      }
      break;
    }
    case 'auto_out': {
      // Consome primeiro das unidades abertas (FEFO interno), depois fechadas
      const totalAvail = closedQty + openedQty;
      if (totalAvail < qty) {
        throw new Error(`Saldo insuficiente no lote (${totalAvail} disponível, solicitado ${qty}).`);
      }
      let remaining = qty;
      if (openedQty > 0) {
        const fromOpened = Math.min(openedQty, remaining);
        openedQty -= fromOpened;
        remaining -= fromOpened;
        if (openedQty === 0) {
          openedAt = null;
          openedExpiresAt = null;
        }
      }
      if (remaining > 0) {
        closedQty -= remaining;
      }
      break;
    }
    case 'discard_all_or_partial': {
      const totalAvail = closedQty + openedQty;
      if (totalAvail < qty) {
        throw new Error(`Saldo insuficiente para descarte (${totalAvail} disponível).`);
      }
      let remaining = qty;
      if (openedQty > 0) {
        const fromOpened = Math.min(openedQty, remaining);
        openedQty -= fromOpened;
        remaining -= fromOpened;
        if (openedQty === 0) {
          openedAt = null;
          openedExpiresAt = null;
        }
      }
      if (remaining > 0) {
        closedQty -= remaining;
      }
      break;
    }
    case 'adjustment_set': {
      // Ajuste direto positivo ou negativo no total fechado (mantendo aberto se informado separadamente)
      throw new Error('Use ajuste explícito de fechadas/abertas.');
    }
    default:
      throw new Error(`Ação de estoque desconhecida: ${stateAction}`);
  }

  closedQty = Math.round(closedQty * 1000) / 1000;
  openedQty = Math.round(openedQty * 1000) / 1000;
  fractionatedQty = Math.round(fractionatedQty * 1000) / 1000;
  const totalQty = Math.round((closedQty + openedQty) * 1000) / 1000;

  if (closedQty < 0 || openedQty < 0 || totalQty < 0) {
    throw new Error('Operação rejeitada: proteção contra estoque negativo acionada.');
  }

  const status = totalQty === 0 ? (movementType === 'descarte' ? 'discarded' : 'depleted') : 'active';

  return {
    closedQty,
    openedQty,
    fractionatedQty,
    totalQty,
    openedAt,
    openedExpiresAt,
    status
  };
}

export function summarizeWardProductBalances(lots) {
  let closedQty = 0;
  let openedQty = 0;
  let fractionatedQty = 0;
  for (const lot of lots) {
    if (lot.status === 'discarded') continue;
    closedQty += Number(lot.closedQty ?? 0);
    openedQty += Number(lot.openedQty ?? 0);
    fractionatedQty += Number(lot.fractionatedQty ?? 0);
  }
  closedQty = Math.round(closedQty * 1000) / 1000;
  openedQty = Math.round(openedQty * 1000) / 1000;
  fractionatedQty = Math.round(fractionatedQty * 1000) / 1000;
  return {
    closedQty,
    openedQty,
    fractionatedQty,
    totalQty: Math.round((closedQty + openedQty) * 1000) / 1000
  };
}

/**
 * Planeja o ajuste de quantidade fechada de um produto em uma enfermaria
 * distribuindo baixas entre os lotes ativos por ordem de vencimento (FEFO).
 */
export function planClosedStockAdjustment(wp, lots = [], targetClosedQty) {
  const round3 = (n) => Math.round(Number(n || 0) * 1000) / 1000;
  const currentClosed = round3(wp?.closedQty ?? 0);
  const target = round3(targetClosedQty);
  if (!Number.isFinite(target) || target < 0) {
    throw new Error(`Quantidade inválida para ${wp?.productName || 'produto'}: informe zero ou maior.`);
  }

  const delta = round3(target - currentClosed);
  if (delta === 0) {
    return { action: 'noop', delta: 0, targetClosed: currentClosed, deductions: [] };
  }

  if (delta > 0) {
    return { action: 'increase', delta, targetClosed: target, deductions: [] };
  }

  const needed = round3(Math.abs(delta));
  const candidateLots = (lots || [])
    .filter((l) => l.status !== 'discarded' && Number(l.closedQty || 0) > 0)
    .slice()
    .sort((a, b) => {
      const expA = String(a.expiryDate || '9999-12-31');
      const expB = String(b.expiryDate || '9999-12-31');
      return expA.localeCompare(expB);
    });

  const availClosedInLots = round3(candidateLots.reduce((sum, l) => sum + Number(l.closedQty || 0), 0));
  if (availClosedInLots + 0.0001 < needed) {
    throw new Error(
      `Saldo fechado em lotes insuficiente para ajustar ${wp?.productName || 'produto'} (${availClosedInLots} disponível, redução solicitada ${needed}).`
    );
  }

  let remaining = needed;
  const deductions = [];
  for (const lot of candidateLots) {
    if (remaining <= 0) break;
    const lotClosed = round3(lot.closedQty || 0);
    const lotOpened = round3(lot.openedQty || 0);
    const takeQty = round3(Math.min(lotClosed, remaining));
    if (takeQty <= 0) continue;

    const nextLotClosed = round3(lotClosed - takeQty);
    const nextLotTotal = round3(nextLotClosed + lotOpened);
    deductions.push({
      lot,
      takeQty,
      nextLotClosed,
      nextLotOpened: lotOpened,
      nextLotTotal,
      nextStatus: nextLotTotal > 0 ? 'active' : 'depleted'
    });
    remaining = round3(remaining - takeQty);
  }

  return { action: 'decrease', delta, targetClosed: target, deductions };
}

/**
 * Planeja o ajuste de quantidade aberta de um produto em uma enfermaria
 * distribuindo baixas entre os lotes ativos com saldo aberto por ordem FEFO.
 */
export function planOpenedStockAdjustment(wp, lots = [], targetOpenedQty) {
  const round3 = (n) => Math.round(Number(n || 0) * 1000) / 1000;
  const currentOpened = round3(wp?.openedQty ?? 0);
  const target = round3(targetOpenedQty);
  if (!Number.isFinite(target) || target < 0) {
    throw new Error(`Quantidade aberta inválida para ${wp?.productName || 'produto'}: informe zero ou maior.`);
  }

  const delta = round3(target - currentOpened);
  if (delta === 0) {
    return { action: 'noop', delta: 0, targetOpened: currentOpened, deductions: [] };
  }

  if (delta > 0) {
    return { action: 'increase', delta, targetOpened: target, deductions: [] };
  }

  const needed = round3(Math.abs(delta));
  const candidateLots = (lots || [])
    .filter((l) => l.status !== 'discarded' && Number(l.openedQty || 0) > 0)
    .slice()
    .sort((a, b) => {
      const expA = String(a.expiryDate || '9999-12-31');
      const expB = String(b.expiryDate || '9999-12-31');
      return expA.localeCompare(expB);
    });

  const availOpenedInLots = round3(candidateLots.reduce((sum, l) => sum + Number(l.openedQty || 0), 0));
  if (availOpenedInLots + 0.0001 < needed) {
    throw new Error(
      `Saldo aberto em lotes insuficiente para ajustar ${wp?.productName || 'produto'} (${availOpenedInLots} disponível, redução solicitada ${needed}).`
    );
  }

  let remaining = needed;
  const deductions = [];
  for (const lot of candidateLots) {
    if (remaining <= 0) break;
    const lotClosed = round3(lot.closedQty || 0);
    const lotOpened = round3(lot.openedQty || 0);
    const takeQty = round3(Math.min(lotOpened, remaining));
    if (takeQty <= 0) continue;

    const nextLotOpened = round3(lotOpened - takeQty);
    const nextLotTotal = round3(lotClosed + nextLotOpened);
    deductions.push({
      lot,
      takeQty,
      nextLotClosed: lotClosed,
      nextLotOpened,
      nextLotTotal,
      nextStatus: nextLotTotal > 0 ? 'active' : 'depleted'
    });
    remaining = round3(remaining - takeQty);
  }

  return { action: 'decrease', delta, targetOpened: target, deductions };
}

/**
 * Planeja deduções de ajuste físico negativo sobre saldo total (aberto + fechado)
 * distribuindo entre lotes ativos em ordem FEFO (vencimento mais próximo primeiro).
 */
export function planTotalStockFefoDeductions(lots = [], neededQty = 0) {
  const round3 = (n) => Math.round(Number(n || 0) * 1000) / 1000;
  const needed = round3(neededQty);
  if (!Number.isFinite(needed) || needed < 0) {
    throw new Error('Quantidade de redução inválida para conferência física.');
  }
  if (needed === 0) return [];

  const activeLots = (lots || [])
    .filter((l) => l.status !== 'discarded' && Number(l.totalQty || 0) > 0)
    .slice()
    .sort((a, b) => String(a.expiryDate || '9999-12-31').localeCompare(String(b.expiryDate || '9999-12-31')));

  const totalAvail = round3(activeLots.reduce((sum, l) => sum + Number(l.totalQty || 0), 0));
  if (totalAvail + 0.0001 < needed) {
    throw new Error(`Saldo insuficiente nos lotes ativos para aplicar a redução física (${totalAvail} disponível, redução ${needed}).`);
  }

  let remaining = needed;
  const deductions = [];
  for (const lot of activeLots) {
    if (remaining <= 0) break;
    const lotAvail = round3(lot.totalQty || 0);
    const takeQty = round3(Math.min(lotAvail, remaining));
    if (takeQty <= 0) continue;
    deductions.push({ lot, takeQty });
    remaining = round3(remaining - takeQty);
  }
  return deductions;
}

/**
 * Parser e conciliador inteligente de planilhas Excel/CSV para Listas Individuais de Enfermaria
 */
export function parseImportSpreadsheetRows(rawRows, catalogProducts, existingWardProducts = []) {
  const catalogByCode = new Map();
  const catalogByName = new Map();
  for (const p of catalogProducts) {
    if (p.internalCode) catalogByCode.set(normalizeStr(p.internalCode), p);
    catalogByName.set(normalizeStr(p.name), p);
  }

  const existingIds = new Set(
    existingWardProducts.filter((wp) => !wp.archivedFromActiveList).map((wp) => wp.catalogProductId)
  );
  const seenFileProductIds = new Map();

  const pickCol = (row, keys) => {
    const rowEntries = Object.entries(row || {});
    for (const [k, v] of rowEntries) {
      const nk = normalizeStr(k);
      if (keys.some((candidate) => nk === candidate || nk.includes(candidate))) {
        return v;
      }
    }
    return '';
  };

  return (rawRows || []).map((row, index) => {
    const rawName = String(
      pickCol(row, ['produto', 'nome', 'item', 'descricao', 'medicamento', 'material']) || ''
    ).trim();
    const rawCode = String(pickCol(row, ['codigo', 'cod', 'sku', 'catmat']) || '').trim();
    const rawQty = pickCol(row, ['quantidade', 'qtd', 'qtde', 'inicial', 'saldo']);
    const rawUnit = String(pickCol(row, ['unidade', 'unid', 'un']) || '').trim().toUpperCase();
    const rawMin = pickCol(row, ['minimo', 'min']);
    const rawMax = pickCol(row, ['maximo', 'max']);

    const qtyNum = Number(String(rawQty ?? '0').replace(',', '.'));
    const minNum = rawMin !== '' ? Number(String(rawMin).replace(',', '.')) : 5;
    const maxNum = rawMax !== '' ? Number(String(rawMax).replace(',', '.')) : 50;

    let matched = null;
    if (rawCode && catalogByCode.has(normalizeStr(rawCode))) {
      matched = catalogByCode.get(normalizeStr(rawCode));
    } else if (rawName && catalogByName.has(normalizeStr(rawName))) {
      matched = catalogByName.get(normalizeStr(rawName));
    } else if (rawName) {
      const normName = normalizeStr(rawName);
      matched =
        catalogProducts.find((p) => {
          const pn = normalizeStr(p.name);
          return pn.includes(normName) || normName.includes(pn);
        }) || null;
    }

    const catalogId = matched?.id || '';
    const isDuplicateInFile = Boolean(catalogId && seenFileProductIds.has(catalogId));
    if (catalogId && !isDuplicateInFile) {
      seenFileProductIds.set(catalogId, index);
    }
    const alreadyInWard = Boolean(catalogId && existingIds.has(catalogId));

    return {
      rowIndex: index + 1,
      rawName,
      rawCode,
      catalogProductId: catalogId,
      matchedName: matched?.name || '',
      unit: rawUnit || matched?.defaultUnit || 'UN',
      initialQuantity: Number.isFinite(qtyNum) && qtyNum >= 0 ? qtyNum : 0,
      minStock: Number.isFinite(minNum) && minNum >= 0 ? minNum : 1,
      maxStock: Number.isFinite(maxNum) && maxNum >= 0 ? maxNum : 200,
      isDuplicateInFile,
      alreadyInWard,
      resolution: !catalogId
        ? 'skip'
        : isDuplicateInFile
          ? 'skip'
          : alreadyInWard
            ? 'update'
            : 'import',
      status: !catalogId
        ? 'unmatched'
        : isDuplicateInFile
          ? 'duplicate_file'
          : alreadyInWard
            ? 'duplicate_ward'
            : 'ready'
    };
  });
}

export function computeShiftSummary(movements = []) {
  const validMovements = movements.filter((m) => !m.isReversed && m.type !== 'estorno');
  const consumptionMovements = validMovements.filter((m) => m.type === 'consumo');
  const byProductMap = new Map();
  let totalConsumedUnits = 0;

  for (const m of consumptionMovements) {
    const qty = Number(m.quantity || 0);
    totalConsumedUnits += qty;
    const prev = byProductMap.get(m.catalogProductId) || {
      catalogProductId: m.catalogProductId,
      productName: m.productName,
      unit: m.unit,
      consumedQty: 0,
      operationsCount: 0
    };
    prev.consumedQty = Math.round((prev.consumedQty + qty) * 1000) / 1000;
    prev.operationsCount += 1;
    byProductMap.set(m.catalogProductId, prev);
  }

  return {
    totalMovements: validMovements.length,
    consumptionCount: consumptionMovements.length,
    totalConsumedUnits: Math.round(totalConsumedUnits * 1000) / 1000,
    distinctProductsCount: byProductMap.size,
    byProduct: Array.from(byProductMap.values()).sort((a, b) => b.consumedQty - a.consumedQty)
  };
}

