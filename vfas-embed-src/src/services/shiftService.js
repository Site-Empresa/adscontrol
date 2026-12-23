import {
  collection,
  doc,
  runTransaction,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase/config.js';
import { getState } from '../state/store.js';
import { queueAuditLogInTx } from './auditHelper.js';
import { computeShiftSummary } from './domain.js';

export async function openWardShift({ wardId, shiftType }) {
  const s = getState();
  const ward = s.wards.find((w) => w.id === wardId);
  if (!ward) throw new Error('Enfermaria não encontrada.');
  if (!s.activeTechnician) {
    throw new Error('Identifique-se com seu PIN de 4 dígitos para iniciar o plantão.');
  }

  const wardRef = doc(db, 'wards', wardId);
  const shiftRef = doc(collection(db, 'wards', wardId, 'shifts'));
  const tech = s.activeTechnician;

  await runTransaction(db, async (tx) => {
    const wardSnap = await tx.get(wardRef);
    if (!wardSnap.exists()) throw new Error('Enfermaria não encontrada.');
    if (wardSnap.data().activeShiftId) {
      throw new Error('Já existe um plantão em andamento nesta enfermaria. Encerre-o antes de abrir outro.');
    }

    tx.set(shiftRef, {
      wardId,
      shiftType: String(shiftType || 'Plantão 12h Diurno'),
      status: 'open',
      openedAt: serverTimestamp(),
      openedByTechId: tech.id,
      openedByTechName: tech.fullName,
      closedAt: null,
      closedByTechId: null,
      closedByTechName: null,
      handoverCheckedBy: '',
      handoverNotes: '',
      summaryStats: {
        totalMovements: 0,
        totalConsumedUnits: 0,
        distinctProductsCount: 0
      },
      activeTechSessions: [
        {
          techId: tech.id,
          techName: tech.fullName,
          verifiedAt: new Date().toISOString()
        }
      ]
    });

    tx.update(wardRef, {
      activeShiftId: shiftRef.id,
      activeShiftSummary: {
        shiftName: String(shiftType || 'Plantão 12h Diurno'),
        openedByTechName: tech.fullName,
        startedAtIso: new Date().toISOString()
      },
      updatedAt: serverTimestamp()
    });

    queueAuditLogInTx(tx, {
      wardId,
      wardName: ward.name,
      technicianId: tech.id,
      technicianName: tech.fullName,
      operationType: 'plantao_aberto',
      details: `Plantão "${shiftType}" iniciado na ${ward.name} por ${tech.fullName}.`
    });
  });

  return shiftRef.id;
}

export async function closeWardShift({ wardId, shiftId, handoverCheckedBy, handoverNotes = '' }) {
  const s = getState();
  const ward = s.wards.find((w) => w.id === wardId);
  if (!ward) throw new Error('Enfermaria não encontrada.');

  const actorTech =
    s.profile?.role === 'adm_master'
      ? { id: 'ADM_MASTER', fullName: s.profile.displayName || 'ADM MASTER' }
      : s.activeTechnician;

  if (!actorTech) {
    throw new Error('Identifique a técnica responsável com PIN antes de fechar o plantão.');
  }

  const checker = String(handoverCheckedBy || '').trim();
  if (!checker) {
    throw new Error('Informe o nome da profissional/equipe que realizou a conferência na troca de turno.');
  }

  const shiftMovements = (s.movementsByWard[wardId] || []).filter((m) => m.shiftId === shiftId);
  const summary = computeShiftSummary(shiftMovements);

  const wardRef = doc(db, 'wards', wardId);
  const shiftRef = doc(db, 'wards', wardId, 'shifts', shiftId);

  await runTransaction(db, async (tx) => {
    const shiftSnap = await tx.get(shiftRef);
    if (!shiftSnap.exists()) throw new Error('Plantão não encontrado.');
    if (shiftSnap.data().status !== 'open') {
      throw new Error('Este plantão já foi encerrado.');
    }

    tx.update(shiftRef, {
      status: 'closed',
      closedAt: serverTimestamp(),
      closedByTechId: actorTech.id,
      closedByTechName: actorTech.fullName,
      handoverCheckedBy: checker,
      handoverNotes: String(handoverNotes || '').trim(),
      summaryStats: {
        totalMovements: summary.totalMovements,
        totalConsumedUnits: summary.totalConsumedUnits,
        distinctProductsCount: summary.distinctProductsCount
      }
    });

    tx.update(wardRef, {
      activeShiftId: null,
      activeShiftSummary: null,
      updatedAt: serverTimestamp()
    });

    queueAuditLogInTx(tx, {
      wardId,
      wardName: ward.name,
      technicianId: actorTech.id,
      technicianName: actorTech.fullName,
      operationType: 'plantao_fechado',
      justification: String(handoverNotes || '').trim(),
      details: `Plantão encerrado na ${ward.name}. Conferência na troca de equipe por: ${checker}. Total consumido: ${summary.totalConsumedUnits} unid. em ${summary.consumptionCount} registro(s).`
    });
  });

  return summary;
}

