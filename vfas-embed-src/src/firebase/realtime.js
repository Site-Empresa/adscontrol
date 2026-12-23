import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where
} from 'firebase/firestore';
import { db } from './config.js';
import { WARDS_SEED } from '../services/domain.js';
import { setState, setWardSubcollection } from '../state/store.js';

let unsubscribers = [];

export function stopRealtimeSubscriptions() {
  for (const unsub of unsubscribers) {
    try {
      unsub();
    } catch {
      // ignore cleanup errors
    }
  }
  unsubscribers = [];
  setState({ realtimeConnected: false });
}

function trackSnapshot(ref, onData, label) {
  const unsub = onSnapshot(
    ref,
    (snapshot) => {
      setState({ realtimeConnected: true });
      onData(snapshot);
    },
    (err) => {
      console.error(`Erro no listener em tempo real [${label}]:`, err);
    }
  );
  unsubscribers.push(unsub);
}

function subscribeWardScope(wardId, { isAdm = false } = {}) {
  const shiftsLimit = 30;
  const movementsLimit = isAdm ? 300 : 150;
  const physicalAuditsLimit = isAdm ? 60 : 40;

  trackSnapshot(
    collection(db, 'wards', wardId, 'wardProducts'),
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setWardSubcollection('wardProductsByWard', wardId, items);
    },
    `wardProducts:${wardId}`
  );

  trackSnapshot(
    collection(db, 'wards', wardId, 'inventoryLots'),
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setWardSubcollection('lotsByWard', wardId, items);
    },
    `inventoryLots:${wardId}`
  );

  trackSnapshot(
    query(collection(db, 'wards', wardId, 'shifts'), orderBy('openedAt', 'desc'), limit(shiftsLimit)),
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setWardSubcollection('shiftsByWard', wardId, items);
    },
    `shifts:${wardId}`
  );

  trackSnapshot(
    query(collection(db, 'wards', wardId, 'movements'), orderBy('createdAt', 'desc'), limit(movementsLimit)),
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setWardSubcollection('movementsByWard', wardId, items);
    },
    `movements:${wardId}`
  );

  trackSnapshot(
    query(collection(db, 'wards', wardId, 'physicalAudits'), orderBy('createdAt', 'desc'), limit(physicalAuditsLimit)),
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setWardSubcollection('physicalAuditsByWard', wardId, items);
    },
    `physicalAudits:${wardId}`
  );
}

export function startRealtimeSubscriptions(profile) {
  stopRealtimeSubscriptions();
  if (!profile) return;

  // 1. Configurações de sistema
  trackSnapshot(
    doc(db, 'settings', 'system'),
    (snap) => {
      if (snap.exists()) {
        setState({ settings: { ...snap.data() } });
      }
    },
    'settings/system'
  );

  // 2. Categorias
  trackSnapshot(
    query(collection(db, 'categories'), orderBy('name')),
    (snap) => {
      setState({ categories: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
    },
    'categories'
  );

  // 3. Catálogo Central
  trackSnapshot(
    query(collection(db, 'catalogProducts'), orderBy('name')),
    (snap) => {
      setState({ catalogProducts: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
    },
    'catalogProducts'
  );

  if (profile.role === 'adm_master') {
    trackSnapshot(
      query(collection(db, 'wards'), orderBy('id')),
      (snap) => {
        setState({ wards: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
      },
      'wards:all'
    );

    trackSnapshot(
      query(collection(db, 'technicians'), orderBy('fullName')),
      (snap) => {
        setState({
          technicians: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
          techniciansLoaded: true
        });
      },
      'technicians:all'
    );

    trackSnapshot(
      query(collection(db, 'replenishmentRequests'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        setState({ replenishments: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
      },
      'replenishmentRequests:all'
    );

    trackSnapshot(
      query(collection(db, 'alerts'), orderBy('updatedAt', 'desc'), limit(150)),
      (snap) => {
        setState({ alerts: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
      },
      'alerts:all'
    );

    trackSnapshot(
      query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        setState({ auditLogs: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
      },
      'auditLogs:all'
    );

    trackSnapshot(
      query(collection(db, 'backups'), orderBy('createdAt', 'desc'), limit(15)),
      (snap) => {
        setState({ backups: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
      },
      'backups:all'
    );

    for (const w of WARDS_SEED) {
      subscribeWardScope(w.id, { isAdm: true });
    }
  } else if (profile.role === 'ward' && profile.wardId) {
    const wid = profile.wardId;

    trackSnapshot(
      doc(db, 'wards', wid),
      (snap) => {
        if (snap.exists()) {
          setState({ wards: [{ id: snap.id, ...snap.data() }] });
        }
      },
      `wards:${wid}`
    );

    trackSnapshot(
      query(collection(db, 'technicians'), where('authorizedWards', 'array-contains', wid)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => a.fullName.localeCompare(b.fullName, 'pt-BR'));
        setState({ technicians: items, techniciansLoaded: true });
      },
      `technicians:${wid}`
    );

    trackSnapshot(
      query(
        collection(db, 'replenishmentRequests'),
        where('wardId', '==', wid),
        orderBy('createdAt', 'desc'),
        limit(80)
      ),
      (snap) => {
        setState({ replenishments: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
      },
      `replenishments:${wid}`
    );

    trackSnapshot(
      query(collection(db, 'alerts'), where('wardId', '==', wid), orderBy('updatedAt', 'desc'), limit(80)),
      (snap) => {
        setState({ alerts: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
      },
      `alerts:${wid}`
    );

    setState({ auditLogs: [] });
    subscribeWardScope(wid, { isAdm: false });
  }
}

