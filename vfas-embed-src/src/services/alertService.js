import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { db } from '../firebase/config.js';
import { getState } from '../state/store.js';
import { computeLotExpiryStatus } from './domain.js';

export const ACTIVE_ALERT_TYPES = new Set(['estoque_zerado', 'estoque_baixo', 'produto_vencido']);

export function isProductIssueAlert(alert) {
  return Boolean(alert && ACTIVE_ALERT_TYPES.has(alert.type));
}

export function formatAlertSeverityLabel() {
  return 'ALERTA';
}

/**
 * Sincroniza alertas determinísticos apenas para produtos em falta (zerado/abaixo do mínimo)
 * ou fora da validade (lote/pós-abertura vencido), lendo o estado atualizado direto do Firestore
 * para evitar alertas falsos por atraso de cache/snapshot após gravações.
 */
export async function syncAlertsForWardProduct(wardId, catalogProductId) {
  const s = getState();
  const ward = s.wards.find((w) => w.id === wardId);
  const wardName = ward?.name || wardId;

  const wpSnap = await getDoc(doc(db, 'wards', wardId, 'wardProducts', catalogProductId));
  if (!wpSnap.exists()) return;
  const wp = { id: wpSnap.id, ...wpSnap.data() };

  const settings = s.settings || {};
  const thresholds = settings.expiryAlertDays || [30, 60, 90];
  const now = new Date();

  const stockAlertId = `stock_${wardId}_${catalogProductId}`;
  const stockAlertRef = doc(db, 'alerts', stockAlertId);

  if (wp.active && !wp.archivedFromActiveList) {
    const total = Number(wp.totalQty || 0);
    const min = Number(wp.minStock || 0);

    if (total <= 0) {
      await setDoc(
        stockAlertRef,
        {
          wardId,
          wardName,
          type: 'estoque_zerado',
          severity: 'critical',
          title: `Estoque zerado — ${wp.productName}`,
          message: `${wardName} está com saldo ZERO para ${wp.productName} (Mínimo: ${min} ${wp.unit}).`,
          relatedEntityId: catalogProductId,
          relatedProductId: catalogProductId,
          daysToExpire: null,
          acknowledged: false,
          acknowledgedBy: null,
          acknowledgedAt: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } else if (total <= min) {
      await setDoc(
        stockAlertRef,
        {
          wardId,
          wardName,
          type: 'estoque_baixo',
          severity: 'warning',
          title: `Estoque abaixo do mínimo — ${wp.productName}`,
          message: `${wardName}: saldo atual ${total} ${wp.unit} (Mínimo configurado: ${min} ${wp.unit}).`,
          relatedEntityId: catalogProductId,
          relatedProductId: catalogProductId,
          daysToExpire: null,
          acknowledged: false,
          acknowledgedBy: null,
          acknowledgedAt: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } else {
      await deleteDoc(stockAlertRef).catch(() => {});
    }
  } else {
    await deleteDoc(stockAlertRef).catch(() => {});
  }

  // Verifica lotes atualizados do produto para validade vencida
  const lotsSnap = await getDocs(
    query(collection(db, 'wards', wardId, 'inventoryLots'), where('catalogProductId', '==', catalogProductId))
  );

  for (const lotDoc of lotsSnap.docs) {
    const lot = { id: lotDoc.id, ...lotDoc.data() };
    const lotAlertId = `expiry_${wardId}_${lot.id}`;
    const lotAlertRef = doc(db, 'alerts', lotAlertId);

    if (Number(lot.totalQty || 0) <= 0) {
      await deleteDoc(lotAlertRef).catch(() => {});
      continue;
    }

    const exp = computeLotExpiryStatus(lot, thresholds, now);

    if (exp.isExpired) {
      await setDoc(
        lotAlertRef,
        {
          wardId,
          wardName,
          type: 'produto_vencido',
          severity: 'critical',
          title: `Fora da validade — ${wp.productName}`,
          message: `${wardName}, Lote ${lot.lotNumber} (${lot.totalQty} ${wp.unit}): ${exp.statusLabel}. Uso bloqueado; proceda com descarte.`,
          relatedEntityId: lot.id,
          relatedProductId: catalogProductId,
          daysToExpire: exp.daysToExpire ?? 0,
          acknowledged: false,
          acknowledgedBy: null,
          acknowledgedAt: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } else {
      await deleteDoc(lotAlertRef).catch(() => {});
    }
  }
}

export async function acknowledgeAlert(alertId) {
  const s = getState();
  const actorName =
    s.profile?.role === 'adm_master'
      ? s.profile.displayName || 'ADM MASTER'
      : s.activeTechnician?.fullName || s.profile?.displayName || 'Enfermaria';

  await updateDoc(doc(db, 'alerts', alertId), {
    acknowledged: true,
    acknowledgedBy: actorName,
    acknowledgedAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}
