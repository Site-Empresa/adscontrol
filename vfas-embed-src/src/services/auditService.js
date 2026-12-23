import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase/config.js';
import { getState } from '../state/store.js';
import { queueAuditLogInBatch } from './auditHelper.js';
import { planTotalStockFefoDeductions } from './domain.js';
import { executeStockMovement } from './inventoryService.js';

function sortLotsFefo(lots = []) {
  return (lots || [])
    .filter((l) => l.status !== 'discarded' && Number(l.totalQty || 0) > 0)
    .slice()
    .sort((a, b) => String(a.expiryDate || '9999-12-31').localeCompare(String(b.expiryDate || '9999-12-31')));
}

export async function submitPhysicalAudit({
  wardId,
  catalogProductId,
  lotId = null,
  physicalQty,
  justification = '',
  autoApprove = false
}) {
  const s = getState();
  const ward = s.wards.find((w) => w.id === wardId);
  if (!ward) throw new Error('Enfermaria não encontrada.');

  const isAdm = s.profile?.role === 'adm_master';
  if (autoApprove && !isAdm) {
    throw new Error('Apenas o ADM MASTER pode aprovar ajuste imediato durante a conferência.');
  }

  let actorTech;
  if (s.profile?.role === 'ward') {
    if (!s.activeTechnician) {
      throw new Error('Identifique a técnica responsável com PIN antes de registrar a conferência física.');
    }
    actorTech = s.activeTechnician;
  } else {
    actorTech = { id: 'ADM_MASTER', fullName: s.profile?.displayName || 'ADM MASTER' };
  }

  const wp = (s.wardProductsByWard[wardId] || []).find((p) => p.catalogProductId === catalogProductId);
  if (!wp) throw new Error('Produto não encontrado na lista da enfermaria.');

  const lot = lotId ? (s.lotsByWard[wardId] || []).find((l) => l.id === lotId) : null;
  const systemQty = lot ? Number(lot.totalQty || 0) : Number(wp.totalQty || 0);
  const phys = Number(physicalQty);
  if (!Number.isFinite(phys) || phys < 0) {
    throw new Error('Informe uma quantidade física válida (maior ou igual a zero).');
  }

  const difference = Math.round((phys - systemQty) * 1000) / 1000;
  const cleanJust = String(justification || '').trim();
  if (difference !== 0 && !cleanJust) {
    throw new Error('Divergência detectada: informe a justificativa obrigatória antes de enviar.');
  }

  const auditRef = doc(collection(db, 'wards', wardId, 'physicalAudits'));
  const auditDocData = {
    wardId,
    wardName: ward.name,
    catalogProductId,
    productName: wp.productName,
    unit: wp.unit,
    lotId: lot?.id || null,
    lotNumber: lot?.lotNumber || 'SALDO GERAL',
    systemQty,
    physicalQty: phys,
    difference,
    justification: cleanJust,
    technicianId: actorTech.id,
    technicianName: actorTech.fullName,
    status: difference === 0 ? 'matched' : 'pending_review',
    reviewedBy: null,
    reviewedAt: null,
    reviewNotes: '',
    createdAt: serverTimestamp()
  };

  const batch = writeBatch(db);
  batch.set(auditRef, auditDocData);

  // Nunca ajusta estoque silenciosamente! Registra apenas conferência para revisão do ADM MASTER.
  queueAuditLogInBatch(batch, {
    wardId,
    wardName: ward.name,
    technicianId: actorTech.id,
    technicianName: actorTech.fullName,
    productId: catalogProductId,
    productName: wp.productName,
    previousQty: systemQty,
    newQty: systemQty, // estoque não alterado silenciosamente
    operationType: difference === 0 ? 'conferencia_fisica_ok' : 'conferencia_fisica_divergencia',
    justification: cleanJust,
    details: `Conferência física registrada (${lot ? `Lote ${lot.lotNumber}` : 'Geral'}): sistema ${systemQty}, físico ${phys}, diferença ${difference}.`
  });

  await batch.commit();

  if (autoApprove && isAdm && difference !== 0) {
    await reviewPhysicalAudit({
      wardId,
      auditId: auditRef.id,
      auditRecord: { id: auditRef.id, ...auditDocData },
      decision: 'approve_adjust',
      reviewNotes: cleanJust
    });
    return { id: auditRef.id, difference, autoApproved: true };
  }

  return { id: auditRef.id, difference, autoApproved: false };
}

export async function submitBatchPhysicalAudit({
  wardId,
  entries = [],
  defaultJustification = '',
  autoApprove = false
}) {
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    throw new Error('Apenas o ADM MASTER pode registrar inventário físico em lote.');
  }
  const ward = s.wards.find((w) => w.id === wardId);
  if (!ward) throw new Error('Enfermaria não encontrada.');

  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('Preencha a contagem física de pelo menos um item.');
  }

  const wpsByProd = new Map(
    (s.wardProductsByWard[wardId] || [])
      .filter((p) => p.active && !p.archivedFromActiveList)
      .map((p) => [p.catalogProductId, p])
  );
  const lotsByProd = new Map();
  for (const l of s.lotsByWard[wardId] || []) {
    if (!lotsByProd.has(l.catalogProductId)) lotsByProd.set(l.catalogProductId, []);
    lotsByProd.get(l.catalogProductId).push(l);
  }

  const actorTech = { id: 'ADM_MASTER', fullName: s.profile?.displayName || 'ADM MASTER' };
  const prepared = [];

  for (const item of entries) {
    const wp = wpsByProd.get(item.catalogProductId);
    if (!wp) continue;
    const phys = Number(item.physicalQty);
    if (!Number.isFinite(phys) || phys < 0) {
      throw new Error(`Contagem inválida para "${wp.productName}". Informe zero ou maior.`);
    }
    const systemQty = Number(wp.totalQty || 0);
    const difference = Math.round((phys - systemQty) * 1000) / 1000;
    const cleanJust = String(item.justification ?? defaultJustification ?? '').trim();

    if (difference !== 0 && !cleanJust) {
      throw new Error(`Informe uma justificativa para a divergência em "${wp.productName}".`);
    }
    if (autoApprove && difference < 0) {
      planTotalStockFefoDeductions(lotsByProd.get(wp.catalogProductId) || [], Math.abs(difference));
    }

    prepared.push({ wp, systemQty, phys, difference, cleanJust });
  }

  if (prepared.length === 0) {
    throw new Error('Nenhum item válido encontrado para o inventário.');
  }

  let batch = writeBatch(db);
  let opsInBatch = 0;
  const createdRecords = [];

  for (const row of prepared) {
    if (opsInBatch + 2 > 450) {
      await batch.commit();
      batch = writeBatch(db);
      opsInBatch = 0;
    }

    const auditRef = doc(collection(db, 'wards', wardId, 'physicalAudits'));
    const auditDocData = {
      wardId,
      wardName: ward.name,
      catalogProductId: row.wp.catalogProductId,
      productName: row.wp.productName,
      unit: row.wp.unit,
      lotId: null,
      lotNumber: 'SALDO GERAL',
      systemQty: row.systemQty,
      physicalQty: row.phys,
      difference: row.difference,
      justification: row.cleanJust,
      technicianId: actorTech.id,
      technicianName: actorTech.fullName,
      status: row.difference === 0 ? 'matched' : 'pending_review',
      reviewedBy: null,
      reviewedAt: null,
      reviewNotes: '',
      createdAt: serverTimestamp()
    };

    batch.set(auditRef, auditDocData);
    queueAuditLogInBatch(batch, {
      wardId,
      wardName: ward.name,
      technicianId: actorTech.id,
      technicianName: actorTech.fullName,
      productId: row.wp.catalogProductId,
      productName: row.wp.productName,
      previousQty: row.systemQty,
      newQty: row.systemQty,
      operationType: row.difference === 0 ? 'conferencia_fisica_ok' : 'conferencia_fisica_divergencia',
      justification: row.cleanJust,
      details: `Inventário ADM em lote (${row.wp.productName}): sistema ${row.systemQty}, físico ${row.phys}, diferença ${row.difference}.`
    });

    createdRecords.push({ id: auditRef.id, ...auditDocData });
    opsInBatch += 2;
  }

  if (opsInBatch > 0) {
    await batch.commit();
  }

  if (autoApprove) {
    for (const rec of createdRecords) {
      if (rec.difference !== 0) {
        await reviewPhysicalAudit({
          wardId,
          auditId: rec.id,
          auditRecord: rec,
          decision: 'approve_adjust',
          reviewNotes: rec.justification
        });
      }
    }
  }

  const divergenceCount = prepared.filter((r) => r.difference !== 0).length;
  return {
    totalCount: prepared.length,
    matchedCount: prepared.length - divergenceCount,
    divergenceCount,
    autoApproved: Boolean(autoApprove)
  };
}

export async function reviewPhysicalAudit({ wardId, auditId, decision, reviewNotes = '', auditRecord = null }) {
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    throw new Error('Apenas o ADM MASTER pode deliberar sobre divergências físicas.');
  }

  let audit = auditRecord || (s.physicalAuditsByWard[wardId] || []).find((a) => a.id === auditId);
  if (!audit) {
    const snap = await getDoc(doc(db, 'wards', wardId, 'physicalAudits', auditId));
    if (snap.exists()) {
      audit = { id: snap.id, ...snap.data() };
    }
  }
  if (!audit) throw new Error('Registro de conferência não encontrado.');
  if (audit.status !== 'pending_review') throw new Error('Esta divergência já foi analisada.');

  const notes = String(reviewNotes || '').trim();
  if (!notes) throw new Error('Informe o parecer do ADM MASTER para auditoria.');

  if (decision === 'approve_adjust' && audit.difference !== 0) {
    const lots = sortLotsFefo(
      (s.lotsByWard[wardId] || []).filter((l) => l.catalogProductId === audit.catalogProductId)
    );
    const targetLot = audit.lotId ? lots.find((l) => l.id === audit.lotId) : lots[0];

    if (audit.difference > 0) {
      await executeStockMovement({
        wardId,
        catalogProductId: audit.catalogProductId,
        lotId: targetLot?.id || null,
        newLotNumber: targetLot ? '' : 'AJUSTE-INVENTARIO',
        movementType: 'ajuste',
        stateAction: 'closed_in',
        quantity: Math.abs(audit.difference),
        observation: `Ajuste autorizado após conferência física (${audit.id}): ${notes}`
      });
    } else {
      const needed = Math.round(Math.abs(audit.difference) * 1000) / 1000;
      if (audit.lotId) {
        if (!targetLot || Number(targetLot.totalQty || 0) + 0.0001 < needed) {
          throw new Error('O lote selecionado não possui saldo suficiente para este ajuste.');
        }
        await executeStockMovement({
          wardId,
          catalogProductId: audit.catalogProductId,
          lotId: targetLot.id,
          movementType: 'ajuste',
          stateAction: 'auto_out',
          quantity: needed,
          observation: `Ajuste autorizado após conferência física (${audit.id}): ${notes}`
        });
      } else {
        const deductions = planTotalStockFefoDeductions(lots, needed);
        for (const { lot, takeQty } of deductions) {
          await executeStockMovement({
            wardId,
            catalogProductId: audit.catalogProductId,
            lotId: lot.id,
            movementType: 'ajuste',
            stateAction: 'auto_out',
            quantity: takeQty,
            observation: `Ajuste autorizado após conferência física (${audit.id}): ${notes}`
          });
        }
      }
    }
  }

  const batch = writeBatch(db);
  batch.update(doc(db, 'wards', wardId, 'physicalAudits', auditId), {
    status: decision === 'approve_adjust' ? 'approved_adjusted' : 'rejected',
    reviewedBy: s.profile.displayName || 'ADM MASTER',
    reviewedAt: serverTimestamp(),
    reviewNotes: notes
  });
  queueAuditLogInBatch(batch, {
    wardId,
    wardName: audit.wardName,
    productId: audit.catalogProductId,
    productName: audit.productName,
    operationType: decision === 'approve_adjust' ? 'divergencia_aprovada_ajuste' : 'divergencia_rejeitada',
    justification: notes,
    details: `Divergência ${auditId} analisada pelo ADM MASTER (${decision}).`
  });
  await batch.commit();
}

