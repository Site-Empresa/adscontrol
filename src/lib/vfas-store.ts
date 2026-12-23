import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
} from "firebase/firestore";
import { firestoreDb } from "@/integrations/firebase/client";

// ============================================================================
// Types (100% compatíveis com o schema oficial do SIGE Hospitalar / VFAS)
// ============================================================================

export type VfasTypeGroup = "medication" | "hospital_material" | "general";

export type VfasCategory = {
  id: string;
  name: string;
  slug: string;
  typeGroup: VfasTypeGroup;
  active: boolean;
  createdAt?: Timestamp | string | null;
};

export type VfasCatalogProduct = {
  id: string;
  name: string;
  internalCode: string;
  identification: string;
  categoryId: string;
  categoryName: string;
  typeGroup: VfasTypeGroup;
  description: string;
  defaultUnit: string;
  manufacturer: string;
  defaultLotNumber?: string;
  defaultExpiryDate?: string;
  requiresBatchControl: boolean;
  requiresOpenClosedControl: boolean;
  defaultShelfLifeAfterOpenHours: number | null;
  active: boolean;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
};

export type VfasWard = {
  id: string;
  code: string;
  name: string;
  identification?: string;
  description?: string;
  active: boolean;
  authEmail?: string;
  activeShiftId?: string | null;
  activeShiftSummary?: {
    shiftName: string;
    openedByTechName: string;
    startedAtIso: string;
  } | null;
  updatedAt?: Timestamp | string | null;
};

export type VfasWardProduct = {
  id: string;
  wardId: string;
  catalogProductId: string;
  productName: string;
  internalCode?: string;
  categoryId?: string;
  categoryName?: string;
  typeGroup?: VfasTypeGroup;
  unit: string;
  initialQuantity?: number;
  minStock: number;
  maxStock: number;
  trackOpenClosed?: boolean;
  trackBatchExpiry?: boolean;
  openedShelfLifeHours?: number | null;
  active: boolean;
  archivedFromActiveList?: boolean;
  closedQty: number;
  openedQty: number;
  fractionatedQty?: number;
  totalQty: number;
  receivedQtyOverride?: number | null;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
};

export type VfasInventoryLot = {
  id: string;
  wardId: string;
  catalogProductId: string;
  productName: string;
  internalCode?: string;
  unit: string;
  lotNumber: string;
  expiryDate: string; // YYYY-MM-DD or ''
  closedQty: number;
  openedQty: number;
  fractionatedQty?: number;
  totalQty: number;
  openedAt?: Timestamp | null;
  openedExpiresAt?: Timestamp | null;
  status: "active" | "depleted" | "discarded";
  notes?: string;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
};

export type VfasMovement = {
  id: string;
  operationKey?: string;
  wardId: string;
  wardName: string;
  catalogProductId: string;
  productName: string;
  internalCode?: string;
  categoryName?: string;
  unit: string;
  lotId?: string;
  lotNumber: string;
  expiryDate?: string;
  type:
    | "entrada"
    | "consumo"
    | "ajuste"
    | "perda"
    | "descarte"
    | "transferencia_saida"
    | "transferencia_entrada"
    | "estorno";
  stateAction: string;
  quantity: number;
  previousTotal: number;
  newTotal: number;
  previousClosed?: number;
  newClosed?: number;
  previousOpened?: number;
  newOpened?: number;
  shiftId?: string | null;
  shiftLabel?: string;
  technicianId: string;
  technicianName: string;
  technicianProfessionalId?: string;
  observation?: string;
  reversedMovementId?: string | null;
  isReversed?: boolean;
  reversedBy?: string | null;
  createdByUid?: string;
  createdAt?: Timestamp | string | null;
};

export type VfasPhysicalAudit = {
  id: string;
  wardId: string;
  wardName: string;
  catalogProductId: string;
  productName: string;
  unit: string;
  lotId: string | null;
  lotNumber: string;
  systemQty: number;
  physicalQty: number;
  difference: number;
  justification: string;
  technicianId: string;
  technicianName: string;
  status: "matched" | "pending_review" | "approved_adjusted" | "rejected";
  reviewedBy: string | null;
  reviewedAt?: Timestamp | string | null;
  reviewNotes: string;
  createdAt?: Timestamp | string | null;
};

export type VfasReplenishmentRequest = {
  id: string;
  wardId: string;
  wardName: string;
  catalogProductId: string;
  productName: string;
  internalCode?: string;
  unit: string;
  requestedQty: number;
  approvedQty: number | null;
  deliveredQty: number | null;
  reason: string;
  priority: "baixa" | "normal" | "alta" | "urgente";
  requestedByTechId: string;
  requestedByName: string;
  status: "pendente" | "em_analise" | "aprovada" | "parcial" | "recusada" | "entregue";
  adminNotes: string;
  deliveredLotNumber?: string;
  deliveredExpiryDate?: string;
  deliveredByName?: string;
  attachmentPhotoDataUrl?: string;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
};

export type VfasAlert = {
  id: string;
  wardId: string;
  wardName: string;
  type: string;
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  daysToExpire?: number | null;
  acknowledged: boolean;
  acknowledgedBy?: string | null;
  createdAt?: Timestamp | string | null;
};

export type VfasTechnician = {
  id: string;
  fullName: string;
  professionalId?: string;
  photoDataUrl?: string;
  authorizedWards: string[];
  pinHash?: string;
  pinSalt?: string;
  failedPinAttempts: number;
  lockedUntil?: Timestamp | null;
  lastFailedAt?: Timestamp | null;
  active: boolean;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
};

export type VfasShift = {
  id: string;
  wardId: string;
  shiftType: string;
  status: "open" | "closed";
  openedAt?: Timestamp | string | null;
  openedByTechName: string;
  closedAt?: Timestamp | string | null;
  closedByTechName?: string | null;
  handoverCheckedBy?: string;
  handoverNotes?: string;
  summaryStats?: {
    totalMovements: number;
    totalConsumedUnits: number;
    distinctProductsCount: number;
  };
};

export type VfasAuditLog = {
  id: string;
  wardId: string;
  wardName: string;
  userRole: string;
  technicianName: string;
  productName?: string;
  previousQty?: number | null;
  newQty?: number | null;
  operationType: string;
  justification?: string;
  details?: string;
  createdAt?: Timestamp | string | null;
};

export type VfasSystemSettings = {
  institutionName: string;
  expiryAlertDays: number[];
  inactivityTimeoutMinutes: number;
  maxPinAttempts: number;
  pinLockoutMinutes: number;
  lastBackupAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
};

export type VfasBackupRecord = {
  id: string;
  type: "automatico" | "manual";
  sizeKb: number;
  recordsSummary: {
    wards: number;
    catalogProducts: number;
    wardProducts: number;
    lots: number;
    movements: number;
  };
  createdBy: string;
  createdAt?: Timestamp | string | null;
};

// ============================================================================
// Constants & Helpers
// ============================================================================

export const VFAS_UNITS = ["UN", "AMP", "FR", "CX", "PCT", "ROL", "PAR", "KIT", "TB", "ML", "L"];

export const VFAS_TYPE_GROUP_LABEL: Record<VfasTypeGroup, string> = {
  medication: "Medicamento",
  hospital_material: "Material Hospitalar",
  general: "Uso Geral / Dieta / Limpeza",
};

export const VFAS_MOV_TYPE_LABEL: Record<VfasMovement["type"], string> = {
  entrada: "Entrada",
  consumo: "Consumo",
  ajuste: "Ajuste",
  perda: "Perda",
  descarte: "Descarte",
  transferencia_saida: "Transf. Saída",
  transferencia_entrada: "Transf. Entrada",
  estorno: "Estorno",
};

export const VFAS_REQ_STATUS_LABEL: Record<VfasReplenishmentRequest["status"], string> = {
  pendente: "Pendente",
  em_analise: "Em análise",
  aprovada: "Aprovada",
  parcial: "Parcial",
  recusada: "Recusada",
  entregue: "Entregue",
};

export const VFAS_AUDIT_STATUS_LABEL: Record<VfasPhysicalAudit["status"], string> = {
  matched: "Conferido (Sem divergência)",
  pending_review: "Divergência pendente",
  approved_adjusted: "Aprovado / Ajustado",
  rejected: "Rejeitado",
};

export function vfasTsToMs(val?: Timestamp | string | null): number {
  if (!val) return 0;
  if (typeof val === "string") {
    const t = Date.parse(val);
    return Number.isNaN(t) ? 0 : t;
  }
  if (typeof (val as Timestamp).toMillis === "function") {
    return (val as Timestamp).toMillis();
  }
  const sec = (val as unknown as { seconds?: number }).seconds;
  return typeof sec === "number" ? sec * 1000 : 0;
}

export function fmtVfasDataHora(val?: Timestamp | string | null): string {
  const ms = vfasTsToMs(val);
  if (!ms) return "—";
  return new Date(ms).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function fmtVfasData(d?: string): string {
  if (!d) return "—";
  const parts = d.split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : d;
}

export function diasParaVencer(expiryDate?: string): number | null {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) return null;
  const [y, m, d] = expiryDate.split("-").map(Number);
  const alvo = new Date(y, m - 1, d);
  const agora = new Date();
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  return Math.round((alvo.getTime() - hoje.getTime()) / 86400000);
}

// ============================================================================
// PBKDF2-SHA256 PIN Hashing (100% compatível com C:\Controle VFAS\src\services\domain.js)
// ============================================================================

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const buf = new ArrayBuffer(hex.length / 2);
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function vfasGenerateSaltHex(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export async function vfasHashPin(pin: string, saltHex: string): Promise<string> {
  if (!/^\d{4}$/.test(pin)) {
    throw new Error("O PIN deve conter exatamente 4 dígitos numéricos.");
  }
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(pin),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: hexToBytes(saltHex),
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

function opKey(prefix: string): string {
  const rand = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().slice(0, 12) : String(Math.random()).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "categoria";
}

// ============================================================================
// Real-time Read Hooks
// ============================================================================

export function useVfasWards() {
  const [items, setItems] = useState<VfasWard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(firestoreDb, "wards"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<VfasWard, "id">) }))
          .sort((a, b) => a.id.localeCompare(b.id));
        setItems(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  return { items, loading, error };
}

export function useVfasCategories() {
  const [items, setItems] = useState<VfasCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(firestoreDb, "categories"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<VfasCategory, "id">) }))
          .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
        setItems(list);
        setLoading(false);
      },
      () => setLoading(false),
    );
    return () => unsub();
  }, []);

  return { items, loading };
}

export function useVfasCatalogProducts() {
  const [items, setItems] = useState<VfasCatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(firestoreDb, "catalogProducts"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<VfasCatalogProduct, "id">) }))
          .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
        setItems(list);
        setLoading(false);
      },
      () => setLoading(false),
    );
    return () => unsub();
  }, []);

  return { items, loading };
}

export function useVfasWardProducts(wardId: string | null) {
  const [items, setItems] = useState<VfasWardProduct[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!wardId) {
      setItems([]);
      return;
    }
    setLoading(true);
    const unsub = onSnapshot(
      collection(firestoreDb, "wards", wardId, "wardProducts"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<VfasWardProduct, "id">) }))
          .sort((a, b) => a.productName.localeCompare(b.productName, "pt-BR"));
        setItems(list);
        setLoading(false);
      },
      () => setLoading(false),
    );
    return () => unsub();
  }, [wardId]);

  return { items, loading };
}

export function useVfasAllWardProducts(wardIds: string[]) {
  const [byWard, setByWard] = useState<Record<string, VfasWardProduct[]>>({});
  const [loading, setLoading] = useState(true);
  const key = wardIds.join(",");

  useEffect(() => {
    if (!wardIds.length) {
      setByWard({});
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubs = wardIds.map((wid) =>
      onSnapshot(
        collection(firestoreDb, "wards", wid, "wardProducts"),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VfasWardProduct, "id">) }));
          setByWard((prev) => ({ ...prev, [wid]: list }));
          setLoading(false);
        },
        () => setLoading(false),
      ),
    );
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { byWard, items: Object.values(byWard).flat(), loading };
}

export function useVfasWardLots(wardId: string | null) {
  const [items, setItems] = useState<VfasInventoryLot[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!wardId) {
      setItems([]);
      return;
    }
    setLoading(true);
    const unsub = onSnapshot(
      collection(firestoreDb, "wards", wardId, "inventoryLots"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<VfasInventoryLot, "id">) }))
          .sort((a, b) => (a.expiryDate || "9999").localeCompare(b.expiryDate || "9999"));
        setItems(list);
        setLoading(false);
      },
      () => setLoading(false),
    );
    return () => unsub();
  }, [wardId]);

  return { items, loading };
}

export function useVfasAllWardLots(wardIds: string[]) {
  const [byWard, setByWard] = useState<Record<string, VfasInventoryLot[]>>({});
  const [loading, setLoading] = useState(true);
  const key = wardIds.join(",");

  useEffect(() => {
    if (!wardIds.length) {
      setByWard({});
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubs = wardIds.map((wid) =>
      onSnapshot(
        collection(firestoreDb, "wards", wid, "inventoryLots"),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VfasInventoryLot, "id">) }));
          setByWard((prev) => ({ ...prev, [wid]: list }));
          setLoading(false);
        },
        () => setLoading(false),
      ),
    );
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { byWard, items: Object.values(byWard).flat(), loading };
}

export function useVfasWardShifts(wardId: string | null) {
  const [items, setItems] = useState<VfasShift[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!wardId) {
      setItems([]);
      return;
    }
    setLoading(true);
    const q = query(
      collection(firestoreDb, "wards", wardId, "shifts"),
      orderBy("openedAt", "desc"),
      limit(30),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VfasShift, "id">) })));
        setLoading(false);
      },
      () => setLoading(false),
    );
    return () => unsub();
  }, [wardId]);

  return { items, loading };
}

export function useVfasAllMovements(wardIds: string[], maxPerWard = 40) {
  const [byWard, setByWard] = useState<Record<string, VfasMovement[]>>({});
  const [loading, setLoading] = useState(true);
  const key = wardIds.join(",");

  useEffect(() => {
    if (!wardIds.length) {
      setByWard({});
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubs: Array<() => void> = [];

    for (const wid of wardIds) {
      const q = query(
        collection(firestoreDb, "wards", wid, "movements"),
        orderBy("createdAt", "desc"),
        limit(maxPerWard),
      );
      const u = onSnapshot(
        q,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VfasMovement, "id">) }));
          setByWard((prev) => ({ ...prev, [wid]: list }));
          setLoading(false);
        },
        () => setLoading(false),
      );
      unsubs.push(u);
    }

    return () => {
      for (const u of unsubs) u();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, maxPerWard]);

  const items = Object.values(byWard)
    .flat()
    .sort((a, b) => vfasTsToMs(b.createdAt) - vfasTsToMs(a.createdAt));

  return { items, loading };
}

export function useVfasAllPhysicalAudits(wardIds: string[]) {
  const [byWard, setByWard] = useState<Record<string, VfasPhysicalAudit[]>>({});
  const [loading, setLoading] = useState(true);
  const key = wardIds.join(",");

  useEffect(() => {
    if (!wardIds.length) {
      setByWard({});
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubs = wardIds.map((wid) => {
      const q = query(
        collection(firestoreDb, "wards", wid, "physicalAudits"),
        orderBy("createdAt", "desc"),
        limit(50),
      );
      return onSnapshot(
        q,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VfasPhysicalAudit, "id">) }));
          setByWard((prev) => ({ ...prev, [wid]: list }));
          setLoading(false);
        },
        () => setLoading(false),
      );
    });
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const items = Object.values(byWard)
    .flat()
    .sort((a, b) => vfasTsToMs(b.createdAt) - vfasTsToMs(a.createdAt));

  return { items, loading };
}

export function useVfasReplenishments() {
  const [items, setItems] = useState<VfasReplenishmentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(firestoreDb, "replenishmentRequests"), orderBy("createdAt", "desc"), limit(150));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VfasReplenishmentRequest, "id">) })));
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  return { items, loading, error };
}

export function useVfasAlerts() {
  const [items, setItems] = useState<VfasAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(firestoreDb, "alerts"), orderBy("createdAt", "desc"), limit(150));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VfasAlert, "id">) })));
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  return { items, loading, error };
}

export function useVfasTechnicians() {
  const [items, setItems] = useState<VfasTechnician[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(firestoreDb, "technicians"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<VfasTechnician, "id">) }))
          .sort((a, b) => a.fullName.localeCompare(b.fullName, "pt-BR"));
        setItems(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  return { items, loading, error };
}

export function useVfasAuditLogs() {
  const [items, setItems] = useState<VfasAuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(firestoreDb, "auditLogs"), orderBy("createdAt", "desc"), limit(150));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VfasAuditLog, "id">) })));
        setLoading(false);
      },
      () => setLoading(false),
    );
    return () => unsub();
  }, []);

  return { items, loading };
}

export function useVfasSettings() {
  const [settings, setSettings] = useState<VfasSystemSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(firestoreDb, "settings", "system"),
      (snap) => {
        if (snap.exists()) {
          setSettings(snap.data() as VfasSystemSettings);
        }
        setLoading(false);
      },
      () => setLoading(false),
    );
    return () => unsub();
  }, []);

  return { settings, loading };
}

export function useVfasBackups() {
  const [items, setItems] = useState<VfasBackupRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(firestoreDb, "backups"), orderBy("createdAt", "desc"), limit(30));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VfasBackupRecord, "id">) })));
        setLoading(false);
      },
      () => setLoading(false),
    );
    return () => unsub();
  }, []);

  return { items, loading };
}

// ============================================================================
// Mutations (100% compatíveis com firestore.rules do SIGE Hospitalar)
// ============================================================================

export async function vfasRevisarReposicao(params: {
  requestId: string;
  status: "aprovada" | "parcial" | "recusada";
  approvedQty: number;
  adminNotes: string;
  admUid: string;
}) {
  await updateDoc(doc(firestoreDb, "replenishmentRequests", params.requestId), {
    status: params.status,
    approvedQty: params.status === "recusada" ? 0 : params.approvedQty,
    adminNotes: params.adminNotes.trim(),
    approvedByUid: params.admUid,
    approvedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function vfasConfirmarEntregaReposicao(params: {
  requestId: string;
  deliveredQty: number;
  deliveredLotNumber: string;
  deliveredExpiryDate: string;
  deliveredByName: string;
}) {
  await updateDoc(doc(firestoreDb, "replenishmentRequests", params.requestId), {
    status: "entregue",
    deliveredQty: params.deliveredQty,
    deliveredLotNumber: params.deliveredLotNumber.trim(),
    deliveredExpiryDate: params.deliveredExpiryDate.trim(),
    deliveredByName: params.deliveredByName.trim(),
    deliveredAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function vfasDarCienciaAlerta(alertId: string, acknowledgedBy: string) {
  await updateDoc(doc(firestoreDb, "alerts", alertId), {
    acknowledged: true,
    acknowledgedBy: acknowledgedBy.trim() || "ADM Master",
    acknowledgedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function vfasDesbloquearPinTecnico(techId: string) {
  await updateDoc(doc(firestoreDb, "technicians", techId), {
    failedPinAttempts: 0,
    lockedUntil: null,
    lastFailedAt: null,
    updatedAt: serverTimestamp(),
  });
}

export async function vfasCriarTecnico(params: {
  fullName: string;
  professionalId: string;
  authorizedWards: string[];
  pin: string;
  photoDataUrl?: string;
  active?: boolean;
  admUid: string;
}) {
  const salt = vfasGenerateSaltHex();
  const hash = await vfasHashPin(params.pin, salt);
  const ref = doc(collection(firestoreDb, "technicians"));
  const batch = writeBatch(firestoreDb);

  batch.set(ref, {
    fullName: params.fullName.trim(),
    professionalId: params.professionalId.trim(),
    photoDataUrl: params.photoDataUrl || "",
    authorizedWards: params.authorizedWards,
    pinHash: hash,
    pinSalt: salt,
    failedPinAttempts: 0,
    lockedUntil: null,
    lastFailedAt: null,
    active: params.active !== false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(collection(firestoreDb, "auditLogs")), {
    operationId: opKey("tech-create"),
    wardId: "ADM",
    wardName: "ADM MASTER",
    userUid: params.admUid,
    userRole: "adm_master",
    technicianId: ref.id,
    technicianName: params.fullName.trim(),
    productId: null,
    productName: "",
    previousQty: null,
    newQty: null,
    operationType: "tecnica_cadastrada",
    justification: "",
    details: `Técnica cadastrada via ADS CONTROL: ${params.fullName.trim()} (${params.authorizedWards.join(", ")})`,
    createdAt: serverTimestamp(),
  });

  await batch.commit();
}

export async function vfasAtualizarTecnico(params: {
  techId: string;
  fullName: string;
  professionalId: string;
  authorizedWards: string[];
  active: boolean;
  photoDataUrl?: string;
  novoPin?: string;
}) {
  const payload: Record<string, unknown> = {
    fullName: params.fullName.trim(),
    professionalId: params.professionalId.trim(),
    authorizedWards: params.authorizedWards,
    active: params.active,
    updatedAt: serverTimestamp(),
  };
  if (params.photoDataUrl !== undefined) {
    payload.photoDataUrl = params.photoDataUrl;
  }
  if (params.novoPin && params.novoPin.trim()) {
    const salt = vfasGenerateSaltHex();
    const hash = await vfasHashPin(params.novoPin.trim(), salt);
    payload.pinSalt = salt;
    payload.pinHash = hash;
    payload.failedPinAttempts = 0;
    payload.lockedUntil = null;
    payload.lastFailedAt = null;
  }
  await updateDoc(doc(firestoreDb, "technicians", params.techId), payload);
}

export async function vfasSalvarCategoria(params: {
  id?: string;
  name: string;
  typeGroup: VfasTypeGroup;
  active: boolean;
}) {
  const cleanName = params.name.trim();
  if (params.id) {
    await updateDoc(doc(firestoreDb, "categories", params.id), {
      name: cleanName,
      slug: slugify(cleanName),
      typeGroup: params.typeGroup,
      active: params.active,
    });
  } else {
    const ref = doc(collection(firestoreDb, "categories"));
    await setDoc(ref, {
      name: cleanName,
      slug: slugify(cleanName),
      typeGroup: params.typeGroup,
      active: params.active,
      createdAt: serverTimestamp(),
    });
  }
}

export async function vfasSalvarCatalogProduct(params: {
  id?: string;
  name: string;
  internalCode: string;
  identification: string;
  categoryId: string;
  categoryName: string;
  typeGroup: VfasTypeGroup;
  description: string;
  defaultUnit: string;
  manufacturer: string;
  requiresBatchControl: boolean;
  requiresOpenClosedControl: boolean;
  defaultShelfLifeAfterOpenHours: number | null;
  active: boolean;
}) {
  const base = {
    name: params.name.trim(),
    internalCode: params.internalCode.trim(),
    identification: params.identification.trim(),
    categoryId: params.categoryId,
    categoryName: params.categoryName,
    typeGroup: params.typeGroup,
    description: params.description.trim(),
    defaultUnit: params.defaultUnit.trim() || "UN",
    manufacturer: params.manufacturer.trim(),
    requiresBatchControl: params.requiresBatchControl,
    requiresOpenClosedControl: params.requiresOpenClosedControl,
    defaultShelfLifeAfterOpenHours:
      params.defaultShelfLifeAfterOpenHours && params.defaultShelfLifeAfterOpenHours > 0
        ? params.defaultShelfLifeAfterOpenHours
        : null,
    active: params.active,
    updatedAt: serverTimestamp(),
  };

  if (params.id) {
    await updateDoc(doc(firestoreDb, "catalogProducts", params.id), base);
  } else {
    const ref = doc(collection(firestoreDb, "catalogProducts"));
    await setDoc(ref, {
      ...base,
      createdAt: serverTimestamp(),
    });
  }
}

export async function vfasVincularProdutoEnfermaria(params: {
  wardId: string;
  product: VfasCatalogProduct;
  minStock: number;
  maxStock: number;
}) {
  const ref = doc(firestoreDb, "wards", params.wardId, "wardProducts", params.product.id);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await updateDoc(ref, {
      minStock: params.minStock,
      maxStock: Math.max(params.minStock, params.maxStock),
      active: true,
      archivedFromActiveList: false,
      updatedAt: serverTimestamp(),
    });
    return;
  }
  await setDoc(ref, {
    wardId: params.wardId,
    catalogProductId: params.product.id,
    productName: params.product.name,
    internalCode: params.product.internalCode || "",
    categoryId: params.product.categoryId,
    categoryName: params.product.categoryName,
    typeGroup: params.product.typeGroup,
    unit: params.product.defaultUnit || "UN",
    initialQuantity: 0,
    minStock: params.minStock,
    maxStock: Math.max(params.minStock, params.maxStock),
    trackOpenClosed: params.product.requiresOpenClosedControl,
    trackBatchExpiry: params.product.requiresBatchControl,
    openedShelfLifeHours: params.product.defaultShelfLifeAfterOpenHours ?? null,
    active: true,
    archivedFromActiveList: false,
    closedQty: 0,
    openedQty: 0,
    fractionatedQty: 0,
    totalQty: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function vfasAtualizarProdutoEnfermaria(params: {
  wardId: string;
  productId: string;
  minStock: number;
  maxStock: number;
  active: boolean;
  archivedFromActiveList: boolean;
}) {
  await updateDoc(doc(firestoreDb, "wards", params.wardId, "wardProducts", params.productId), {
    minStock: Math.max(0, params.minStock),
    maxStock: Math.max(params.minStock, params.maxStock),
    active: params.active,
    archivedFromActiveList: params.archivedFromActiveList,
    updatedAt: serverTimestamp(),
  });
}

export async function vfasLancarEntradaLote(params: {
  ward: VfasWard;
  product: VfasWardProduct;
  lotNumber: string;
  expiryDate: string;
  quantity: number;
  observation: string;
  admUid: string;
  admName: string;
}) {
  const qty = Number(params.quantity);
  if (!Number.isFinite(qty) || qty <= 0) throw new Error("Quantidade deve ser maior que zero.");
  const lotNum = params.lotNumber.trim() || "SEM-LOTE";
  const exp = /^\d{4}-\d{2}-\d{2}$/.test(params.expiryDate) ? params.expiryDate : "";
  const oKey = opKey("adm-in");

  await runTransaction(firestoreDb, async (tx) => {
    const wpRef = doc(firestoreDb, "wards", params.ward.id, "wardProducts", params.product.id);
    const wpSnap = await tx.get(wpRef);
    if (!wpSnap.exists()) throw new Error("Produto não encontrado na enfermaria.");
    const wp = wpSnap.data() as VfasWardProduct;

    const prevClosed = Number(wp.closedQty || 0);
    const prevOpened = Number(wp.openedQty || 0);
    const prevTotal = Number(wp.totalQty || 0);
    const newClosed = prevClosed + qty;
    const newTotal = newClosed + prevOpened;

    const lotRef = doc(collection(firestoreDb, "wards", params.ward.id, "inventoryLots"));
    tx.set(lotRef, {
      wardId: params.ward.id,
      catalogProductId: wp.catalogProductId,
      productName: wp.productName,
      internalCode: wp.internalCode || "",
      unit: wp.unit,
      lotNumber: lotNum,
      expiryDate: exp,
      closedQty: qty,
      openedQty: 0,
      fractionatedQty: 0,
      totalQty: qty,
      openedAt: null,
      openedExpiresAt: null,
      status: "active",
      notes: params.observation.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    tx.update(wpRef, {
      closedQty: newClosed,
      totalQty: newTotal,
      updatedAt: serverTimestamp(),
    });

    const movRef = doc(collection(firestoreDb, "wards", params.ward.id, "movements"));
    tx.set(movRef, {
      operationKey: oKey,
      wardId: params.ward.id,
      wardName: params.ward.name,
      catalogProductId: wp.catalogProductId,
      productName: wp.productName,
      internalCode: wp.internalCode || "",
      categoryName: wp.categoryName || "",
      unit: wp.unit,
      lotId: lotRef.id,
      lotNumber: lotNum,
      expiryDate: exp,
      type: "entrada",
      stateAction: "closed_in",
      quantity: qty,
      previousTotal: prevTotal,
      newTotal,
      previousClosed: prevClosed,
      newClosed,
      previousOpened: prevOpened,
      newOpened: prevOpened,
      shiftId: params.ward.activeShiftId || null,
      shiftLabel: params.ward.activeShiftSummary?.shiftName || "ADM MASTER",
      technicianId: "ADM_MASTER",
      technicianName: params.admName || "ADM Master",
      technicianProfessionalId: "ADM",
      observation: params.observation.trim() || "Entrada de lote via ADS CONTROL",
      reversedMovementId: null,
      isReversed: false,
      reversedBy: null,
      reversedAt: null,
      createdByUid: params.admUid,
      createdAt: serverTimestamp(),
    });

    tx.set(doc(collection(firestoreDb, "auditLogs")), {
      operationId: oKey,
      wardId: params.ward.id,
      wardName: params.ward.name,
      userUid: params.admUid,
      userRole: "adm_master",
      technicianId: "ADM_MASTER",
      technicianName: params.admName || "ADM Master",
      productId: wp.catalogProductId,
      productName: wp.productName,
      previousQty: prevTotal,
      newQty: newTotal,
      operationType: "entrada_lote_adm",
      justification: params.observation.trim(),
      details: `Entrada de ${qty} ${wp.unit} (Lote ${lotNum}) via ADS CONTROL`,
      createdAt: serverTimestamp(),
    });
  });
}

export async function vfasLancarSaidaAdm(params: {
  ward: VfasWard;
  product: VfasWardProduct;
  lot: VfasInventoryLot;
  type: "ajuste" | "descarte" | "perda";
  quantity: number;
  observation: string;
  admUid: string;
  admName: string;
}) {
  const qty = Number(params.quantity);
  if (!Number.isFinite(qty) || qty <= 0) throw new Error("Quantidade deve ser maior que zero.");
  if (!params.observation.trim()) throw new Error("Informe uma justificativa.");
  const oKey = opKey(`adm-${params.type}`);

  await runTransaction(firestoreDb, async (tx) => {
    const wpRef = doc(firestoreDb, "wards", params.ward.id, "wardProducts", params.product.id);
    const lotRef = doc(firestoreDb, "wards", params.ward.id, "inventoryLots", params.lot.id);
    const [wpSnap, lotSnap] = await Promise.all([tx.get(wpRef), tx.get(lotRef)]);
    if (!wpSnap.exists() || !lotSnap.exists()) throw new Error("Produto ou lote não encontrado.");

    const wp = wpSnap.data() as VfasWardProduct;
    const lot = lotSnap.data() as VfasInventoryLot;
    if (qty > lot.totalQty) throw new Error(`Saldo insuficiente no lote (disponível: ${lot.totalQty}).`);

    let rem = qty;
    let lotOpened = Number(lot.openedQty || 0);
    let lotClosed = Number(lot.closedQty || 0);
    const takeOpened = Math.min(lotOpened, rem);
    lotOpened -= takeOpened;
    rem -= takeOpened;
    const takeClosed = Math.min(lotClosed, rem);
    lotClosed -= takeClosed;
    const newLotTotal = lotClosed + lotOpened;

    const prevClosed = Number(wp.closedQty || 0);
    const prevOpened = Number(wp.openedQty || 0);
    const prevTotal = Number(wp.totalQty || 0);
    const newClosed = Math.max(0, prevClosed - takeClosed);
    const newOpened = Math.max(0, prevOpened - takeOpened);
    const newTotal = newClosed + newOpened;

    tx.update(lotRef, {
      closedQty: lotClosed,
      openedQty: lotOpened,
      totalQty: newLotTotal,
      status: newLotTotal <= 0 ? (params.type === "descarte" ? "discarded" : "depleted") : "active",
      updatedAt: serverTimestamp(),
    });

    tx.update(wpRef, {
      closedQty: newClosed,
      openedQty: newOpened,
      totalQty: newTotal,
      updatedAt: serverTimestamp(),
    });

    tx.set(doc(collection(firestoreDb, "wards", params.ward.id, "movements")), {
      operationKey: oKey,
      wardId: params.ward.id,
      wardName: params.ward.name,
      catalogProductId: wp.catalogProductId,
      productName: wp.productName,
      internalCode: wp.internalCode || "",
      categoryName: wp.categoryName || "",
      unit: wp.unit,
      lotId: lotRef.id,
      lotNumber: lot.lotNumber,
      expiryDate: lot.expiryDate || "",
      type: params.type,
      stateAction: params.type === "descarte" ? "discard_all_or_partial" : "adjustment",
      quantity: qty,
      previousTotal: prevTotal,
      newTotal,
      previousClosed: prevClosed,
      newClosed,
      previousOpened: prevOpened,
      newOpened,
      shiftId: params.ward.activeShiftId || null,
      shiftLabel: params.ward.activeShiftSummary?.shiftName || "ADM MASTER",
      technicianId: "ADM_MASTER",
      technicianName: params.admName || "ADM Master",
      technicianProfessionalId: "ADM",
      observation: params.observation.trim(),
      reversedMovementId: null,
      isReversed: false,
      reversedBy: null,
      reversedAt: null,
      createdByUid: params.admUid,
      createdAt: serverTimestamp(),
    });

    tx.set(doc(collection(firestoreDb, "auditLogs")), {
      operationId: oKey,
      wardId: params.ward.id,
      wardName: params.ward.name,
      userUid: params.admUid,
      userRole: "adm_master",
      technicianId: "ADM_MASTER",
      technicianName: params.admName || "ADM Master",
      productId: wp.catalogProductId,
      productName: wp.productName,
      previousQty: prevTotal,
      newQty: newTotal,
      operationType: `${params.type}_adm`,
      justification: params.observation.trim(),
      details: `${VFAS_MOV_TYPE_LABEL[params.type]} de ${qty} ${wp.unit} (Lote ${lot.lotNumber}) via ADS CONTROL`,
      createdAt: serverTimestamp(),
    });
  });
}

export async function vfasTransferirEntreEnfermarias(params: {
  sourceWard: VfasWard;
  destWard: VfasWard;
  product: VfasWardProduct;
  lot: VfasInventoryLot;
  quantity: number;
  observation: string;
  admUid: string;
  admName: string;
}) {
  if (params.sourceWard.id === params.destWard.id) {
    throw new Error("Selecione uma enfermaria de destino diferente da origem.");
  }
  const qty = Number(params.quantity);
  if (!Number.isFinite(qty) || qty <= 0) throw new Error("Quantidade inválida.");
  const oKey = opKey("adm-transf");

  await runTransaction(firestoreDb, async (tx) => {
    const srcWpRef = doc(firestoreDb, "wards", params.sourceWard.id, "wardProducts", params.product.id);
    const srcLotRef = doc(firestoreDb, "wards", params.sourceWard.id, "inventoryLots", params.lot.id);
    const dstWpRef = doc(firestoreDb, "wards", params.destWard.id, "wardProducts", params.product.id);

    const [srcWpSnap, srcLotSnap, dstWpSnap] = await Promise.all([
      tx.get(srcWpRef),
      tx.get(srcLotRef),
      tx.get(dstWpRef),
    ]);
    if (!srcWpSnap.exists() || !srcLotSnap.exists()) throw new Error("Produto ou lote de origem não encontrado.");
    if (!dstWpSnap.exists()) throw new Error("Este produto precisa estar vinculado na enfermaria de destino (Listas por Enfermaria) antes da transferência.");

    const srcWp = srcWpSnap.data() as VfasWardProduct;
    const srcLot = srcLotSnap.data() as VfasInventoryLot;
    const dstWp = dstWpSnap.data() as VfasWardProduct;

    if (qty > srcLot.closedQty) {
      throw new Error(`Saldo fechado insuficiente no lote (fechado disponível: ${srcLot.closedQty}).`);
    }

    const newSrcLotClosed = srcLot.closedQty - qty;
    const newSrcLotTotal = newSrcLotClosed + Number(srcLot.openedQty || 0);
    const newSrcClosed = Math.max(0, Number(srcWp.closedQty || 0) - qty);
    const newSrcTotal = newSrcClosed + Number(srcWp.openedQty || 0);

    const prevDstClosed = Number(dstWp.closedQty || 0);
    const prevDstOpened = Number(dstWp.openedQty || 0);
    const prevDstTotal = Number(dstWp.totalQty || 0);
    const newDstClosed = prevDstClosed + qty;
    const newDstTotal = newDstClosed + prevDstOpened;

    tx.update(srcLotRef, {
      closedQty: newSrcLotClosed,
      totalQty: newSrcLotTotal,
      status: newSrcLotTotal <= 0 ? "depleted" : "active",
      updatedAt: serverTimestamp(),
    });
    tx.update(srcWpRef, {
      closedQty: newSrcClosed,
      totalQty: newSrcTotal,
      updatedAt: serverTimestamp(),
    });

    const dstLotRef = doc(collection(firestoreDb, "wards", params.destWard.id, "inventoryLots"));
    tx.set(dstLotRef, {
      wardId: params.destWard.id,
      catalogProductId: dstWp.catalogProductId,
      productName: dstWp.productName,
      internalCode: dstWp.internalCode || "",
      unit: dstWp.unit,
      lotNumber: srcLot.lotNumber,
      expiryDate: srcLot.expiryDate || "",
      closedQty: qty,
      openedQty: 0,
      fractionatedQty: 0,
      totalQty: qty,
      openedAt: null,
      openedExpiresAt: null,
      status: "active",
      notes: `Transferido de ${params.sourceWard.name}. ${params.observation.trim()}`.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    tx.update(dstWpRef, {
      closedQty: newDstClosed,
      totalQty: newDstTotal,
      updatedAt: serverTimestamp(),
    });

    tx.set(doc(collection(firestoreDb, "wards", params.sourceWard.id, "movements")), {
      operationKey: `${oKey}-out`,
      wardId: params.sourceWard.id,
      wardName: params.sourceWard.name,
      catalogProductId: srcWp.catalogProductId,
      productName: srcWp.productName,
      internalCode: srcWp.internalCode || "",
      categoryName: srcWp.categoryName || "",
      unit: srcWp.unit,
      lotId: srcLotRef.id,
      lotNumber: srcLot.lotNumber,
      expiryDate: srcLot.expiryDate || "",
      type: "transferencia_saida",
      stateAction: "closed_out",
      quantity: qty,
      previousTotal: Number(srcWp.totalQty || 0),
      newTotal: newSrcTotal,
      previousClosed: Number(srcWp.closedQty || 0),
      newClosed: newSrcClosed,
      previousOpened: Number(srcWp.openedQty || 0),
      newOpened: Number(srcWp.openedQty || 0),
      shiftId: params.sourceWard.activeShiftId || null,
      shiftLabel: "Transferência ADM",
      technicianId: "ADM_MASTER",
      technicianName: params.admName || "ADM Master",
      technicianProfessionalId: "ADM",
      observation: `Transferido para ${params.destWard.name}. ${params.observation.trim()}`.trim(),
      reversedMovementId: null,
      isReversed: false,
      reversedBy: null,
      reversedAt: null,
      createdByUid: params.admUid,
      createdAt: serverTimestamp(),
    });

    tx.set(doc(collection(firestoreDb, "wards", params.destWard.id, "movements")), {
      operationKey: `${oKey}-in`,
      wardId: params.destWard.id,
      wardName: params.destWard.name,
      catalogProductId: dstWp.catalogProductId,
      productName: dstWp.productName,
      internalCode: dstWp.internalCode || "",
      categoryName: dstWp.categoryName || "",
      unit: dstWp.unit,
      lotId: dstLotRef.id,
      lotNumber: srcLot.lotNumber,
      expiryDate: srcLot.expiryDate || "",
      type: "transferencia_entrada",
      stateAction: "closed_in",
      quantity: qty,
      previousTotal: prevDstTotal,
      newTotal: newDstTotal,
      previousClosed: prevDstClosed,
      newClosed: newDstClosed,
      previousOpened: prevDstOpened,
      newOpened: prevDstOpened,
      shiftId: params.destWard.activeShiftId || null,
      shiftLabel: "Transferência ADM",
      technicianId: "ADM_MASTER",
      technicianName: params.admName || "ADM Master",
      technicianProfessionalId: "ADM",
      observation: `Recebido de ${params.sourceWard.name}. ${params.observation.trim()}`.trim(),
      reversedMovementId: null,
      isReversed: false,
      reversedBy: null,
      reversedAt: null,
      createdByUid: params.admUid,
      createdAt: serverTimestamp(),
    });

    tx.set(doc(collection(firestoreDb, "auditLogs")), {
      operationId: oKey,
      wardId: params.sourceWard.id,
      wardName: params.sourceWard.name,
      userUid: params.admUid,
      userRole: "adm_master",
      technicianId: "ADM_MASTER",
      technicianName: params.admName || "ADM Master",
      productId: srcWp.catalogProductId,
      productName: srcWp.productName,
      previousQty: Number(srcWp.totalQty || 0),
      newQty: newSrcTotal,
      operationType: "transferencia_adm",
      justification: params.observation.trim(),
      details: `Transferência de ${qty} ${srcWp.unit} (${srcLot.lotNumber}): ${params.sourceWard.name} → ${params.destWard.name}`,
      createdAt: serverTimestamp(),
    });
  });
}

export async function vfasRevisarAuditoriaFisica(params: {
  wardId: string;
  auditId: string;
  status: "approved_adjusted" | "rejected";
  reviewedBy: string;
  reviewNotes: string;
}) {
  if (!params.reviewNotes.trim()) {
    throw new Error("Informe a observação da revisão.");
  }
  await updateDoc(doc(firestoreDb, "wards", params.wardId, "physicalAudits", params.auditId), {
    status: params.status,
    reviewedBy: params.reviewedBy.trim() || "ADM Master",
    reviewedAt: serverTimestamp(),
    reviewNotes: params.reviewNotes.trim(),
  });
}

export async function vfasSalvarConfiguracoes(params: {
  institutionName: string;
  expiryAlertDays: number[];
  inactivityTimeoutMinutes: number;
  maxPinAttempts: number;
  pinLockoutMinutes: number;
  lastBackupAt?: Timestamp | null;
}) {
  const days = params.expiryAlertDays.filter((d) => Number.isInteger(d) && d > 0 && d <= 3650).slice(0, 10);
  if (days.length === 0) throw new Error("Informe pelo menos um prazo de alerta de validade (em dias).");
  await setDoc(doc(firestoreDb, "settings", "system"), {
    institutionName: params.institutionName.trim() || "VFAS CONTROL",
    expiryAlertDays: days,
    inactivityTimeoutMinutes: Math.max(1, Math.min(1440, Math.round(params.inactivityTimeoutMinutes))),
    maxPinAttempts: Math.max(1, Math.min(20, Math.round(params.maxPinAttempts))),
    pinLockoutMinutes: Math.max(1, Math.min(1440, Math.round(params.pinLockoutMinutes))),
    lastBackupAt: params.lastBackupAt ?? null,
    updatedAt: serverTimestamp(),
  });
}

export async function vfasGerarBackupCompleto(createdBy: string) {
  const [wardsSnap, catSnap, prodSnap, techSnap, reqSnap, alertSnap, settingsSnap] = await Promise.all([
    getDocs(collection(firestoreDb, "wards")),
    getDocs(collection(firestoreDb, "categories")),
    getDocs(collection(firestoreDb, "catalogProducts")),
    getDocs(collection(firestoreDb, "technicians")),
    getDocs(collection(firestoreDb, "replenishmentRequests")),
    getDocs(collection(firestoreDb, "alerts")),
    getDoc(doc(firestoreDb, "settings", "system")),
  ]);

  const wards = wardsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const wardProductsAll: unknown[] = [];
  const lotsAll: unknown[] = [];
  const movementsAll: unknown[] = [];

  for (const w of wardsSnap.docs) {
    const [wpS, lotS, movS] = await Promise.all([
      getDocs(collection(firestoreDb, "wards", w.id, "wardProducts")),
      getDocs(collection(firestoreDb, "wards", w.id, "inventoryLots")),
      getDocs(query(collection(firestoreDb, "wards", w.id, "movements"), orderBy("createdAt", "desc"), limit(200))),
    ]);
    wpS.docs.forEach((d) => wardProductsAll.push({ id: d.id, ...d.data() }));
    lotS.docs.forEach((d) => lotsAll.push({ id: d.id, ...d.data() }));
    movS.docs.forEach((d) => movementsAll.push({ id: d.id, ...d.data() }));
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    exportedBy: createdBy,
    settings: settingsSnap.exists() ? settingsSnap.data() : null,
    categories: catSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    catalogProducts: prodSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    wards,
    wardProducts: wardProductsAll,
    inventoryLots: lotsAll,
    movements: movementsAll,
    technicians: techSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    replenishmentRequests: reqSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    alerts: alertSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };

  const json = JSON.stringify(payload, null, 2);
  const sizeKb = Math.round((new Blob([json]).size / 1024) * 10) / 10;

  await setDoc(doc(collection(firestoreDb, "backups")), {
    type: "manual",
    sizeKb,
    recordsSummary: {
      wards: wards.length,
      catalogProducts: prodSnap.size,
      wardProducts: wardProductsAll.length,
      lots: lotsAll.length,
      movements: movementsAll.length,
    },
    createdBy: createdBy.trim() || "ADM Master",
    createdAt: serverTimestamp(),
  });

  if (settingsSnap.exists()) {
    await updateDoc(doc(firestoreDb, "settings", "system"), {
      lastBackupAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vfas-control-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);

  return { sizeKb, wards: wards.length, products: prodSnap.size, wardProducts: wardProductsAll.length };
}
