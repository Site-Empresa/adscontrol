import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase/config.js';
import { getState } from '../state/store.js';
import { newOperationKey, normalizeStr, toDate } from '../utils/format.js';
import { queueAuditLogInBatch, queueAuditLogInTx } from './auditHelper.js';
import {
  applyLotMovementDelta,
  computeLotExpiryStatus,
  planClosedStockAdjustment,
  planOpenedStockAdjustment,
  resolveEffectiveConsumeAction
} from './domain.js';
import { syncAlertsForWardProduct } from './alertService.js';

function round3(n) {
  return Math.round(Number(n || 0) * 1000) / 1000;
}

function getActorContext(wardId) {
  const s = getState();
  const profile = s.profile;
  if (!profile) throw new Error('Usuário não autenticado.');

  if (profile.role === 'ward') {
    if (profile.wardId !== wardId) {
      throw new Error('Permissão negada: não é permitido operar outra enfermaria.');
    }
    if (!s.activeTechnician) {
      throw new Error('Identifique a técnica de enfermagem com PIN de 4 dígitos antes de confirmar a operação.');
    }
    return {
      technicianId: s.activeTechnician.id,
      technicianName: s.activeTechnician.fullName,
      technicianProfessionalId: s.activeTechnician.professionalId || ''
    };
  }

  return {
    technicianId: 'ADM_MASTER',
    technicianName: profile.displayName || 'ADM MASTER',
    technicianProfessionalId: 'ADMIN'
  };
}

/**
 * Executa uma movimentação transacional atômica no estoque de uma enfermaria:
 * entrada, consumo, ajuste, perda ou descarte.
 */
export async function executeStockMovement({
  wardId,
  catalogProductId,
  lotId = null,
  newLotNumber = '',
  newExpiryDate = '',
  movementType, // 'entrada' | 'consumo' | 'ajuste' | 'perda' | 'descarte'
  stateAction, // 'closed_in' | 'opened_in' | 'closed_out' | 'opened_out' | 'open_unit' | 'fraction_out' | 'auto_out' | 'discard_all_or_partial'
  quantity,
  observation = '',
  shiftId = null,
  shiftLabel = '',
  operationKey = null,
  allowWardReplenishmentEntry = false
}) {
  const s = getState();
  const ward = s.wards.find((w) => w.id === wardId);
  if (!ward) throw new Error('Enfermaria não encontrada.');
  if (!ward.active) throw new Error('Esta enfermaria está desativada.');

  const isAdm = s.profile?.role === 'adm_master';
  if (!isAdm) {
    if (movementType === 'entrada' && !allowWardReplenishmentEntry) {
      throw new Error('Apenas o ADM MASTER pode registrar entradas manuais de estoque.');
    }
    if (movementType === 'ajuste' && (stateAction === 'closed_in' || stateAction === 'opened_in')) {
      throw new Error('Apenas o ADM MASTER pode registrar acréscimos de estoque.');
    }
  }

  const actor = getActorContext(wardId);
  const opKey = operationKey || newOperationKey('mov');
  const now = new Date();
  const qty = Number(quantity);
  const allowZeroInput = movementType === 'consumo' && (stateAction === 'opened_out' || stateAction === 'open_unit');
  if (!Number.isFinite(qty) || (allowZeroInput ? qty < 0 : qty <= 0)) {
    throw new Error(
      allowZeroInput
        ? 'A quantidade ao usar unidade aberta deve ser zero ou maior.'
        : 'A quantidade deve ser maior que zero.'
    );
  }

  if ((movementType === 'ajuste' || movementType === 'perda' || movementType === 'descarte') && !String(observation).trim()) {
    throw new Error('Informe uma observação/justificativa para esta operação.');
  }

  const wpRef = doc(db, 'wards', wardId, 'wardProducts', catalogProductId);
  const opLockRef = doc(db, 'operationLocks', opKey);

  const txResult = await runTransaction(db, async (tx) => {
    const lockSnap = await tx.get(opLockRef);
    if (lockSnap.exists()) {
      throw new Error('Operação duplicada detectada e bloqueada automaticamente.');
    }

    const wpSnap = await tx.get(wpRef);
    if (!wpSnap.exists()) {
      throw new Error('Produto não faz parte da lista desta enfermaria.');
    }
    const wp = wpSnap.data();
    if (!wp.active && movementType === 'consumo') {
      throw new Error('Este produto está inativo na lista da enfermaria.');
    }

    let targetLotRef;
    let existingLot = null;

    if (lotId) {
      targetLotRef = doc(db, 'wards', wardId, 'inventoryLots', lotId);
      const lotSnap = await tx.get(targetLotRef);
      if (!lotSnap.exists()) {
        throw new Error('Lote selecionado não encontrado.');
      }
      existingLot = { id: lotSnap.id, ...lotSnap.data() };
    } else if (movementType === 'entrada') {
      const lotNum = String(newLotNumber || '').trim().toUpperCase();
      if (wp.trackBatchExpiry && !lotNum) {
        throw new Error('Informe o número do lote para entrada.');
      }
      targetLotRef = doc(collection(db, 'wards', wardId, 'inventoryLots'));
      existingLot = {
        id: targetLotRef.id,
        wardId,
        catalogProductId,
        productName: wp.productName,
        internalCode: wp.internalCode || '',
        unit: wp.unit,
        lotNumber: lotNum || 'S/L',
        expiryDate: String(newExpiryDate || '').trim(),
        closedQty: 0,
        openedQty: 0,
        fractionatedQty: 0,
        totalQty: 0,
        openedAt: null,
        openedExpiresAt: null,
        status: 'active',
        notes: ''
      };
    } else {
      throw new Error('Selecione um lote válido para esta movimentação.');
    }

    if (movementType === 'entrada' && existingLot.expiryDate) {
      const expCheck = computeLotExpiryStatus(existingLot, s.settings?.expiryAlertDays || [30, 60, 90], now);
      if (expCheck.isBatchExpired) {
        throw new Error('Não é permitido dar entrada em lote já vencido.');
      }
    }

    const { effectiveStateAction, convertedFromOpenUnit } = resolveEffectiveConsumeAction(existingLot, {
      movementType,
      stateAction,
      quantity: qty
    });

    const updatedLot = applyLotMovementDelta(existingLot, {
      movementType,
      stateAction: effectiveStateAction,
      quantity: qty,
      openedShelfLifeHours: wp.openedShelfLifeHours || null,
      now
    });

    const deltaClosed = round3(updatedLot.closedQty - Number(existingLot.closedQty || 0));
    const deltaOpened = round3(updatedLot.openedQty - Number(existingLot.openedQty || 0));
    const deltaFrac = round3(updatedLot.fractionatedQty - Number(existingLot.fractionatedQty || 0));

    const prevWpClosed = Number(wp.closedQty || 0);
    const prevWpOpened = Number(wp.openedQty || 0);
    const prevWpTotal = Number(wp.totalQty || 0);

    const nextWpClosed = round3(prevWpClosed + deltaClosed);
    const nextWpOpened = round3(prevWpOpened + deltaOpened);
    const nextWpFrac = round3(Number(wp.fractionatedQty || 0) + deltaFrac);
    const nextWpTotal = round3(nextWpClosed + nextWpOpened);

    if (nextWpClosed < 0 || nextWpOpened < 0 || nextWpTotal < 0) {
      throw new Error('Operação abortada: saldo da enfermaria ficaria negativo.');
    }

    const openedAtDate = toDate(updatedLot.openedAt);
    const openedExpiresAtDate = toDate(updatedLot.openedExpiresAt);

    const lotPayload = {
      wardId,
      catalogProductId,
      productName: wp.productName,
      internalCode: wp.internalCode || '',
      unit: wp.unit,
      lotNumber: existingLot.lotNumber,
      expiryDate: existingLot.expiryDate || '',
      closedQty: updatedLot.closedQty,
      openedQty: updatedLot.openedQty,
      fractionatedQty: updatedLot.fractionatedQty,
      totalQty: updatedLot.totalQty,
      openedAt: openedAtDate ? Timestamp.fromDate(openedAtDate) : null,
      openedExpiresAt: openedExpiresAtDate ? Timestamp.fromDate(openedExpiresAtDate) : null,
      status: updatedLot.status,
      notes: existingLot.notes || '',
      updatedAt: serverTimestamp()
    };

    if (lotId) {
      tx.update(targetLotRef, lotPayload);
    } else {
      tx.set(targetLotRef, { ...lotPayload, createdAt: serverTimestamp() });
    }

    tx.update(wpRef, {
      closedQty: nextWpClosed,
      openedQty: nextWpOpened,
      fractionatedQty: nextWpFrac,
      totalQty: nextWpTotal,
      updatedAt: serverTimestamp()
    });

    const movRef = doc(collection(db, 'wards', wardId, 'movements'));
    tx.set(movRef, {
      operationKey: opKey,
      wardId,
      wardName: ward.name,
      catalogProductId,
      productName: wp.productName,
      internalCode: wp.internalCode || '',
      categoryName: wp.categoryName || '',
      unit: wp.unit,
      lotId: targetLotRef.id,
      lotNumber: existingLot.lotNumber,
      expiryDate: existingLot.expiryDate || '',
      type: movementType,
      stateAction: effectiveStateAction,
      quantity: qty,
      previousTotal: prevWpTotal,
      newTotal: nextWpTotal,
      previousClosed: prevWpClosed,
      newClosed: nextWpClosed,
      previousOpened: prevWpOpened,
      newOpened: nextWpOpened,
      shiftId: shiftId || ward.activeShiftId || null,
      shiftLabel: shiftLabel || ward.activeShiftSummary?.shiftName || 'Movimentação Direta',
      technicianId: actor.technicianId,
      technicianName: actor.technicianName,
      technicianProfessionalId: actor.technicianProfessionalId,
      observation: String(observation || '').trim(),
      reversedMovementId: null,
      isReversed: false,
      reversedBy: null,
      reversedAt: null,
      createdByUid: s.profile.uid,
      createdAt: serverTimestamp()
    });

    tx.set(opLockRef, {
      wardId,
      createdByUid: s.profile.uid,
      createdAt: serverTimestamp()
    });

    queueAuditLogInTx(tx, {
      operationId: opKey,
      wardId,
      wardName: ward.name,
      technicianId: actor.technicianId,
      technicianName: actor.technicianName,
      productId: catalogProductId,
      productName: wp.productName,
      previousQty: prevWpTotal,
      newQty: nextWpTotal,
      operationType: `estoque_${movementType}`,
      justification: String(observation || '').trim(),
      details: `${movementType.toUpperCase()} de ${qty} ${wp.unit} (Lote ${existingLot.lotNumber}, ação ${effectiveStateAction}).`
    });

    return {
      movementId: movRef.id,
      productName: wp.productName,
      unit: wp.unit,
      lotNumber: existingLot.lotNumber,
      newTotal: nextWpTotal,
      effectiveStateAction,
      convertedFromOpenUnit
    };
  });

  await syncAlertsForWardProduct(wardId, catalogProductId);
  return txResult;
}

/**
 * Transfere saldo fechado entre duas enfermarias atomicamente (apenas ADM MASTER).
 */
export async function transferStockBetweenWards({
  sourceWardId,
  targetWardId,
  catalogProductId,
  sourceLotId,
  quantity,
  observation = ''
}) {
  if (sourceWardId === targetWardId) {
    throw new Error('Selecione enfermarias diferentes para transferência.');
  }
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    throw new Error('Apenas o ADM MASTER pode transferir produtos entre enfermarias.');
  }
  const srcWard = s.wards.find((w) => w.id === sourceWardId);
  const dstWard = s.wards.find((w) => w.id === targetWardId);
  const catProd = s.catalogProducts.find((p) => p.id === catalogProductId);
  if (!srcWard || !dstWard || !catProd) throw new Error('Origem, destino ou produto inválido.');

  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) throw new Error('Quantidade inválida.');

  const opKey = newOperationKey('trf');
  const now = new Date();

  const srcWpRef = doc(db, 'wards', sourceWardId, 'wardProducts', catalogProductId);
  const dstWpRef = doc(db, 'wards', targetWardId, 'wardProducts', catalogProductId);
  const srcLotRef = doc(db, 'wards', sourceWardId, 'inventoryLots', sourceLotId);
  const dstLotRef = doc(collection(db, 'wards', targetWardId, 'inventoryLots'));
  const lockRef = doc(db, 'operationLocks', opKey);

  await runTransaction(db, async (tx) => {
    const lockSnap = await tx.get(lockRef);
    if (lockSnap.exists()) throw new Error('Transferência duplicada bloqueada.');

    const srcWpSnap = await tx.get(srcWpRef);
    const dstWpSnap = await tx.get(dstWpRef);
    const srcLotSnap = await tx.get(srcLotRef);

    if (!srcWpSnap.exists() || !srcLotSnap.exists()) {
      throw new Error('Produto ou lote não encontrado na enfermaria de origem.');
    }

    const srcWp = srcWpSnap.data();
    const srcLot = { id: srcLotSnap.id, ...srcLotSnap.data() };
    const updatedSrcLot = applyLotMovementDelta(srcLot, {
      movementType: 'transferencia_saida',
      stateAction: 'closed_out',
      quantity: qty,
      now
    });

    const srcPrevTotal = Number(srcWp.totalQty || 0);
    const srcPrevClosed = Number(srcWp.closedQty || 0);
    const srcNewClosed = round3(srcPrevClosed - qty);
    const srcNewTotal = round3(srcNewClosed + Number(srcWp.openedQty || 0));

    tx.update(srcLotRef, {
      closedQty: updatedSrcLot.closedQty,
      totalQty: updatedSrcLot.totalQty,
      status: updatedSrcLot.status,
      updatedAt: serverTimestamp()
    });
    tx.update(srcWpRef, {
      closedQty: srcNewClosed,
      totalQty: srcNewTotal,
      updatedAt: serverTimestamp()
    });

    const dstExists = dstWpSnap.exists();
    const dstPrev = dstExists ? dstWpSnap.data() : null;
    const dstPrevClosed = Number(dstPrev?.closedQty || 0);
    const dstPrevOpened = Number(dstPrev?.openedQty || 0);
    const dstPrevTotal = Number(dstPrev?.totalQty || 0);
    const dstNewClosed = round3(dstPrevClosed + qty);
    const dstNewTotal = round3(dstNewClosed + dstPrevOpened);

    if (dstExists) {
      tx.update(dstWpRef, {
        active: true,
        archivedFromActiveList: false,
        closedQty: dstNewClosed,
        totalQty: dstNewTotal,
        updatedAt: serverTimestamp()
      });
    } else {
      tx.set(dstWpRef, {
        wardId: targetWardId,
        catalogProductId,
        productName: catProd.name,
        internalCode: catProd.internalCode,
        categoryId: catProd.categoryId,
        categoryName: catProd.categoryName,
        typeGroup: catProd.typeGroup || 'general',
        unit: srcWp.unit || catProd.defaultUnit,
        initialQuantity: 0,
        minStock: srcWp.minStock ?? 1,
        maxStock: srcWp.maxStock ?? 200,
        trackOpenClosed: Boolean(srcWp.trackOpenClosed),
        trackBatchExpiry: Boolean(srcWp.trackBatchExpiry),
        openedShelfLifeHours: srcWp.openedShelfLifeHours || null,
        active: true,
        archivedFromActiveList: false,
        closedQty: dstNewClosed,
        openedQty: 0,
        fractionatedQty: 0,
        totalQty: dstNewTotal,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    tx.set(dstLotRef, {
      wardId: targetWardId,
      catalogProductId,
      productName: catProd.name,
      internalCode: catProd.internalCode,
      unit: srcWp.unit || catProd.defaultUnit,
      lotNumber: srcLot.lotNumber,
      expiryDate: srcLot.expiryDate || '',
      closedQty: qty,
      openedQty: 0,
      fractionatedQty: 0,
      totalQty: qty,
      openedAt: null,
      openedExpiresAt: null,
      status: 'active',
      notes: `Transferido de ${srcWard.name}`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    const reason = String(observation || '').trim() || `Transferência entre ${srcWard.name} e ${dstWard.name}`;

    tx.set(doc(collection(db, 'wards', sourceWardId, 'movements')), {
      operationKey: `${opKey}_out`,
      wardId: sourceWardId,
      wardName: srcWard.name,
      catalogProductId,
      productName: catProd.name,
      internalCode: catProd.internalCode,
      categoryName: catProd.categoryName,
      unit: srcWp.unit,
      lotId: srcLot.id,
      lotNumber: srcLot.lotNumber,
      expiryDate: srcLot.expiryDate || '',
      type: 'transferencia_saida',
      stateAction: 'closed_out',
      quantity: qty,
      previousTotal: srcPrevTotal,
      newTotal: srcNewTotal,
      previousClosed: srcPrevClosed,
      newClosed: srcNewClosed,
      previousOpened: Number(srcWp.openedQty || 0),
      newOpened: Number(srcWp.openedQty || 0),
      shiftId: null,
      shiftLabel: 'Transferência ADM',
      technicianId: 'ADM_MASTER',
      technicianName: s.profile.displayName || 'ADM MASTER',
      technicianProfessionalId: 'ADMIN',
      observation: reason,
      reversedMovementId: null,
      isReversed: false,
      reversedBy: null,
      reversedAt: null,
      createdByUid: s.profile.uid,
      createdAt: serverTimestamp()
    });

    tx.set(doc(collection(db, 'wards', targetWardId, 'movements')), {
      operationKey: `${opKey}_in`,
      wardId: targetWardId,
      wardName: dstWard.name,
      catalogProductId,
      productName: catProd.name,
      internalCode: catProd.internalCode,
      categoryName: catProd.categoryName,
      unit: srcWp.unit,
      lotId: dstLotRef.id,
      lotNumber: srcLot.lotNumber,
      expiryDate: srcLot.expiryDate || '',
      type: 'transferencia_entrada',
      stateAction: 'closed_in',
      quantity: qty,
      previousTotal: dstPrevTotal,
      newTotal: dstNewTotal,
      previousClosed: dstPrevClosed,
      newClosed: dstNewClosed,
      previousOpened: dstPrevOpened,
      newOpened: dstPrevOpened,
      shiftId: null,
      shiftLabel: 'Transferência ADM',
      technicianId: 'ADM_MASTER',
      technicianName: s.profile.displayName || 'ADM MASTER',
      technicianProfessionalId: 'ADMIN',
      observation: reason,
      reversedMovementId: null,
      isReversed: false,
      reversedBy: null,
      reversedAt: null,
      createdByUid: s.profile.uid,
      createdAt: serverTimestamp()
    });

    tx.set(lockRef, { wardId: sourceWardId, createdByUid: s.profile.uid, createdAt: serverTimestamp() });

    queueAuditLogInTx(tx, {
      operationId: opKey,
      wardId: sourceWardId,
      wardName: `${srcWard.name} → ${dstWard.name}`,
      productId: catalogProductId,
      productName: catProd.name,
      previousQty: srcPrevTotal,
      newQty: srcNewTotal,
      operationType: 'transferencia_entre_enfermarias',
      justification: reason,
      details: `Transferência de ${qty} ${srcWp.unit} (Lote ${srcLot.lotNumber}) de ${srcWard.name} para ${dstWard.name}.`
    });
  });

  await Promise.all([
    syncAlertsForWardProduct(sourceWardId, catalogProductId),
    syncAlertsForWardProduct(targetWardId, catalogProductId)
  ]);
}

/**
 * Estorno auditável: NUNCA apaga movimentação confirmada.
 * Gera registro 'estorno', recompõe o saldo do lote/enfermaria e marca original como isReversed = true.
 */
export async function reverseMovementAuditable({ wardId, movementId, justification }) {
  const reason = String(justification || '').trim();
  if (!reason) throw new Error('Informe a justificativa obrigatória para o estorno.');

  const s = getState();
  const ward = s.wards.find((w) => w.id === wardId);
  const actor = getActorContext(wardId);
  const opKey = newOperationKey('rev');

  const movRef = doc(db, 'wards', wardId, 'movements', movementId);
  const lockRef = doc(db, 'operationLocks', opKey);

  let affectedProductId = null;

  await runTransaction(db, async (tx) => {
    const lockSnap = await tx.get(lockRef);
    if (lockSnap.exists()) throw new Error('Estorno duplicado bloqueado.');

    const movSnap = await tx.get(movRef);
    if (!movSnap.exists()) throw new Error('Movimentação não encontrada.');
    const orig = movSnap.data();

    if (orig.isReversed || orig.type === 'estorno') {
      throw new Error('Esta movimentação já foi estornada anteriormente.');
    }

    affectedProductId = orig.catalogProductId;
    const wpRef = doc(db, 'wards', wardId, 'wardProducts', orig.catalogProductId);
    const lotRef = doc(db, 'wards', wardId, 'inventoryLots', orig.lotId);

    const wpSnap = await tx.get(wpRef);
    const lotSnap = await tx.get(lotRef);
    if (!wpSnap.exists() || !lotSnap.exists()) {
      throw new Error('Produto ou lote vinculado não encontrado para estorno.');
    }

    const wp = wpSnap.data();
    const lot = lotSnap.data();

    // Delta exato da movimentação original: deltaClosed = newClosed - previousClosed, deltaOpened = newOpened - previousOpened
    const origDeltaClosed = round3(Number(orig.newClosed || 0) - Number(orig.previousClosed || 0));
    const origDeltaOpened = round3(Number(orig.newOpened || 0) - Number(orig.previousOpened || 0));

    const revLotClosed = round3(Number(lot.closedQty || 0) - origDeltaClosed);
    const revLotOpened = round3(Number(lot.openedQty || 0) - origDeltaOpened);
    const revLotTotal = round3(revLotClosed + revLotOpened);

    const revWpClosed = round3(Number(wp.closedQty || 0) - origDeltaClosed);
    const revWpOpened = round3(Number(wp.openedQty || 0) - origDeltaOpened);
    const revWpTotal = round3(revWpClosed + revWpOpened);

    if (revLotClosed < 0 || revLotOpened < 0 || revWpClosed < 0 || revWpOpened < 0) {
      throw new Error(
        'Não é possível estornar esta movimentação porque o saldo resultante ficaria negativo.'
      );
    }

    tx.update(lotRef, {
      closedQty: revLotClosed,
      openedQty: revLotOpened,
      totalQty: revLotTotal,
      status: revLotTotal > 0 ? 'active' : 'depleted',
      updatedAt: serverTimestamp()
    });

    tx.update(wpRef, {
      closedQty: revWpClosed,
      openedQty: revWpOpened,
      totalQty: revWpTotal,
      updatedAt: serverTimestamp()
    });

    tx.update(movRef, {
      isReversed: true,
      reversedBy: actor.technicianName,
      reversedAt: serverTimestamp()
    });

    const revMovRef = doc(collection(db, 'wards', wardId, 'movements'));
    tx.set(revMovRef, {
      operationKey: opKey,
      wardId,
      wardName: ward?.name || orig.wardName || wardId,
      catalogProductId: orig.catalogProductId,
      productName: orig.productName,
      internalCode: orig.internalCode || '',
      categoryName: orig.categoryName || '',
      unit: orig.unit,
      lotId: orig.lotId,
      lotNumber: orig.lotNumber,
      expiryDate: orig.expiryDate || '',
      type: 'estorno',
      stateAction: 'adjustment',
      quantity: orig.quantity,
      previousTotal: Number(wp.totalQty || 0),
      newTotal: revWpTotal,
      previousClosed: Number(wp.closedQty || 0),
      newClosed: revWpClosed,
      previousOpened: Number(wp.openedQty || 0),
      newOpened: revWpOpened,
      shiftId: orig.shiftId || null,
      shiftLabel: `Estorno (${orig.shiftLabel || ''})`,
      technicianId: actor.technicianId,
      technicianName: actor.technicianName,
      technicianProfessionalId: actor.technicianProfessionalId,
      observation: `Estorno de "${orig.type}": ${reason}`,
      reversedMovementId: movementId,
      isReversed: false,
      reversedBy: null,
      reversedAt: null,
      createdByUid: s.profile.uid,
      createdAt: serverTimestamp()
    });

    tx.set(lockRef, { wardId, createdByUid: s.profile.uid, createdAt: serverTimestamp() });

    queueAuditLogInTx(tx, {
      operationId: opKey,
      wardId,
      wardName: ward?.name || wardId,
      technicianId: actor.technicianId,
      technicianName: actor.technicianName,
      productId: orig.catalogProductId,
      productName: orig.productName,
      previousQty: Number(wp.totalQty || 0),
      newQty: revWpTotal,
      operationType: 'estorno_movimentacao',
      justification: reason,
      details: `Estorno da operação ${movementId} (${orig.type} de ${orig.quantity} ${orig.unit}).`
    });
  });

  if (affectedProductId) {
    await syncAlertsForWardProduct(wardId, affectedProductId);
  }
}

function defaultBatchLotTag(prefix = 'ENVIO') {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${prefix}-${dd}${mm}${yyyy}`;
}

function queueClosedEntryInBatch(
  batch,
  {
    s,
    ward,
    wp,
    prevClosed,
    prevOpened,
    qty,
    lotNum,
    expStr,
    shiftLabel,
    observation,
    movementType = 'entrada',
    auditOperationType,
    actor
  }
) {
  const opKey = newOperationKey('mov');
  const nextClosed = round3(prevClosed + qty);
  const nextTotal = round3(nextClosed + prevOpened);

  const wpRef = doc(db, 'wards', ward.id, 'wardProducts', wp.catalogProductId);
  const lotRef = doc(collection(db, 'wards', ward.id, 'inventoryLots'));
  const movRef = doc(collection(db, 'wards', ward.id, 'movements'));
  const lockRef = doc(db, 'operationLocks', opKey);

  batch.set(lotRef, {
    wardId: ward.id,
    catalogProductId: wp.catalogProductId,
    productName: wp.productName,
    internalCode: wp.internalCode || '',
    unit: wp.unit,
    lotNumber: lotNum,
    expiryDate: expStr,
    closedQty: qty,
    openedQty: 0,
    fractionatedQty: 0,
    totalQty: qty,
    openedAt: null,
    openedExpiresAt: null,
    status: 'active',
    notes: observation || shiftLabel,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  batch.update(wpRef, {
    closedQty: nextClosed,
    totalQty: nextTotal,
    updatedAt: serverTimestamp()
  });

  batch.set(movRef, {
    operationKey: opKey,
    wardId: ward.id,
    wardName: ward.name,
    catalogProductId: wp.catalogProductId,
    productName: wp.productName,
    internalCode: wp.internalCode || '',
    categoryName: wp.categoryName || '',
    unit: wp.unit,
    lotId: lotRef.id,
    lotNumber: lotNum,
    expiryDate: expStr,
    type: movementType,
    stateAction: 'closed_in',
    quantity: qty,
    previousTotal: round3(prevClosed + prevOpened),
    newTotal: nextTotal,
    previousClosed: prevClosed,
    newClosed: nextClosed,
    previousOpened: prevOpened,
    newOpened: prevOpened,
    shiftId: null,
    shiftLabel,
    technicianId: actor.technicianId,
    technicianName: actor.technicianName,
    technicianProfessionalId: actor.technicianProfessionalId,
    observation,
    reversedMovementId: null,
    isReversed: false,
    reversedBy: null,
    reversedAt: null,
    createdByUid: s.profile.uid,
    createdAt: serverTimestamp()
  });

  batch.set(lockRef, {
    wardId: ward.id,
    createdByUid: s.profile.uid,
    createdAt: serverTimestamp()
  });

  queueAuditLogInBatch(batch, {
    operationId: opKey,
    wardId: ward.id,
    wardName: ward.name,
    technicianId: actor.technicianId,
    technicianName: actor.technicianName,
    productId: wp.catalogProductId,
    productName: wp.productName,
    previousQty: round3(prevClosed + prevOpened),
    newQty: nextTotal,
    operationType: auditOperationType,
    justification: observation,
    details: `ENTRADA FECHADA de ${qty} ${wp.unit} (Lote ${lotNum}) em ${ward.name}.`
  });

  return 5;
}

/**
 * Lança envio em lote de unidades fechadas do ADM para uma enfermaria de uma só vez.
 */
export async function executeBatchWardDispatch({
  wardId,
  items = [],
  defaultLotNumber = '',
  defaultExpiryDate = '',
  observation = ''
}) {
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    throw new Error('Apenas o ADM MASTER pode informar envio em lote para enfermarias.');
  }
  const ward = s.wards.find((w) => w.id === wardId);
  if (!ward || !ward.active) {
    throw new Error('Enfermaria inválida ou desativada.');
  }

  const validItems = items
    .map((it) => ({
      catalogProductId: it.catalogProductId,
      quantity: round3(it.quantity),
      lotNumber: String(it.lotNumber || defaultLotNumber || defaultBatchLotTag('ENVIO')).trim().toUpperCase(),
      expiryDate: String(it.expiryDate || defaultExpiryDate || '').trim()
    }))
    .filter((it) => Number.isFinite(it.quantity) && it.quantity > 0);

  if (validItems.length === 0) {
    throw new Error('Informe a quantidade que está indo em pelo menos 1 material.');
  }

  const now = new Date();
  const thresholds = s.settings?.expiryAlertDays || [30, 60, 90];
  const wpsByProd = new Map((s.wardProductsByWard[wardId] || []).map((p) => [p.catalogProductId, p]));

  for (const item of validItems) {
    if (!wpsByProd.has(item.catalogProductId)) {
      throw new Error('Um dos produtos selecionados não pertence à lista desta enfermaria.');
    }
    if (item.expiryDate) {
      const exp = computeLotExpiryStatus({ expiryDate: item.expiryDate, openedQty: 0 }, thresholds, now);
      if (exp.isBatchExpired) {
        const wp = wpsByProd.get(item.catalogProductId);
        throw new Error(`A validade informada para "${wp.productName}" já está vencida.`);
      }
    }
  }

  const actor = getActorContext(wardId);
  const obsText = String(observation || '').trim() || 'Envio em lote pelo painel ADM';
  let batch = writeBatch(db);
  let opsInBatch = 0;
  let totalQtySent = 0;

  for (const item of validItems) {
    if (opsInBatch + 5 > 450) {
      await batch.commit();
      batch = writeBatch(db);
      opsInBatch = 0;
    }
    const wp = wpsByProd.get(item.catalogProductId);
    opsInBatch += queueClosedEntryInBatch(batch, {
      s,
      ward,
      wp,
      prevClosed: round3(wp.closedQty || 0),
      prevOpened: round3(wp.openedQty || 0),
      qty: item.quantity,
      lotNum: item.lotNumber || 'S/L',
      expStr: item.expiryDate,
      shiftLabel: 'Envio ADM',
      observation: obsText,
      auditOperationType: 'estoque_entrada',
      actor
    });
    totalQtySent = round3(totalQtySent + item.quantity);
  }

  if (opsInBatch > 0) {
    await batch.commit();
  }

  await Promise.all(validItems.map((it) => syncAlertsForWardProduct(wardId, it.catalogProductId)));
  return { count: validItems.length, totalQtySent };
}

function queueClosedDecreaseInBatch(
  batch,
  { s, ward, wp, prevClosed, prevOpened, deductions, shiftLabel, observation, actor }
) {
  let ops = 0;
  let runningClosed = prevClosed;

  for (const dec of deductions) {
    const opKey = newOperationKey('adj');
    const nextClosed = round3(runningClosed - dec.takeQty);
    const nextTotal = round3(nextClosed + prevOpened);
    const prevTotal = round3(runningClosed + prevOpened);

    const lotRef = doc(db, 'wards', ward.id, 'inventoryLots', dec.lot.id);
    const wpRef = doc(db, 'wards', ward.id, 'wardProducts', wp.catalogProductId);
    const movRef = doc(collection(db, 'wards', ward.id, 'movements'));
    const lockRef = doc(db, 'operationLocks', opKey);

    batch.update(lotRef, {
      closedQty: dec.nextLotClosed,
      openedQty: dec.nextLotOpened,
      totalQty: dec.nextLotTotal,
      status: dec.nextStatus,
      updatedAt: serverTimestamp()
    });
    batch.update(wpRef, {
      closedQty: nextClosed,
      totalQty: nextTotal,
      updatedAt: serverTimestamp()
    });
    batch.set(movRef, {
      operationKey: opKey,
      wardId: ward.id,
      wardName: ward.name,
      catalogProductId: wp.catalogProductId,
      productName: wp.productName,
      internalCode: wp.internalCode || '',
      categoryName: wp.categoryName || '',
      unit: wp.unit,
      lotId: dec.lot.id,
      lotNumber: dec.lot.lotNumber || 'S/L',
      expiryDate: dec.lot.expiryDate || '',
      type: 'ajuste',
      stateAction: 'closed_out',
      quantity: dec.takeQty,
      previousTotal: prevTotal,
      newTotal: nextTotal,
      previousClosed: runningClosed,
      newClosed: nextClosed,
      previousOpened: prevOpened,
      newOpened: prevOpened,
      shiftId: null,
      shiftLabel,
      technicianId: actor.technicianId,
      technicianName: actor.technicianName,
      technicianProfessionalId: actor.technicianProfessionalId,
      observation,
      reversedMovementId: null,
      isReversed: false,
      reversedBy: null,
      reversedAt: null,
      createdByUid: s.profile.uid,
      createdAt: serverTimestamp()
    });
    batch.set(lockRef, {
      wardId: ward.id,
      createdByUid: s.profile.uid,
      createdAt: serverTimestamp()
    });
    queueAuditLogInBatch(batch, {
      operationId: opKey,
      wardId: ward.id,
      wardName: ward.name,
      technicianId: actor.technicianId,
      technicianName: actor.technicianName,
      productId: wp.catalogProductId,
      productName: wp.productName,
      previousQty: prevTotal,
      newQty: nextTotal,
      operationType: 'estoque_ajuste',
      justification: observation,
      details: `AJUSTE FECHADO de -${dec.takeQty} ${wp.unit} (Lote ${dec.lot.lotNumber || 'S/L'}) em ${ward.name}.`
    });

    runningClosed = nextClosed;
    ops += 5;
  }

  return ops;
}

function queueOpenedEntryInBatch(
  batch,
  { s, ward, wp, prevClosed, prevOpened, qty, lotNum, expStr, shiftLabel, observation, movementType = 'ajuste', actor }
) {
  const opKey = newOperationKey('mov');
  const nextOpened = round3(prevOpened + qty);
  const nextTotal = round3(prevClosed + nextOpened);
  const shelfHours = Number(wp.openedShelfLifeHours || 0);
  const openedExpiresAt =
    shelfHours > 0 ? Timestamp.fromDate(new Date(Date.now() + shelfHours * 3600000)) : null;

  const wpRef = doc(db, 'wards', ward.id, 'wardProducts', wp.catalogProductId);
  const lotRef = doc(collection(db, 'wards', ward.id, 'inventoryLots'));
  const movRef = doc(collection(db, 'wards', ward.id, 'movements'));
  const lockRef = doc(db, 'operationLocks', opKey);

  batch.set(lotRef, {
    wardId: ward.id,
    catalogProductId: wp.catalogProductId,
    productName: wp.productName,
    internalCode: wp.internalCode || '',
    unit: wp.unit,
    lotNumber: lotNum,
    expiryDate: expStr,
    closedQty: 0,
    openedQty: qty,
    fractionatedQty: 0,
    totalQty: qty,
    openedAt: serverTimestamp(),
    openedExpiresAt,
    status: 'active',
    notes: observation || shiftLabel,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  batch.update(wpRef, {
    openedQty: nextOpened,
    totalQty: nextTotal,
    updatedAt: serverTimestamp()
  });

  batch.set(movRef, {
    operationKey: opKey,
    wardId: ward.id,
    wardName: ward.name,
    catalogProductId: wp.catalogProductId,
    productName: wp.productName,
    internalCode: wp.internalCode || '',
    categoryName: wp.categoryName || '',
    unit: wp.unit,
    lotId: lotRef.id,
    lotNumber: lotNum,
    expiryDate: expStr,
    type: movementType,
    stateAction: 'opened_in',
    quantity: qty,
    previousTotal: round3(prevClosed + prevOpened),
    newTotal: nextTotal,
    previousClosed: prevClosed,
    newClosed: prevClosed,
    previousOpened: prevOpened,
    newOpened: nextOpened,
    shiftId: null,
    shiftLabel,
    technicianId: actor.technicianId,
    technicianName: actor.technicianName,
    technicianProfessionalId: actor.technicianProfessionalId,
    observation,
    reversedMovementId: null,
    isReversed: false,
    reversedBy: null,
    reversedAt: null,
    createdByUid: s.profile.uid,
    createdAt: serverTimestamp()
  });

  batch.set(lockRef, {
    wardId: ward.id,
    createdByUid: s.profile.uid,
    createdAt: serverTimestamp()
  });

  queueAuditLogInBatch(batch, {
    operationId: opKey,
    wardId: ward.id,
    wardName: ward.name,
    technicianId: actor.technicianId,
    technicianName: actor.technicianName,
    productId: wp.catalogProductId,
    productName: wp.productName,
    previousQty: round3(prevClosed + prevOpened),
    newQty: nextTotal,
    operationType: 'estoque_ajuste',
    justification: observation,
    details: `AJUSTE ABERTO de +${qty} ${wp.unit} (Lote ${lotNum}) em ${ward.name}.`
  });

  return 5;
}

function queueOpenedDecreaseInBatch(
  batch,
  { s, ward, wp, prevClosed, prevOpened, deductions, shiftLabel, observation, actor }
) {
  let ops = 0;
  let runningOpened = prevOpened;

  for (const dec of deductions) {
    const opKey = newOperationKey('adj');
    const nextOpened = round3(runningOpened - dec.takeQty);
    const nextTotal = round3(prevClosed + nextOpened);
    const prevTotal = round3(prevClosed + runningOpened);

    const lotRef = doc(db, 'wards', ward.id, 'inventoryLots', dec.lot.id);
    const wpRef = doc(db, 'wards', ward.id, 'wardProducts', wp.catalogProductId);
    const movRef = doc(collection(db, 'wards', ward.id, 'movements'));
    const lockRef = doc(db, 'operationLocks', opKey);

    const lotPatch = {
      closedQty: dec.nextLotClosed,
      openedQty: dec.nextLotOpened,
      totalQty: dec.nextLotTotal,
      status: dec.nextStatus,
      updatedAt: serverTimestamp()
    };
    if (dec.nextLotOpened === 0) {
      lotPatch.openedAt = null;
      lotPatch.openedExpiresAt = null;
    }

    batch.update(lotRef, lotPatch);
    batch.update(wpRef, {
      openedQty: nextOpened,
      totalQty: nextTotal,
      updatedAt: serverTimestamp()
    });
    batch.set(movRef, {
      operationKey: opKey,
      wardId: ward.id,
      wardName: ward.name,
      catalogProductId: wp.catalogProductId,
      productName: wp.productName,
      internalCode: wp.internalCode || '',
      categoryName: wp.categoryName || '',
      unit: wp.unit,
      lotId: dec.lot.id,
      lotNumber: dec.lot.lotNumber || 'S/L',
      expiryDate: dec.lot.expiryDate || '',
      type: 'ajuste',
      stateAction: 'opened_out',
      quantity: dec.takeQty,
      previousTotal: prevTotal,
      newTotal: nextTotal,
      previousClosed: prevClosed,
      newClosed: prevClosed,
      previousOpened: runningOpened,
      newOpened: nextOpened,
      shiftId: null,
      shiftLabel,
      technicianId: actor.technicianId,
      technicianName: actor.technicianName,
      technicianProfessionalId: actor.technicianProfessionalId,
      observation,
      reversedMovementId: null,
      isReversed: false,
      reversedBy: null,
      reversedAt: null,
      createdByUid: s.profile.uid,
      createdAt: serverTimestamp()
    });
    batch.set(lockRef, {
      wardId: ward.id,
      createdByUid: s.profile.uid,
      createdAt: serverTimestamp()
    });
    queueAuditLogInBatch(batch, {
      operationId: opKey,
      wardId: ward.id,
      wardName: ward.name,
      technicianId: actor.technicianId,
      technicianName: actor.technicianName,
      productId: wp.catalogProductId,
      productName: wp.productName,
      previousQty: prevTotal,
      newQty: nextTotal,
      operationType: 'estoque_ajuste',
      justification: observation,
      details: `AJUSTE ABERTO de -${dec.takeQty} ${wp.unit} (Lote ${dec.lot.lotNumber || 'S/L'}) em ${ward.name}.`
    });

    runningOpened = nextOpened;
    ops += 5;
  }

  return ops;
}

/**
 * Atualiza em massa as quantidades fechada e/ou aberta de vários materiais de uma enfermaria.
 */
export async function executeBatchWardClosedEdit({
  wardId,
  edits = [],
  defaultLotNumber = '',
  defaultExpiryDate = '',
  observation = ''
}) {
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    throw new Error('Apenas o ADM MASTER pode editar quantidades em lote.');
  }
  const ward = s.wards.find((w) => w.id === wardId);
  if (!ward || !ward.active) {
    throw new Error('Enfermaria inválida ou desativada.');
  }

  const wpsByProd = new Map((s.wardProductsByWard[wardId] || []).map((p) => [p.catalogProductId, p]));
  const lotsByProd = new Map();
  for (const lot of s.lotsByWard[wardId] || []) {
    if (!lotsByProd.has(lot.catalogProductId)) lotsByProd.set(lot.catalogProductId, []);
    lotsByProd.get(lot.catalogProductId).push(lot);
  }

  const cleanDefaultExp = String(defaultExpiryDate || '').trim();
  if (cleanDefaultExp) {
    const exp = computeLotExpiryStatus({ expiryDate: cleanDefaultExp, openedQty: 0 }, s.settings?.expiryAlertDays || [30, 60, 90], new Date());
    if (exp.isBatchExpired) {
      throw new Error('A data de validade padrão informada já está vencida.');
    }
  }

  const planned = [];
  for (const edit of edits) {
    const wp = wpsByProd.get(edit.catalogProductId);
    if (!wp) continue;
    const prodLots = (lotsByProd.get(edit.catalogProductId) || []).map((l) => ({ ...l }));
    const closedPlan =
      edit.targetClosedQty !== undefined
        ? planClosedStockAdjustment(wp, prodLots, edit.targetClosedQty)
        : { action: 'noop', delta: 0, targetClosed: round3(wp.closedQty || 0), deductions: [] };

    // Aplica deduções fechadas virtualmente nos lotes antes de planejar ajuste aberto
    if (closedPlan.action === 'decrease') {
      const decMap = new Map(closedPlan.deductions.map((d) => [d.lot.id, d]));
      for (const l of prodLots) {
        const d = decMap.get(l.id);
        if (d) {
          l.closedQty = d.nextLotClosed;
          l.totalQty = d.nextLotTotal;
          l.status = d.nextStatus;
        }
      }
    }

    const openedPlan =
      edit.targetOpenedQty !== undefined
        ? planOpenedStockAdjustment(wp, prodLots, edit.targetOpenedQty)
        : { action: 'noop', delta: 0, targetOpened: round3(wp.openedQty || 0), deductions: [] };

    let receivedOverrideChanged = false;
    let nextReceivedOverride = wp.receivedQtyOverride ?? null;
    if (edit.receivedQtyOverride !== undefined) {
      const normalizedNext =
        edit.receivedQtyOverride === null || edit.receivedQtyOverride === ''
          ? null
          : round3(edit.receivedQtyOverride);
      if (normalizedNext !== null && (!Number.isFinite(normalizedNext) || normalizedNext < 0)) {
        throw new Error(`Qntd. que recebeu inválida para ${wp.productName}: informe zero ou maior.`);
      }
      const prevNorm =
        wp.receivedQtyOverride === null || wp.receivedQtyOverride === undefined
          ? null
          : round3(wp.receivedQtyOverride);
      if (normalizedNext !== prevNorm) {
        receivedOverrideChanged = true;
        nextReceivedOverride = normalizedNext;
      }
    }

    if (closedPlan.action !== 'noop' || openedPlan.action !== 'noop' || receivedOverrideChanged) {
      planned.push({ wp, closedPlan, openedPlan, receivedOverrideChanged, nextReceivedOverride });
    }
  }

  if (planned.length === 0) {
    throw new Error('Nenhuma quantidade foi alterada.');
  }

  const actor = getActorContext(wardId);
  const obsText = String(observation || '').trim() || 'Edição direta de quantidades pelo ADM MASTER';
  const lotNum = String(defaultLotNumber || defaultBatchLotTag('AJUSTE')).trim().toUpperCase();
  let batch = writeBatch(db);
  let opsInBatch = 0;

  for (const { wp, closedPlan, openedPlan, receivedOverrideChanged, nextReceivedOverride } of planned) {
    let runningClosed = round3(wp.closedQty || 0);
    const prevOpened = round3(wp.openedQty || 0);

    if (closedPlan.action === 'increase') {
      if (opsInBatch + 5 > 450) {
        await batch.commit();
        batch = writeBatch(db);
        opsInBatch = 0;
      }
      opsInBatch += queueClosedEntryInBatch(batch, {
        s,
        ward,
        wp,
        prevClosed: runningClosed,
        prevOpened,
        qty: closedPlan.delta,
        lotNum,
        expStr: cleanDefaultExp,
        shiftLabel: 'Edição ADM',
        observation: obsText,
        movementType: 'ajuste',
        auditOperationType: 'estoque_ajuste',
        actor
      });
      runningClosed = closedPlan.targetClosed;
    } else if (closedPlan.action === 'decrease') {
      const neededOps = closedPlan.deductions.length * 5;
      if (opsInBatch > 0 && opsInBatch + neededOps > 450) {
        await batch.commit();
        batch = writeBatch(db);
        opsInBatch = 0;
      }
      opsInBatch += queueClosedDecreaseInBatch(batch, {
        s,
        ward,
        wp,
        prevClosed: runningClosed,
        prevOpened,
        deductions: closedPlan.deductions,
        shiftLabel: 'Edição ADM',
        observation: obsText,
        actor
      });
      runningClosed = closedPlan.targetClosed;
    }

    if (openedPlan.action === 'increase') {
      if (opsInBatch + 5 > 450) {
        await batch.commit();
        batch = writeBatch(db);
        opsInBatch = 0;
      }
      opsInBatch += queueOpenedEntryInBatch(batch, {
        s,
        ward,
        wp,
        prevClosed: runningClosed,
        prevOpened,
        qty: openedPlan.delta,
        lotNum,
        expStr: cleanDefaultExp,
        shiftLabel: 'Edição ADM',
        observation: obsText,
        movementType: 'ajuste',
        actor
      });
    } else if (openedPlan.action === 'decrease') {
      const neededOps = openedPlan.deductions.length * 5;
      if (opsInBatch > 0 && opsInBatch + neededOps > 450) {
        await batch.commit();
        batch = writeBatch(db);
        opsInBatch = 0;
      }
      opsInBatch += queueOpenedDecreaseInBatch(batch, {
        s,
        ward,
        wp,
        prevClosed: runningClosed,
        prevOpened,
        deductions: openedPlan.deductions,
        shiftLabel: 'Edição ADM',
        observation: obsText,
        actor
      });
    }

    if (receivedOverrideChanged) {
      if (opsInBatch + 2 > 450) {
        await batch.commit();
        batch = writeBatch(db);
        opsInBatch = 0;
      }
      const wpRef = doc(db, 'wards', ward.id, 'wardProducts', wp.catalogProductId);
      batch.update(wpRef, {
        receivedQtyOverride: nextReceivedOverride,
        updatedAt: serverTimestamp()
      });
      queueAuditLogInBatch(batch, {
        wardId: ward.id,
        wardName: ward.name,
        technicianId: actor.technicianId,
        technicianName: actor.technicianName,
        productId: wp.catalogProductId,
        productName: wp.productName,
        previousQty: wp.receivedQtyOverride ?? null,
        newQty: nextReceivedOverride,
        operationType: 'estoque_ajuste',
        justification: obsText,
        details:
          nextReceivedOverride === null
            ? `Qntd. que recebeu redefinida para cálculo automático em ${ward.name}.`
            : `Qntd. que recebeu ajustada manualmente para ${nextReceivedOverride} ${wp.unit} em ${ward.name}.`
      });
      opsInBatch += 2;
    }
  }

  if (opsInBatch > 0) {
    await batch.commit();
  }

  await Promise.all(planned.map(({ wp }) => syncAlertsForWardProduct(wardId, wp.catalogProductId)));
  return { count: planned.length };
}

/**
 * Aplica quantidade fechada diretamente a partir do formulário do Catálogo Central,
 * vinculando automaticamente o produto às enfermarias selecionadas quando necessário.
 */
export async function applyCatalogWardStockDistribution({
  catalogProductId,
  productData,
  wardIds = [],
  quantity,
  mode = 'add',
  defaultLotNumber = '',
  defaultExpiryDate = ''
}) {
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    throw new Error('Apenas o ADM MASTER pode distribuir estoque pelo catálogo.');
  }

  const qty = round3(quantity);
  if (!Number.isFinite(qty) || qty < 0) {
    throw new Error('Informe uma quantidade fechada válida (zero ou maior).');
  }

  const cleanExp = String(defaultExpiryDate || '').trim();
  if (qty > 0 && cleanExp) {
    const exp = computeLotExpiryStatus(
      { expiryDate: cleanExp, openedQty: 0 },
      s.settings?.expiryAlertDays || [30, 60, 90],
      new Date()
    );
    if (exp.isBatchExpired) {
      throw new Error('A data de validade informada já está vencida.');
    }
  }

  const targets = [...new Set(wardIds.filter(Boolean))];
  if (targets.length === 0) return { linkedOrUpdatedWards: 0 };

  const lotNum = String(defaultLotNumber || defaultBatchLotTag('CAT')).trim().toUpperCase();
  let batch = writeBatch(db);
  let opsInBatch = 0;
  const touchedWards = [];

  for (const wid of targets) {
    const ward = (s.wards || []).find((w) => w.id === wid && w.active);
    if (!ward) continue;

    const existingWp = (s.wardProductsByWard[wid] || []).find((p) => p.catalogProductId === catalogProductId);
    const actor = getActorContext(wid);

    if (existingWp && !existingWp.archivedFromActiveList) {
      const prevClosed = round3(existingWp.closedQty || 0);
      const prevOpened = round3(existingWp.openedQty || 0);

      if (mode === 'set') {
        const lots = (s.lotsByWard[wid] || []).filter((l) => l.catalogProductId === catalogProductId);
        const plan = planClosedStockAdjustment(existingWp, lots, qty);
        if (plan.action === 'increase') {
          if (opsInBatch + 5 > 450) {
            await batch.commit();
            batch = writeBatch(db);
            opsInBatch = 0;
          }
          opsInBatch += queueClosedEntryInBatch(batch, {
            s,
            ward,
            wp: existingWp,
            prevClosed,
            prevOpened,
            qty: plan.delta,
            lotNum,
            expStr: cleanExp,
            shiftLabel: 'Catálogo Central',
            observation: 'Quantidade fechada definida pelo formulário do Catálogo Central',
            auditOperationType: 'estoque_entrada',
            actor
          });
          touchedWards.push(wid);
        } else if (plan.action === 'decrease') {
          const neededOps = plan.deductions.length * 5;
          if (opsInBatch > 0 && opsInBatch + neededOps > 450) {
            await batch.commit();
            batch = writeBatch(db);
            opsInBatch = 0;
          }
          opsInBatch += queueClosedDecreaseInBatch(batch, {
            s,
            ward,
            wp: existingWp,
            prevClosed,
            prevOpened,
            deductions: plan.deductions,
            shiftLabel: 'Catálogo Central',
            observation: 'Quantidade fechada definida pelo formulário do Catálogo Central',
            actor
          });
          touchedWards.push(wid);
        }
      } else if (qty > 0) {
        if (opsInBatch + 5 > 450) {
          await batch.commit();
          batch = writeBatch(db);
          opsInBatch = 0;
        }
        opsInBatch += queueClosedEntryInBatch(batch, {
          s,
          ward,
          wp: existingWp,
          prevClosed,
          prevOpened,
          qty,
          lotNum,
          expStr: cleanExp,
          shiftLabel: 'Catálogo Central',
          observation: 'Envio fechado informado pelo formulário do Catálogo Central',
          auditOperationType: 'estoque_entrada',
          actor
        });
        touchedWards.push(wid);
      }
    } else {
      const neededOps = qty > 0 ? 5 : 2;
      if (opsInBatch + neededOps > 450) {
        await batch.commit();
        batch = writeBatch(db);
        opsInBatch = 0;
      }

      const prevClosed = existingWp ? round3(existingWp.closedQty || 0) : 0;
      const prevOpened = existingWp ? round3(existingWp.openedQty || 0) : 0;
      const prevFrac = existingWp ? round3(existingWp.fractionatedQty || 0) : 0;
      const startClosed = round3(prevClosed + qty);
      const startTotal = round3(startClosed + prevOpened);
      const unit = productData.defaultUnit || 'UN';
      const wpRef = doc(db, 'wards', wid, 'wardProducts', catalogProductId);

      batch.set(wpRef, {
        wardId: wid,
        catalogProductId,
        productName: productData.name,
        internalCode: productData.internalCode,
        categoryId: productData.categoryId,
        categoryName: productData.categoryName,
        typeGroup: productData.typeGroup || 'general',
        unit,
        initialQuantity: qty,
        minStock: 1,
        maxStock: 200,
        trackOpenClosed: Boolean(productData.requiresOpenClosedControl),
        trackBatchExpiry: Boolean(productData.requiresBatchControl),
        openedShelfLifeHours: productData.defaultShelfLifeAfterOpenHours ?? null,
        active: productData.active !== undefined ? Boolean(productData.active) : true,
        archivedFromActiveList: false,
        closedQty: startClosed,
        openedQty: prevOpened,
        fractionatedQty: prevFrac,
        totalQty: startTotal,
        createdAt: existingWp?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      if (qty > 0) {
        const opKey = newOperationKey('catinit');
        const lotRef = doc(collection(db, 'wards', wid, 'inventoryLots'));
        const movRef = doc(collection(db, 'wards', wid, 'movements'));
        const lockRef = doc(db, 'operationLocks', opKey);

        batch.set(lotRef, {
          wardId: wid,
          catalogProductId,
          productName: productData.name,
          internalCode: productData.internalCode || '',
          unit,
          lotNumber: lotNum,
          expiryDate: cleanExp,
          closedQty: qty,
          openedQty: 0,
          fractionatedQty: 0,
          totalQty: qty,
          openedAt: null,
          openedExpiresAt: null,
          status: 'active',
          notes: 'Quantidade inicial informada no Catálogo Central',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        batch.set(movRef, {
          operationKey: opKey,
          wardId: wid,
          wardName: ward.name,
          catalogProductId,
          productName: productData.name,
          internalCode: productData.internalCode || '',
          categoryName: productData.categoryName || '',
          unit,
          lotId: lotRef.id,
          lotNumber: lotNum,
          expiryDate: cleanExp,
          type: 'entrada',
          stateAction: 'closed_in',
          quantity: qty,
          previousTotal: round3(prevClosed + prevOpened),
          newTotal: startTotal,
          previousClosed: prevClosed,
          newClosed: startClosed,
          previousOpened: prevOpened,
          newOpened: prevOpened,
          shiftId: null,
          shiftLabel: 'Catálogo Central',
          technicianId: actor.technicianId,
          technicianName: actor.technicianName,
          technicianProfessionalId: actor.technicianProfessionalId,
          observation: 'Quantidade inicial cadastrada pelo Catálogo Central',
          reversedMovementId: null,
          isReversed: false,
          reversedBy: null,
          reversedAt: null,
          createdByUid: s.profile.uid,
          createdAt: serverTimestamp()
        });
        batch.set(lockRef, {
          wardId: wid,
          createdByUid: s.profile.uid,
          createdAt: serverTimestamp()
        });
      }

      queueAuditLogInBatch(batch, {
        wardId: wid,
        wardName: ward.name,
        technicianId: actor.technicianId,
        technicianName: actor.technicianName,
        productId: catalogProductId,
        productName: productData.name,
        previousQty: round3(prevClosed + prevOpened),
        newQty: startTotal,
        operationType: 'lista_produto_adicionado',
        details: `Produto ${productData.name} vinculado pelo Catálogo Central à ${ward.name} (Qtd fechada: ${qty} ${unit}).`
      });

      opsInBatch += neededOps;
      touchedWards.push(wid);
    }
  }

  if (opsInBatch > 0) {
    await batch.commit();
  }

  await Promise.all(touchedWards.map((wid) => syncAlertsForWardProduct(wid, catalogProductId)));
  return { linkedOrUpdatedWards: touchedWards.length };
}

