import { DEFAULT_SYSTEM_SETTINGS } from '../services/domain.js';

const initialState = () => ({
  authReady: false,
  user: null,
  profile: null, // { uid, role: 'adm_master' | 'ward', wardId, displayName, email, active }
  realtimeConnected: false,
  route: 'dashboard',
  selectedWardIdForView: 'enf-01',

  // Active Nursing Technician identified via 4-digit PIN inside a Ward
  activeTechnician: null, // { id, fullName, professionalId, photoDataUrl, verifiedAt }
  techniciansLoaded: false,
  techPromptDismissed: false,
  lastActivityAt: Date.now(),

  // Real-time synced collections
  settings: { ...DEFAULT_SYSTEM_SETTINGS },
  wards: [],
  categories: [],
  catalogProducts: [],
  technicians: [],
  replenishments: [],
  alerts: [],
  auditLogs: [],
  backups: [],

  // Per-ward keyed maps
  wardProductsByWard: {},
  lotsByWard: {},
  shiftsByWard: {},
  movementsByWard: {},
  physicalAuditsByWard: {},

  // Active UI filters
  filters: {
    search: '',
    category: '',
    wardId: 'all',
    alertSeverity: 'all',
    reportType: 'consumo_diario'
  }
});

let state = initialState();
const listeners = new Set();

export function getState() {
  return state;
}

export function setState(patch) {
  state = { ...state, ...patch };
  notify();
}

export function setWardSubcollection(mapKey, wardId, items) {
  state = {
    ...state,
    [mapKey]: {
      ...state[mapKey],
      [wardId]: items
    }
  };
  notify();
}

export function resetStoreOnSignOut() {
  state = {
    ...initialState(),
    authReady: true
  };
  notify();
}

export function subscribeStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

let notifyScheduled = false;
function notify() {
  if (notifyScheduled) return;
  notifyScheduled = true;
  queueMicrotask(() => {
    notifyScheduled = false;
    for (const fn of listeners) {
      fn(state);
    }
  });
}

export function touchActivity() {
  state.lastActivityAt = Date.now();
}

export function getAllWardProductsFlat(s = state) {
  return Object.values(s.wardProductsByWard).flat();
}

export function getAllLotsFlat(s = state) {
  return Object.values(s.lotsByWard).flat();
}

export function getAllMovementsFlat(s = state) {
  return Object.values(s.movementsByWard).flat().sort((a, b) => {
    const ta = a.createdAt?.seconds || 0;
    const tb = b.createdAt?.seconds || 0;
    return tb - ta;
  });
}

export function getAllShiftsFlat(s = state) {
  return Object.values(s.shiftsByWard).flat().sort((a, b) => {
    const ta = a.openedAt?.seconds || 0;
    const tb = b.openedAt?.seconds || 0;
    return tb - ta;
  });
}

export function getAllPhysicalAuditsFlat(s = state) {
  return Object.values(s.physicalAuditsByWard).flat().sort((a, b) => {
    const ta = a.createdAt?.seconds || 0;
    const tb = b.createdAt?.seconds || 0;
    return tb - ta;
  });
}

