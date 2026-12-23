import { addDoc, collection, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config.js';
import { getState } from '../state/store.js';
import { normalizeStr, slugify } from '../utils/format.js';
import { queueAuditLogInBatch, recordAuditLog } from './auditHelper.js';
import { computeLotExpiryStatus, planClosedStockAdjustment } from './domain.js';
import { applyCatalogWardStockDistribution } from './inventoryService.js';

export async function createCategory({ name, typeGroup = 'hospital_material' }) {
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('Informe o nome da categoria.');

  const existing = getState().categories.find((c) => normalizeStr(c.name) === normalizeStr(cleanName));
  if (existing) {
    throw new Error(`A categoria "${cleanName}" já está cadastrada.`);
  }

  const slug = slugify(cleanName) || `cat-${Date.now()}`;
  const ref = await addDoc(collection(db, 'categories'), {
    name: cleanName,
    slug,
    typeGroup,
    active: true,
    createdAt: serverTimestamp()
  });

  await recordAuditLog({
    operationType: 'categoria_criada',
    details: `Categoria cadastrada no catálogo central: ${cleanName} (${typeGroup})`
  });

  return ref.id;
}

export async function toggleCategoryStatus(categoryId, active) {
  const cat = getState().categories.find((c) => c.id === categoryId);
  if (!cat) throw new Error('Categoria não encontrada.');
  await updateDoc(doc(db, 'categories', categoryId), { active: Boolean(active) });
  await recordAuditLog({
    operationType: active ? 'categoria_ativada' : 'categoria_desativada',
    details: `Categoria "${cat.name}" ${active ? 'ativada' : 'desativada'}.`
  });
}

export async function saveCatalogProduct(payload, existingId = null) {
  const name = String(payload.name || '').trim();
  const internalCode = String(payload.internalCode || '').trim().toUpperCase();
  const identification = String(payload.identification || '').trim();
  const description = String(payload.description || '').trim();
  const manufacturer = String(payload.manufacturer || '').trim();
  const defaultUnit = String(payload.defaultUnit || 'UN').trim().toUpperCase();
  const categoryId = String(payload.categoryId || '').trim();
  const defaultLotNumber = String(payload.defaultLotNumber || '').trim().toUpperCase();
  const defaultExpiryDate = String(payload.defaultExpiryDate || '').trim();
  const requiresBatchControl = Boolean(payload.requiresBatchControl);
  const requiresOpenClosedControl = Boolean(payload.requiresOpenClosedControl);
  const shelfRaw = payload.defaultShelfLifeAfterOpenHours;
  const defaultShelfLifeAfterOpenHours =
    shelfRaw !== '' && shelfRaw !== null && shelfRaw !== undefined && Number(shelfRaw) > 0
      ? Number(shelfRaw)
      : null;

  if (!name) throw new Error('Informe o nome do produto.');
  if (!internalCode) throw new Error('Informe o código interno do produto.');
  if (!categoryId) throw new Error('Selecione uma categoria.');
  if (defaultExpiryDate && !/^\d{4}-\d{2}-\d{2}$/.test(defaultExpiryDate)) {
    throw new Error('Data de validade inválida. Utilize o formato AAAA-MM-DD.');
  }

  const s = getState();
  const category = s.categories.find((c) => c.id === categoryId);
  if (!category) throw new Error('Categoria inválida.');

  const duplicateCode = s.catalogProducts.find(
    (p) => p.id !== existingId && normalizeStr(p.internalCode) === normalizeStr(internalCode)
  );
  if (duplicateCode) {
    throw new Error(`Já existe um produto no catálogo central com o código interno "${internalCode}".`);
  }

  const duplicateName = s.catalogProducts.find(
    (p) => p.id !== existingId && normalizeStr(p.name) === normalizeStr(name)
  );
  if (duplicateName) {
    throw new Error(`Já existe um produto no catálogo central com o nome "${name}".`);
  }

  const rawStockQty = payload.initialStockQty;
  const hasStockQty =
    rawStockQty !== '' && rawStockQty !== null && rawStockQty !== undefined && String(rawStockQty).trim() !== '';
  const targetWardIds = [...new Set((Array.isArray(payload.wardIds) ? payload.wardIds : []).filter(Boolean))];
  const stockQtyMode = payload.stockQtyMode === 'set' ? 'set' : 'add';
  let parsedStockQty = 0;

  if (hasStockQty) {
    parsedStockQty = Number(rawStockQty);
    if (!Number.isFinite(parsedStockQty) || parsedStockQty < 0) {
      throw new Error('Informe uma quantidade fechada válida (zero ou maior).');
    }
    if (targetWardIds.length === 0) {
      throw new Error(
        'Selecione pelo menos uma enfermaria de destino para aplicar a quantidade informada (ou deixe a quantidade em branco para salvar somente no catálogo).'
      );
    }
    if (parsedStockQty > 0 && defaultExpiryDate) {
      const exp = computeLotExpiryStatus(
        { expiryDate: defaultExpiryDate, openedQty: 0 },
        s.settings?.expiryAlertDays || [30, 60, 90],
        new Date()
      );
      if (exp.isBatchExpired) {
        throw new Error('A data de validade informada já está vencida para entrada em estoque.');
      }
    }
    if (existingId && stockQtyMode === 'set') {
      for (const wid of targetWardIds) {
        const linkedWp = (s.wardProductsByWard[wid] || []).find((wp) => wp.catalogProductId === existingId);
        if (linkedWp && !linkedWp.archivedFromActiveList) {
          const lots = (s.lotsByWard[wid] || []).filter((l) => l.catalogProductId === existingId);
          planClosedStockAdjustment(linkedWp, lots, parsedStockQty);
        }
      }
    }
  } else if (targetWardIds.length > 0) {
    throw new Error(
      'Informe a quantidade fechada (0 ou maior) para as enfermarias marcadas, ou desmarque as enfermarias para salvar apenas no catálogo.'
    );
  }

  const docData = {
    name,
    internalCode,
    identification,
    categoryId: category.id,
    categoryName: category.name,
    typeGroup: category.typeGroup || 'general',
    description,
    defaultUnit,
    manufacturer,
    defaultLotNumber,
    defaultExpiryDate,
    requiresBatchControl,
    requiresOpenClosedControl,
    defaultShelfLifeAfterOpenHours,
    active: payload.active !== undefined ? Boolean(payload.active) : true,
    updatedAt: serverTimestamp()
  };

  let targetProductId = existingId;
  if (existingId) {
    const batch = writeBatch(db);
    batch.update(doc(db, 'catalogProducts', existingId), docData);

    // Sincroniza modo de uso (Aberto/Unidade), unidade padrão, controles e identificação nas enfermarias vinculadas
    for (const w of s.wards || []) {
      const linkedWp = (s.wardProductsByWard[w.id] || []).find((wp) => wp.catalogProductId === existingId);
      if (linkedWp && !linkedWp.archivedFromActiveList) {
        batch.update(doc(db, 'wards', w.id, 'wardProducts', existingId), {
          productName: name,
          internalCode,
          categoryId: category.id,
          categoryName: category.name,
          typeGroup: category.typeGroup || 'general',
          unit: defaultUnit,
          trackOpenClosed: requiresOpenClosedControl,
          trackBatchExpiry: requiresBatchControl,
          openedShelfLifeHours: defaultShelfLifeAfterOpenHours,
          updatedAt: serverTimestamp()
        });
      }
      const wardLots = (s.lotsByWard?.[w.id] || []).filter(
        (l) => l.catalogProductId === existingId && l.unit !== defaultUnit
      );
      for (const lot of wardLots) {
        batch.update(doc(db, 'wards', w.id, 'inventoryLots', lot.id), {
          unit: defaultUnit,
          updatedAt: serverTimestamp()
        });
      }
    }

    queueAuditLogInBatch(batch, {
      productId: existingId,
      productName: name,
      operationType: 'catalogo_produto_editado',
      details: `Produto atualizado no catálogo central: ${internalCode} — ${name} (${requiresOpenClosedControl ? 'Uso Aberto' : 'Uso Unidade'})`
    });
    await batch.commit();
  } else {
    const newRef = doc(collection(db, 'catalogProducts'));
    const batch = writeBatch(db);
    batch.set(newRef, {
      ...docData,
      createdAt: serverTimestamp()
    });
    queueAuditLogInBatch(batch, {
      productId: newRef.id,
      productName: name,
      operationType: 'catalogo_produto_criado',
      details: `Produto cadastrado no catálogo central: ${internalCode} — ${name} (${category.name})`
    });
    await batch.commit();
    targetProductId = newRef.id;
  }

  let appliedWardsCount = 0;
  if (hasStockQty && targetWardIds.length > 0) {
    const distRes = await applyCatalogWardStockDistribution({
      catalogProductId: targetProductId,
      productData: docData,
      wardIds: targetWardIds,
      quantity: parsedStockQty,
      mode: stockQtyMode,
      defaultLotNumber,
      defaultExpiryDate
    });
    appliedWardsCount = distRes.linkedOrUpdatedWards || 0;
  }

  return { id: targetProductId, appliedWardsCount };
}

export async function toggleCatalogProductStatus(productId, active) {
  const prod = getState().catalogProducts.find((p) => p.id === productId);
  if (!prod) throw new Error('Produto não encontrado no catálogo central.');

  const batch = writeBatch(db);
  batch.update(doc(db, 'catalogProducts', productId), {
    active: Boolean(active),
    updatedAt: serverTimestamp()
  });
  queueAuditLogInBatch(batch, {
    productId,
    productName: prod.name,
    operationType: active ? 'catalogo_produto_ativado' : 'catalogo_produto_desativado',
    details: `Status alterado no catálogo central: ${prod.internalCode} — ${prod.name}`
  });
  await batch.commit();
}

