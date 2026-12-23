import { addDoc, collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config.js';
import {
  getAllLotsFlat,
  getAllMovementsFlat,
  getAllPhysicalAuditsFlat,
  getAllShiftsFlat,
  getAllWardProductsFlat,
  getState
} from '../state/store.js';
import { recordAuditLog } from './auditHelper.js';

export async function saveSystemSettings({
  institutionName,
  expiryAlertDays,
  inactivityTimeoutMinutes,
  maxPinAttempts,
  pinLockoutMinutes
}) {
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    throw new Error('Apenas o ADM MASTER pode alterar configurações globais.');
  }

  const parsedDays = (Array.isArray(expiryAlertDays) ? expiryAlertDays : [30, 60, 90])
    .map((n) => Math.round(Number(n)))
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  const payload = {
    institutionName: String(institutionName || 'VFAS CONTROL').trim(),
    expiryAlertDays: parsedDays.length > 0 ? parsedDays : [30, 60, 90],
    inactivityTimeoutMinutes: Math.max(1, Math.round(Number(inactivityTimeoutMinutes || 5))),
    maxPinAttempts: Math.max(3, Math.round(Number(maxPinAttempts || 5))),
    pinLockoutMinutes: Math.max(1, Math.round(Number(pinLockoutMinutes || 5))),
    updatedAt: serverTimestamp()
  };

  await setDoc(doc(db, 'settings', 'system'), payload, { merge: true });
  await recordAuditLog({
    operationType: 'configuracoes_atualizadas',
    details: `Configurações atualizadas: Alertas de validade (${payload.expiryAlertDays.join(', ')}d), Inatividade (${payload.inactivityTimeoutMinutes}m), Bloqueio PIN (${payload.maxPinAttempts} tentativas / ${payload.pinLockoutMinutes}m).`
  });
}

export async function createSystemBackupSnapshot({ automatic = false } = {}) {
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    throw new Error('Apenas o ADM MASTER pode gerar backups institucionais.');
  }

  const snapshot = {
    generatedAt: new Date().toISOString(),
    projectId: 'sige-hospitalar-vfas',
    lgpdCompliance: 'Sem dados clínicos ou pessoais de pacientes — exclusivo para gestão de estoque e materiais.',
    settings: s.settings,
    wards: s.wards,
    categories: s.categories,
    catalogProducts: s.catalogProducts,
    wardProducts: getAllWardProductsFlat(s),
    inventoryLots: getAllLotsFlat(s),
    shifts: getAllShiftsFlat(s),
    movements: getAllMovementsFlat(s),
    physicalAudits: getAllPhysicalAuditsFlat(s),
    replenishmentRequests: s.replenishments,
    alerts: s.alerts,
    technicians: s.technicians.map((t) => ({
      id: t.id,
      fullName: t.fullName,
      professionalId: t.professionalId,
      authorizedWards: t.authorizedWards,
      active: t.active
      // PIN hashes omitidos do arquivo exportável por segurança
    })),
    auditLogsCount: s.auditLogs.length
  };

  const jsonStr = JSON.stringify(snapshot, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
  const sizeKb = Math.round((blob.size / 1024) * 10) / 10;

  if (!automatic) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vfas-control-backup-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  await addDoc(collection(db, 'backups'), {
    type: automatic ? 'automatico' : 'manual',
    sizeKb,
    recordsSummary: {
      wards: snapshot.wards.length,
      catalogProducts: snapshot.catalogProducts.length,
      wardProducts: snapshot.wardProducts.length,
      lots: snapshot.inventoryLots.length,
      movements: snapshot.movements.length
    },
    createdBy: s.profile.displayName || 'ADM MASTER',
    createdAt: serverTimestamp()
  });

  await setDoc(
    doc(db, 'settings', 'system'),
    { lastBackupAt: serverTimestamp(), updatedAt: serverTimestamp() },
    { merge: true }
  );

  await recordAuditLog({
    operationType: automatic ? 'backup_automatico' : 'backup_manual',
    details: `Backup ${automatic ? 'automático' : 'manual'} registrado (${sizeKb} KB, ${snapshot.movements.length} movimentações).`
  });

  return { sizeKb };
}
