import {
  collection,
  doc,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase/config.js';
import { getState } from '../state/store.js';
import { normalizeStr } from '../utils/format.js';
import { queueAuditLogInBatch } from './auditHelper.js';
import { saveCatalogProduct } from './catalogService.js';
import { isCustomNewReplenishmentItem } from './domain.js';
import { executeStockMovement } from './inventoryService.js';
import { addOrUpdateWardProduct } from './wardService.js';

export async function createReplenishmentRequest({
  wardId,
  catalogProductId = '',
  customProductName = '',
  customUnit = 'UN',
  requestedQty,
  reason,
  priority = 'normal',
  attachmentPhotoDataUrl = ''
}) {
  const s = getState();
  const ward = s.wards.find((w) => w.id === wardId);
  if (!ward) throw new Error('Enfermaria não encontrada.');

  let actor;
  if (s.profile?.role === 'ward') {
    if (!s.activeTechnician) {
      throw new Error('Identifique a técnica responsável com PIN para solicitar reposição.');
    }
    actor = { id: s.activeTechnician.id, name: s.activeTechnician.fullName };
  } else {
    actor = { id: 'ADM_MASTER', name: s.profile?.displayName || 'ADM MASTER' };
  }

  const cleanCustomName = String(customProductName || '').trim();
  let resolvedCatalogId = String(catalogProductId || '').trim();
  let productName = '';
  let internalCode = '';
  let unit = 'UN';

  if (cleanCustomName) {
    resolvedCatalogId = `NOVO-ITEM-${Date.now().toString(36)}`;
    productName = cleanCustomName.slice(0, 180);
    internalCode = 'NOVO';
    unit = String(customUnit || 'UN').trim().toUpperCase().slice(0, 20) || 'UN';
  } else {
    const wp = (s.wardProductsByWard[wardId] || []).find((p) => p.catalogProductId === resolvedCatalogId);
    const catProd = s.catalogProducts.find((p) => p.id === resolvedCatalogId);
    productName = wp?.productName || catProd?.name || '';
    internalCode = wp?.internalCode || catProd?.internalCode || '';
    unit = wp?.unit || catProd?.defaultUnit || 'UN';
  }

  if (!productName || !resolvedCatalogId) {
    throw new Error('Selecione um produto da lista ou digite o nome de um item novo.');
  }
  const qty = Number(requestedQty);
  if (!Number.isFinite(qty) || qty <= 0) throw new Error('Informe uma quantidade solicitada maior que zero.');
  const cleanReason = String(reason || '').trim();
  if (!cleanReason) throw new Error('Informe o motivo da solicitação de reposição.');

  const cleanPhoto = String(attachmentPhotoDataUrl || '').trim();
  if (cleanPhoto) {
    if (!/^data:image\/(jpeg|jpg|png|webp);base64,/.test(cleanPhoto)) {
      throw new Error('Formato de imagem inválido. Utilize JPG, PNG ou WebP.');
    }
    if (cleanPhoto.length > 280000) {
      throw new Error('A imagem anexada ficou muito grande. Tente escolher outra foto.');
    }
  }

  const reqRef = doc(collection(db, 'replenishmentRequests'));
  const batch = writeBatch(db);

  batch.set(reqRef, {
    wardId,
    wardName: ward.name,
    catalogProductId: resolvedCatalogId,
    productName,
    internalCode,
    unit,
    requestedQty: qty,
    approvedQty: null,
    deliveredQty: null,
    reason: cleanReason,
    priority,
    requestedByTechId: actor.id,
    requestedByName: actor.name,
    status: 'pendente',
    adminNotes: '',
    approvedByUid: null,
    approvedAt: null,
    deliveredLotNumber: '',
    deliveredExpiryDate: '',
    deliveredByName: '',
    deliveredAt: null,
    ...(cleanPhoto ? { attachmentPhotoDataUrl: cleanPhoto } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  queueAuditLogInBatch(batch, {
    wardId,
    wardName: ward.name,
    technicianId: actor.id,
    technicianName: actor.name,
    productId: resolvedCatalogId,
    productName,
    operationType: 'solicitacao_reposicao_criada',
    justification: cleanReason,
    details: `Solicitação de ${qty} ${unit} (${cleanCustomName ? 'Item novo digitado' : 'Item cadastrado'}) enviada ao ADM MASTER (Prioridade: ${priority}).`
  });

  await batch.commit();
  return reqRef.id;
}

/**
 * ADM MASTER analisa solicitação: colocar em análise, aprovar (total/parcial) ou recusar.
 * REGRA CRÍTICA: A aprovação NÃO gera entrada automática no estoque sem confirmação de entrega.
 */
export async function reviewReplenishmentRequest({ requestId, decision, approvedQty = null, adminNotes = '' }) {
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    throw new Error('Apenas o ADM MASTER pode gerenciar solicitações.');
  }

  const req = s.replenishments.find((r) => r.id === requestId);
  if (!req) throw new Error('Solicitação não encontrada.');

  const allowedStart =
    decision === 'recusar'
      ? ['pendente', 'em_analise', 'aprovada', 'parcial']
      : ['pendente', 'em_analise'];
  if (!allowedStart.includes(req.status)) {
    throw new Error('Esta solicitação não pode mais ser alterada neste status.');
  }

  let newStatus = 'aprovada';
  let finalQty = Number(req.requestedQty);
  const cleanNotes = String(adminNotes || '').trim();

  if (decision === 'em_analise') {
    newStatus = 'em_analise';
    finalQty = null;
  } else if (decision === 'recusar') {
    if (!cleanNotes) {
      throw new Error('Informe o motivo da recusa.');
    }
    newStatus = 'recusada';
    finalQty = 0;
  } else {
    finalQty = Number(approvedQty ?? req.requestedQty);
    if (!Number.isFinite(finalQty) || finalQty <= 0) {
      throw new Error('A quantidade autorizada deve ser maior que zero.');
    }
    newStatus = finalQty < req.requestedQty ? 'parcial' : 'aprovada';
  }

  const batch = writeBatch(db);
  batch.update(doc(db, 'replenishmentRequests', requestId), {
    status: newStatus,
    approvedQty: finalQty,
    adminNotes: cleanNotes,
    approvedByUid: s.profile.uid,
    approvedAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  const auditDetail =
    newStatus === 'em_analise'
      ? `Solicitação ${requestId} colocada EM ANÁLISE pelo ADM MASTER.`
      : newStatus === 'recusada'
        ? `Solicitação ${requestId} marcada como RECUSADA pelo ADM MASTER.`
        : `Solicitação ${requestId} marcada como ${newStatus.toUpperCase()} (Qtd autorizada: ${finalQty} ${req.unit}). Aguardando confirmação da entrega física para entrada no estoque.`;

  queueAuditLogInBatch(batch, {
    wardId: req.wardId,
    wardName: req.wardName,
    productId: req.catalogProductId,
    productName: req.productName,
    operationType: `solicitacao_${newStatus}`,
    justification: cleanNotes,
    details: auditDetail
  });

  await batch.commit();
}

/**
 * Entrada no estoque ocorre após confirmação da entrega/recebimento físico.
 * O ADM MASTER também pode confirmar diretamente uma solicitação pendente ou em análise.
 */
export async function confirmReplenishmentPhysicalDelivery({
  requestId,
  deliveredQty,
  lotNumber,
  expiryDate = '',
  notes = '',
  targetCatalogProductId = '',
  newCategoryId = '',
  newUsageMode = 'unit'
}) {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';
  const req = s.replenishments.find((r) => r.id === requestId);
  if (!req) throw new Error('Solicitação não encontrada.');

  const isDirectAdmConfirm = isAdm && (req.status === 'pendente' || req.status === 'em_analise');
  const isApprovedConfirm = req.status === 'aprovada' || req.status === 'parcial';

  if (!isApprovedConfirm && !isDirectAdmConfirm) {
    throw new Error(
      isAdm
        ? 'A confirmação só pode ser feita para solicitações pendentes, em análise, aprovadas ou parciais.'
        : 'A entrega física só pode ser confirmada para solicitações aprovadas ou parciais.'
    );
  }

  const qty = Number(deliveredQty ?? req.approvedQty ?? req.requestedQty ?? 0);
  if (!Number.isFinite(qty) || qty <= 0) throw new Error('Quantidade entregue inválida.');

  // Se for enfermaria confirmando entrega, exige técnica autenticada por PIN
  if (s.profile?.role === 'ward') {
    if (s.profile.wardId !== req.wardId) throw new Error('Acesso negado.');
    if (!s.activeTechnician) throw new Error('Autentique-se com seu PIN para confirmar o recebimento físico.');
  }

  const actorName = isAdm
    ? s.profile.displayName || 'ADM MASTER'
    : s.activeTechnician?.fullName || 'Enfermaria';

  let stockProductId = req.catalogProductId;
  let createdOrLinkedFreshWp = false;

  if (isCustomNewReplenishmentItem(req.catalogProductId)) {
    if (!isAdm) {
      throw new Error(
        'Este é um item novo digitado. Solicite ao ADM MASTER confirmar a entrega ou cadastrar o produto no catálogo.'
      );
    }
    const chosenTarget = String(targetCatalogProductId || '').trim();
    if (chosenTarget && chosenTarget !== '__create_new__') {
      stockProductId = chosenTarget;
    } else {
      const existingByName = s.catalogProducts.find(
        (c) => normalizeStr(c.name) === normalizeStr(req.productName)
      );
      if (existingByName) {
        stockProductId = existingByName.id;
      } else {
        const fallbackCat =
          s.categories.find((c) => c.id === newCategoryId) ||
          s.categories.find((c) => c.active) ||
          s.categories[0];
        if (!fallbackCat) {
          throw new Error('Cadastre uma categoria ativa antes de criar um novo produto.');
        }
        const genCode = `NOVO-${Date.now().toString(36).toUpperCase().slice(-6)}`;
        const created = await saveCatalogProduct({
          name: req.productName,
          internalCode: genCode,
          categoryId: fallbackCat.id,
          defaultUnit: req.unit || 'UN',
          requiresBatchControl: true,
          requiresOpenClosedControl: newUsageMode === 'open',
          active: true,
          wardIds: [req.wardId],
          initialStockQty: 0
        });
        stockProductId = created.id;
        createdOrLinkedFreshWp = true;
      }
    }
  }

  // Caso o produto ainda não esteja ativo na enfermaria, vincula automaticamente antes de dar entrada fechada (somente ADM).
  const existingWp = (s.wardProductsByWard[req.wardId] || []).find(
    (p) => p.catalogProductId === stockProductId && !p.archivedFromActiveList
  );
  if (!existingWp && !createdOrLinkedFreshWp) {
    if (!isAdm) {
      throw new Error('Este item ainda precisa ser vinculado à lista da enfermaria pelo ADM MASTER.');
    }
    const catProd = s.catalogProducts.find((c) => c.id === stockProductId);
    if (!catProd) {
      throw new Error('Produto não encontrado no catálogo central.');
    }
    await addOrUpdateWardProduct({
      wardIds: [req.wardId],
      catalogProductId: stockProductId,
      unit: req.unit || catProd.defaultUnit,
      initialQuantity: 0,
      trackOpenClosed: Boolean(catProd.requiresOpenClosedControl),
      trackBatchExpiry: Boolean(catProd.requiresBatchControl),
      openedShelfLifeHours: catProd.defaultShelfLifeAfterOpenHours ?? null,
      active: true
    });
  }

  const cleanLot = String(lotNumber || 'REP-FISICA').trim().toUpperCase();
  const cleanExp = String(expiryDate || '').trim();
  const cleanNotes = String(notes || '').trim();

  // 1. Realiza entrada real no estoque da enfermaria (unidades fechadas)
  await executeStockMovement({
    wardId: req.wardId,
    catalogProductId: stockProductId,
    newLotNumber: cleanLot,
    newExpiryDate: cleanExp,
    movementType: 'entrada',
    stateAction: 'closed_in',
    quantity: qty,
    observation: `Entrada por entrega física de reposição (${requestId}). ${cleanNotes}`.trim(),
    allowWardReplenishmentEntry: true
  });

  // 2. Atualiza status da solicitação para 'entregue'
  const batch = writeBatch(db);
  const updatePayload = {
    status: 'entregue',
    deliveredQty: qty,
    deliveredLotNumber: cleanLot,
    deliveredExpiryDate: cleanExp,
    deliveredByName: actorName,
    deliveredAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  if (isDirectAdmConfirm) {
    updatePayload.approvedQty = qty;
    updatePayload.adminNotes = cleanNotes || 'Confirmada e entregue pelo ADM MASTER';
    updatePayload.approvedByUid = s.profile.uid;
    updatePayload.approvedAt = serverTimestamp();
  }

  batch.update(doc(db, 'replenishmentRequests', requestId), updatePayload);
  queueAuditLogInBatch(batch, {
    wardId: req.wardId,
    wardName: req.wardName,
    productId: stockProductId,
    productName: req.productName,
    operationType: 'solicitacao_entrega_confirmada',
    justification: cleanNotes,
    details: `Entrega física confirmada por ${actorName}: ${qty} ${req.unit} (Lote ${cleanLot}). Estoque atualizado.`
  });
  await batch.commit();
}

