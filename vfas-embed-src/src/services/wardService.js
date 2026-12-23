import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config.js';
import { getState } from '../state/store.js';
import { newOperationKey } from '../utils/format.js';
import { queueAuditLogInBatch } from './auditHelper.js';

export async function updateWardDetails(wardId, { code, name, identification, description, active }) {
  const ward = getState().wards.find((w) => w.id === wardId);
  if (!ward) throw new Error('Enfermaria não encontrada.');
  const cleanCode = String(code || ward.code || '').trim().toUpperCase();
  const cleanName = String(name || '').trim();
  const cleanIdent = String(identification || '').trim();
  if (!cleanCode) throw new Error('Informe a sigla/código da unidade.');
  if (!cleanName) throw new Error('Informe o nome da unidade/enfermaria.');

  const batch = writeBatch(db);
  batch.update(doc(db, 'wards', wardId), {
    code: cleanCode,
    name: cleanName,
    identification: cleanIdent,
    description: String(description || '').trim(),
    active: Boolean(active),
    updatedAt: serverTimestamp()
  });
  queueAuditLogInBatch(batch, {
    wardId,
    wardName: cleanName,
    operationType: 'enfermaria_atualizada',
    details: `Cadastro de ${cleanCode} — ${cleanName} atualizado (Ativa: ${active ? 'Sim' : 'Não'}).`
  });
  await batch.commit();
}

export async function toggleWardActive(wardId, active) {
  const ward = getState().wards.find((w) => w.id === wardId);
  if (!ward) throw new Error('Enfermaria não encontrada.');

  const batch = writeBatch(db);
  batch.update(doc(db, 'wards', wardId), {
    active: Boolean(active),
    updatedAt: serverTimestamp()
  });
  queueAuditLogInBatch(batch, {
    wardId,
    wardName: ward.name,
    operationType: active ? 'enfermaria_ativada' : 'enfermaria_desativada',
    details: `Setor ${ward.name} ${active ? 'ativado' : 'desativado'} pelo ADM MASTER.`
  });
  await batch.commit();
}

export async function addOrUpdateWardProduct({
  wardIds,
  catalogProductId,
  unit,
  initialQuantity = 0,
  initialLotNumber = '',
  initialExpiryDate = '',
  minStock = 1,
  maxStock = 200,
  trackOpenClosed = false,
  trackBatchExpiry = true,
  openedShelfLifeHours = null,
  active = true
}) {
  const s = getState();
  const catalogProd = s.catalogProducts.find((p) => p.id === catalogProductId);
  if (!catalogProd) throw new Error('Produto não encontrado no catálogo central.');

  const targets = Array.isArray(wardIds) ? wardIds : [wardIds];
  if (targets.length === 0) throw new Error('Selecione pelo menos uma enfermaria.');

  const initQty = Math.max(0, Number(initialQuantity || 0));
  const minVal = Math.max(0, Number(minStock || 0));
  const maxVal = Math.max(minVal, Number(maxStock || 0));
  const shelfHours =
    openedShelfLifeHours !== '' && openedShelfLifeHours !== null && Number(openedShelfLifeHours) > 0
      ? Number(openedShelfLifeHours)
      : null;

  const batch = writeBatch(db);

  for (const wid of targets) {
    const ward = s.wards.find((w) => w.id === wid);
    if (!ward) continue;

    const existingList = s.wardProductsByWard[wid] || [];
    const existingWp = existingList.find((wp) => wp.catalogProductId === catalogProductId);
    const wpRef = doc(db, 'wards', wid, 'wardProducts', catalogProductId);

    if (existingWp && !existingWp.archivedFromActiveList) {
      batch.update(wpRef, {
        productName: catalogProd.name,
        internalCode: catalogProd.internalCode,
        categoryId: catalogProd.categoryId,
        categoryName: catalogProd.categoryName,
        typeGroup: catalogProd.typeGroup || 'general',
        unit: unit || catalogProd.defaultUnit,
        minStock: minVal,
        maxStock: maxVal,
        trackOpenClosed: Boolean(trackOpenClosed),
        trackBatchExpiry: Boolean(trackBatchExpiry),
        openedShelfLifeHours: shelfHours,
        active: Boolean(active),
        updatedAt: serverTimestamp()
      });

      queueAuditLogInBatch(batch, {
        wardId: wid,
        wardName: ward.name,
        productId: catalogProductId,
        productName: catalogProd.name,
        operationType: 'lista_produto_configurado',
        details: `Configuração atualizada na lista da ${ward.name}: Min ${minVal}, Max ${maxVal}, Unid ${unit || catalogProd.defaultUnit}.`
      });
    } else {
      const prevClosed = existingWp ? Number(existingWp.closedQty || 0) : 0;
      const prevOpened = existingWp ? Number(existingWp.openedQty || 0) : 0;
      const prevFrac = existingWp ? Number(existingWp.fractionatedQty || 0) : 0;
      const startClosed = prevClosed + initQty;
      const startTotal = startClosed + prevOpened;

      batch.set(wpRef, {
        wardId: wid,
        catalogProductId,
        productName: catalogProd.name,
        internalCode: catalogProd.internalCode,
        categoryId: catalogProd.categoryId,
        categoryName: catalogProd.categoryName,
        typeGroup: catalogProd.typeGroup || 'general',
        unit: unit || catalogProd.defaultUnit,
        initialQuantity: initQty,
        minStock: minVal,
        maxStock: maxVal,
        trackOpenClosed: Boolean(trackOpenClosed),
        trackBatchExpiry: Boolean(trackBatchExpiry),
        openedShelfLifeHours: shelfHours,
        active: Boolean(active),
        archivedFromActiveList: false,
        closedQty: startClosed,
        openedQty: prevOpened,
        fractionatedQty: prevFrac,
        totalQty: startTotal,
        createdAt: existingWp?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      if (initQty > 0) {
        const lotRef = doc(collection(db, 'wards', wid, 'inventoryLots'));
        const lotNum = String(initialLotNumber || 'LOTE-INICIAL').trim().toUpperCase();
        const expStr = String(initialExpiryDate || '').trim();
        batch.set(lotRef, {
          wardId: wid,
          catalogProductId,
          productName: catalogProd.name,
          internalCode: catalogProd.internalCode,
          unit: unit || catalogProd.defaultUnit,
          lotNumber: lotNum,
          expiryDate: expStr,
          closedQty: initQty,
          openedQty: 0,
          fractionatedQty: 0,
          totalQty: initQty,
          openedAt: null,
          openedExpiresAt: null,
          status: 'active',
          notes: 'Saldo inicial ao adicionar produto na lista da enfermaria',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        const movRef = doc(collection(db, 'wards', wid, 'movements'));
        batch.set(movRef, {
          operationKey: newOperationKey('init'),
          wardId: wid,
          wardName: ward.name,
          catalogProductId,
          productName: catalogProd.name,
          internalCode: catalogProd.internalCode,
          categoryName: catalogProd.categoryName,
          unit: unit || catalogProd.defaultUnit,
          lotId: lotRef.id,
          lotNumber: lotNum,
          expiryDate: expStr,
          type: 'entrada',
          stateAction: 'closed_in',
          quantity: initQty,
          previousTotal: prevClosed + prevOpened,
          newTotal: startTotal,
          previousClosed: prevClosed,
          newClosed: startClosed,
          previousOpened: prevOpened,
          newOpened: prevOpened,
          shiftId: null,
          shiftLabel: 'Implantação de Lista',
          technicianId: 'ADM_MASTER',
          technicianName: s.profile?.displayName || 'ADM MASTER',
          technicianProfessionalId: 'ADMIN',
          observation: 'Quantidade inicial cadastrada na lista da enfermaria',
          reversedMovementId: null,
          isReversed: false,
          reversedBy: null,
          reversedAt: null,
          createdByUid: s.profile?.uid || '',
          createdAt: serverTimestamp()
        });
      }

      queueAuditLogInBatch(batch, {
        wardId: wid,
        wardName: ward.name,
        productId: catalogProductId,
        productName: catalogProd.name,
        previousQty: prevClosed + prevOpened,
        newQty: startTotal,
        operationType: 'lista_produto_adicionado',
        details: `Produto ${catalogProd.name} vinculado à ${ward.name} (Qtd inicial: ${initQty}).`
      });
    }
  }

  const resolvedUnit = unit || catalogProd.defaultUnit;
  const targetSet = new Set(targets);
  if (s.profile?.role === 'adm_master' && resolvedUnit) {
    const unitChangedGlobally =
      resolvedUnit !== catalogProd.defaultUnit ||
      targets.some((wid) => {
        const prev = (s.wardProductsByWard?.[wid] || []).find((p) => p.catalogProductId === catalogProductId);
        return prev && !prev.archivedFromActiveList && prev.unit !== resolvedUnit;
      });

    if (unitChangedGlobally) {
      if (catalogProd.defaultUnit !== resolvedUnit) {
        batch.update(doc(db, 'catalogProducts', catalogProductId), {
          defaultUnit: resolvedUnit,
          updatedAt: serverTimestamp()
        });
      }
      for (const w of s.wards || []) {
        if (!targetSet.has(w.id)) {
          const otherWp = (s.wardProductsByWard?.[w.id] || []).find(
            (p) => p.catalogProductId === catalogProductId
          );
          if (otherWp && !otherWp.archivedFromActiveList && otherWp.unit !== resolvedUnit) {
            batch.update(doc(db, 'wards', w.id, 'wardProducts', catalogProductId), {
              unit: resolvedUnit,
              updatedAt: serverTimestamp()
            });
          }
        }
        const wardLots = (s.lotsByWard?.[w.id] || []).filter(
          (l) => l.catalogProductId === catalogProductId && l.unit !== resolvedUnit
        );
        for (const lot of wardLots) {
          batch.update(doc(db, 'wards', w.id, 'inventoryLots', lot.id), {
            unit: resolvedUnit,
            updatedAt: serverTimestamp()
          });
        }
      }
    }
  }

  await batch.commit();
}

export async function removeProductFromActiveWardList(wardId, catalogProductId) {
  const s = getState();
  const ward = s.wards.find((w) => w.id === wardId);
  const wp = (s.wardProductsByWard[wardId] || []).find((p) => p.catalogProductId === catalogProductId);
  if (!ward || !wp) throw new Error('Item não encontrado na lista da enfermaria.');

  // Nunca apaga o documento nem movimentações/lotes: arquiva da lista ativa preservando todo o histórico!
  const batch = writeBatch(db);
  batch.update(doc(db, 'wards', wardId, 'wardProducts', catalogProductId), {
    active: false,
    archivedFromActiveList: true,
    updatedAt: serverTimestamp()
  });
  queueAuditLogInBatch(batch, {
    wardId,
    wardName: ward.name,
    productId: catalogProductId,
    productName: wp.productName,
    previousQty: wp.totalQty,
    newQty: wp.totalQty,
    operationType: 'lista_produto_removido',
    details: `Produto removido da lista ativa da ${ward.name}. Histórico e movimentações preservados integralmente.`
  });
  await batch.commit();
}

export async function toggleWardProductActive(wardId, catalogProductId, active) {
  const s = getState();
  const ward = s.wards.find((w) => w.id === wardId);
  const wp = (s.wardProductsByWard[wardId] || []).find((p) => p.catalogProductId === catalogProductId);
  if (!ward || !wp) throw new Error('Item não encontrado na enfermaria.');

  const batch = writeBatch(db);
  batch.update(doc(db, 'wards', wardId, 'wardProducts', catalogProductId), {
    active: Boolean(active),
    archivedFromActiveList: false,
    updatedAt: serverTimestamp()
  });
  queueAuditLogInBatch(batch, {
    wardId,
    wardName: ward.name,
    productId: catalogProductId,
    productName: wp.productName,
    operationType: active ? 'lista_produto_ativado' : 'lista_produto_desativado',
    details: `Produto ${wp.productName} ${active ? 'ativado' : 'desativado'} na ${ward.name}.`
  });
  await batch.commit();
}

/**
 * Cópia de configurações de lista de uma enfermaria para outra.
 * REGRA CRÍTICA: Nunca transfere estoque físico, lotes, validades ou histórico!
 */
export async function copyWardListConfiguration({ sourceWardId, targetWardId, itemsWithInitialQty }) {
  if (sourceWardId === targetWardId) {
    throw new Error('Selecione uma enfermaria de destino diferente da origem.');
  }
  const s = getState();
  const sourceWard = s.wards.find((w) => w.id === sourceWardId);
  const targetWard = s.wards.find((w) => w.id === targetWardId);
  if (!sourceWard || !targetWard) throw new Error('Enfermaria inválida.');
  if (!itemsWithInitialQty || itemsWithInitialQty.length === 0) {
    throw new Error('Selecione ao menos um produto para copiar.');
  }

  for (const item of itemsWithInitialQty) {
    await addOrUpdateWardProduct({
      wardIds: [targetWardId],
      catalogProductId: item.catalogProductId,
      unit: item.unit,
      initialQuantity: Math.max(0, Number(item.initialQuantity || 0)),
      initialLotNumber: item.initialQuantity > 0 ? 'IMPLANTACAO-COPIA' : '',
      initialExpiryDate: '',
      minStock: item.minStock,
      maxStock: item.maxStock,
      trackOpenClosed: item.trackOpenClosed,
      trackBatchExpiry: item.trackBatchExpiry,
      openedShelfLifeHours: item.openedShelfLifeHours,
      active: true
    });
  }

  const batch = writeBatch(db);
  queueAuditLogInBatch(batch, {
    wardId: targetWardId,
    wardName: targetWard.name,
    operationType: 'lista_copiada',
    details: `Copiada configuração de ${itemsWithInitialQty.length} produto(s) de ${sourceWard.name} para ${targetWard.name} (sem transferência de estoque físico, lotes ou histórico).`
  });
  await batch.commit();
}

export async function commitImportedWardProducts({ wardId, confirmedRows }) {
  const s = getState();
  const ward = s.wards.find((w) => w.id === wardId);
  if (!ward) throw new Error('Enfermaria de destino não encontrada.');

  const actionable = confirmedRows.filter(
    (r) => r.catalogProductId && (r.resolution === 'import' || r.resolution === 'update')
  );
  if (actionable.length === 0) {
    throw new Error('Nenhum item válido selecionado para importação.');
  }

  for (const row of actionable) {
    const cat = s.catalogProducts.find((c) => c.id === row.catalogProductId);
    if (!cat) continue;
    await addOrUpdateWardProduct({
      wardIds: [wardId],
      catalogProductId: cat.id,
      unit: row.unit || cat.defaultUnit,
      initialQuantity: row.resolution === 'import' ? Number(row.initialQuantity || 0) : 0,
      initialLotNumber: row.initialQuantity > 0 ? cat.defaultLotNumber || 'IMPORT-PLANILHA' : '',
      initialExpiryDate: cat.defaultExpiryDate || '',
      minStock: Number(row.minStock || 1),
      maxStock: Number(row.maxStock || 200),
      trackOpenClosed: Boolean(cat.requiresOpenClosedControl),
      trackBatchExpiry: Boolean(cat.requiresBatchControl),
      openedShelfLifeHours: cat.defaultShelfLifeAfterOpenHours || null,
      active: true
    });
  }

  const batch = writeBatch(db);
  queueAuditLogInBatch(batch, {
    wardId,
    wardName: ward.name,
    operationType: 'lista_importada',
    details: `Importação confirmada na ${ward.name}: ${actionable.length} produto(s) vinculados/atualizados via planilha.`
  });
  await batch.commit();
}

