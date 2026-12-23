import { addDoc, collection, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config.js';
import { getState } from '../state/store.js';
import { newOperationKey } from '../utils/format.js';

export function buildAuditPayload({
  wardId = 'ADM',
  wardName = 'Administração Geral',
  productId = null,
  productName = '',
  previousQty = null,
  newQty = null,
  operationType,
  justification = '',
  details = '',
  technicianId = null,
  technicianName = null,
  operationId = null
}) {
  const s = getState();
  const profile = s.profile;
  const activeTech = s.activeTechnician;

  const resolvedWardId = profile?.role === 'ward' ? profile.wardId : wardId || 'ADM';
  const resolvedTechId =
    technicianId ?? (profile?.role === 'adm_master' ? 'ADM_MASTER' : activeTech?.id || null);
  const resolvedTechName =
    technicianName ??
    (profile?.role === 'adm_master'
      ? profile.displayName || 'ADM MASTER'
      : activeTech?.fullName || profile?.displayName || 'Enfermaria');

  return {
    operationId: operationId || newOperationKey('aud'),
    wardId: resolvedWardId,
    wardName: wardName || (resolvedWardId === 'ADM' ? 'Administração Geral' : resolvedWardId),
    userUid: profile?.uid || '',
    userRole: profile?.role || 'ward',
    technicianId: resolvedTechId,
    technicianName: resolvedTechName,
    productId: productId || null,
    productName: productName || '',
    previousQty: previousQty === null || previousQty === undefined ? null : Number(previousQty),
    newQty: newQty === null || newQty === undefined ? null : Number(newQty),
    operationType: String(operationType || 'operacao'),
    justification: String(justification || ''),
    details: String(details || ''),
    createdAt: serverTimestamp()
  };
}

export function queueAuditLogInTx(tx, params) {
  const ref = doc(collection(db, 'auditLogs'));
  tx.set(ref, buildAuditPayload(params));
  return ref;
}

export function queueAuditLogInBatch(batch, params) {
  const ref = doc(collection(db, 'auditLogs'));
  batch.set(ref, buildAuditPayload(params));
  return ref;
}

export async function recordAuditLog(params) {
  await addDoc(collection(db, 'auditLogs'), buildAuditPayload(params));
}

