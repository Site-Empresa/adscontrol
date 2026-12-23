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
import { toDate } from '../utils/format.js';
import { queueAuditLogInBatch, queueAuditLogInTx } from './auditHelper.js';
import { generateSaltHex, hashPin, isValidPinFormat, verifyPinHash } from './domain.js';

export async function createTechnician({
  fullName,
  professionalId,
  authorizedWards,
  pin,
  confirmPin,
  photoDataUrl = '',
  active = true
}) {
  const cleanName = String(fullName || '').trim();
  const cleanProfId = String(professionalId || '').trim();
  const wards = Array.isArray(authorizedWards) ? authorizedWards.filter(Boolean) : [];

  if (!cleanName) throw new Error('Informe o nome completo da técnica.');
  if (wards.length === 0) throw new Error('Selecione pelo menos uma enfermaria autorizada.');
  if (!isValidPinFormat(pin)) throw new Error('O PIN individual deve ter exatamente 4 dígitos numéricos.');
  if (pin !== confirmPin) throw new Error('A confirmação do PIN não confere.');

  const pinSalt = generateSaltHex();
  const pinHash = await hashPin(pin, pinSalt);

  const ref = doc(collection(db, 'technicians'));
  const batch = writeBatch(db);
  batch.set(ref, {
    fullName: cleanName,
    professionalId: cleanProfId,
    photoDataUrl: String(photoDataUrl || ''),
    authorizedWards: wards,
    pinHash,
    pinSalt,
    failedPinAttempts: 0,
    lockedUntil: null,
    lastFailedAt: null,
    active: Boolean(active),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  queueAuditLogInBatch(batch, {
    technicianId: ref.id,
    technicianName: cleanName,
    operationType: 'tecnica_cadastrada',
    details: `Profissional cadastrada: ${cleanName} (${cleanProfId || 'sem registro'}) — Enfermarias: ${wards.join(', ')}`
  });
  await batch.commit();
  return ref.id;
}

export async function updateTechnician(techId, { fullName, professionalId, authorizedWards, photoDataUrl, active }) {
  const tech = getState().technicians.find((t) => t.id === techId);
  if (!tech) throw new Error('Profissional não encontrada.');

  const cleanName = String(fullName || '').trim();
  const wards = Array.isArray(authorizedWards) ? authorizedWards.filter(Boolean) : [];
  if (!cleanName) throw new Error('Informe o nome completo.');
  if (wards.length === 0) throw new Error('Selecione ao menos uma enfermaria autorizada.');

  const batch = writeBatch(db);
  batch.update(doc(db, 'technicians', techId), {
    fullName: cleanName,
    professionalId: String(professionalId || '').trim(),
    authorizedWards: wards,
    photoDataUrl: photoDataUrl !== undefined ? String(photoDataUrl || '') : tech.photoDataUrl || '',
    active: active !== undefined ? Boolean(active) : tech.active,
    updatedAt: serverTimestamp()
  });
  queueAuditLogInBatch(batch, {
    technicianId: techId,
    technicianName: cleanName,
    operationType: 'tecnica_atualizada',
    details: `Cadastro atualizado: ${cleanName} — Enfermarias: ${wards.join(', ')}`
  });
  await batch.commit();
}

export async function resetTechnicianPin(techId, newPin, confirmPin) {
  const tech = getState().technicians.find((t) => t.id === techId);
  if (!tech) throw new Error('Profissional não encontrada.');
  if (!isValidPinFormat(newPin)) throw new Error('O novo PIN deve conter exatamente 4 dígitos.');
  if (newPin !== confirmPin) throw new Error('A confirmação do PIN não confere.');

  const pinSalt = generateSaltHex();
  const pinHash = await hashPin(newPin, pinSalt);

  const batch = writeBatch(db);
  batch.update(doc(db, 'technicians', techId), {
    pinSalt,
    pinHash,
    failedPinAttempts: 0,
    lockedUntil: null,
    lastFailedAt: null,
    updatedAt: serverTimestamp()
  });
  queueAuditLogInBatch(batch, {
    technicianId: techId,
    technicianName: tech.fullName,
    operationType: 'tecnica_pin_redefinido',
    details: `PIN individual redefinido e bloqueios limpos para ${tech.fullName}.`
  });
  await batch.commit();
}

export async function toggleTechnicianStatus(techId, active) {
  const tech = getState().technicians.find((t) => t.id === techId);
  if (!tech) throw new Error('Profissional não encontrada.');

  const batch = writeBatch(db);
  batch.update(doc(db, 'technicians', techId), {
    active: Boolean(active),
    updatedAt: serverTimestamp()
  });
  queueAuditLogInBatch(batch, {
    technicianId: techId,
    technicianName: tech.fullName,
    operationType: active ? 'tecnica_reativada' : 'tecnica_desativada',
    details: `Profissional ${tech.fullName} ${active ? 'reativada' : 'desativada'}.`
  });
  await batch.commit();
}

/**
 * Autentica a técnica pelo PIN de 4 dígitos com hash PBKDF2-SHA256,
 * contagem de tentativas em transação e bloqueio temporário.
 */
export async function authenticateTechnicianByPin({ techId, pin, wardId }) {
  if (!isValidPinFormat(pin)) {
    throw new Error('Digite os 4 dígitos numéricos do seu PIN.');
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Sem conexão com a internet. Verifique o sinal e tente novamente.');
  }

  const s = getState();
  const settings = s.settings || {};
  const maxAttempts = Number(settings.maxPinAttempts || 5);
  const lockoutMinutes = Number(settings.pinLockoutMinutes || 5);
  const ward = s.wards.find((w) => w.id === wardId);
  const techRef = doc(db, 'technicians', techId);

  const txPromise = runTransaction(db, async (tx) => {
    const snap = await tx.get(techRef);
    if (!snap.exists()) {
      throw new Error('Profissional não encontrada.');
    }
    const tech = { id: snap.id, ...snap.data() };

    if (!tech.active) {
      throw new Error('Profissional inativa. Contate o ADM MASTER.');
    }
    if (!Array.isArray(tech.authorizedWards) || !tech.authorizedWards.includes(wardId)) {
      throw new Error('Profissional não autorizada para esta enfermaria.');
    }

    const now = new Date();
    const lockedUntil = toDate(tech.lockedUntil);
    if (lockedUntil && lockedUntil.getTime() > now.getTime()) {
      const waitMin = Math.ceil((lockedUntil.getTime() - now.getTime()) / 60000);
      throw new Error(`Acesso temporariamente bloqueado por tentativas inválidas. Aguarde ${waitMin} minuto(s).`);
    }

    const valid = await verifyPinHash(pin, tech.pinSalt, tech.pinHash);
    if (valid) {
      tx.update(techRef, {
        failedPinAttempts: 0,
        lockedUntil: null,
        updatedAt: serverTimestamp()
      });
      queueAuditLogInTx(tx, {
        wardId,
        wardName: ward?.name || wardId,
        technicianId: tech.id,
        technicianName: tech.fullName,
        operationType: 'plantao_autenticacao_pin',
        details: `Técnica ${tech.fullName} autenticada via PIN na ${ward?.name || wardId}.`
      });
      return { ok: true, tech };
    }

    const nextAttempts = Number(tech.failedPinAttempts || 0) + 1;
    const shouldLock = nextAttempts >= maxAttempts;
    const lockDate = shouldLock ? new Date(now.getTime() + lockoutMinutes * 60000) : null;

    tx.update(techRef, {
      failedPinAttempts: shouldLock ? 0 : nextAttempts,
      lockedUntil: lockDate ? Timestamp.fromDate(lockDate) : null,
      lastFailedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    queueAuditLogInTx(tx, {
      wardId,
      wardName: ward?.name || wardId,
      technicianId: tech.id,
      technicianName: tech.fullName,
      operationType: shouldLock ? 'pin_bloqueio_temporario' : 'pin_tentativa_invalida',
      details: shouldLock
        ? `PIN bloqueado por ${lockoutMinutes} minutos após ${maxAttempts} tentativas inválidas para ${tech.fullName}.`
        : `Tentativa inválida de PIN (${nextAttempts}/${maxAttempts}) para ${tech.fullName}.`
    });

    return {
      ok: false,
      shouldLock,
      nextAttempts,
      maxAttempts,
      lockoutMinutes,
      tech
    };
  });

  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error('Tempo limite excedido ao validar PIN. Verifique sua internet e tente novamente.'));
    }, 15000);
  });

  let result;
  try {
    result = await Promise.race([txPromise, timeoutPromise]);
  } catch (err) {
    if (err?.code === 'resource-exhausted') {
      throw new Error('Limite diário do servidor atingido. Contate o ADM MASTER para liberar o acesso.');
    }
    if (err?.code === 'unavailable' || err?.code === 'failed-precondition') {
      throw new Error('Conexão instável com o servidor. Verifique sua internet e tente novamente.');
    }
    throw err;
  }

  if (!result.ok) {
    if (result.shouldLock) {
      throw new Error(`PIN bloqueado por ${result.lockoutMinutes} minutos devido a ${result.maxAttempts} tentativas inválidas.`);
    }
    const remaining = result.maxAttempts - result.nextAttempts;
    throw new Error(`PIN incorreto. Restam ${remaining} tentativa(s) antes do bloqueio temporário.`);
  }

  return result.tech;
}

