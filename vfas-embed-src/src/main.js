import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/tables.css';
import './styles/modals.css';
import './styles/responsive.css';
import './styles/ads-theme.css';

import { initAuthObserver } from './firebase/auth.js';
import { createSystemBackupSnapshot } from './services/backupService.js';
import { getState, setState, subscribeStore, touchActivity } from './state/store.js';
import { toDate } from './utils/format.js';
import { hydrateIcons, toast } from './utils/dom.js';
import { captureFormSnapshot, restoreFormSnapshot } from './utils/formSnapshot.js';
import { initPwaInstall, onPwaStateChange } from './utils/pwaInstall.js';
import { renderLoginView } from './ui/loginView.js';
import { renderShell } from './ui/shell.js';
import { isTechAuthModalOpen, openTechnicianSelectorModal, shouldAutoOpenTechSelector } from './ui/techSelectorModal.js';
import { renderAlertsView } from './ui/views/alertsView.js';
import { renderCatalogView } from './ui/views/catalogView.js';
import { renderDashboardView } from './ui/views/dashboardView.js';
import { renderMovementsView } from './ui/views/movementsView.js';
import { renderPhysicalAuditView } from './ui/views/physicalAuditView.js';
import { renderReplenishmentsView } from './ui/views/replenishmentsView.js';
import { renderReportsView } from './ui/views/reportsView.js';
import { renderSettingsView } from './ui/views/settingsView.js';
import { renderStockView } from './ui/views/stockView.js';
import { renderTechniciansView } from './ui/views/techniciansView.js';
import { renderWardListsView } from './ui/views/wardListsView.js';
import { renderWardShiftHubView } from './ui/views/wardShiftHubView.js';
import { renderWardsView } from './ui/views/wardsView.js';

const appRoot = document.getElementById('app');
const urlParams = new URLSearchParams(window.location.search);
const isEmbedMode = urlParams.get('embed') === '1';
const initialEmbedRoute = urlParams.get('route') || '';
let appliedInitialEmbedRoute = false;
let lastNotifiedRoute = '';

if (isEmbedMode) {
  document.body.classList.add('ads-embed');
  window.addEventListener('message', (ev) => {
    if (ev.data?.type === 'VFAS_SET_ROUTE' && typeof ev.data.route === 'string') {
      lastNotifiedRoute = ev.data.route;
      setState({ route: ev.data.route });
    }
  });
}

function renderRouteView(container, routeId) {
  switch (routeId) {
    case 'dashboard':
      return renderDashboardView(container);
    case 'wards':
      return renderWardsView(container);
    case 'catalog':
      return renderCatalogView(container);
    case 'ward_lists':
      return renderWardListsView(container);
    case 'stock_general':
      return renderStockView(container, 'general');
    case 'technicians':
      return renderTechniciansView(container);
    case 'ward_hub':
      return renderWardShiftHubView(container);
    case 'physical_audit':
      return renderPhysicalAuditView(container);
    case 'movements':
      return renderMovementsView(container);
    case 'alerts':
      return renderAlertsView(container);
    case 'replenishments':
      return renderReplenishmentsView(container);
    case 'reports':
      return renderReportsView(container);
    case 'settings':
      return renderSettingsView(container);
    default:
      return renderDashboardView(container);
  }
}

function renderApp() {
  const s = getState();
  if (!s.authReady) return;

  if (!s.user || !s.profile) {
    if (isEmbedMode) {
      appRoot.innerHTML = `
        <div class="boot-screen">
          <div class="boot-card">
            <div class="boot-title">VFAS CONTROL</div>
            <div class="boot-subtitle">Validando sessão integrada do ADS CONTROL...</div>
          </div>
        </div>
      `;
      return;
    }
    renderLoginView(appRoot);
    return;
  }

  if (isEmbedMode && initialEmbedRoute && !appliedInitialEmbedRoute) {
    appliedInitialEmbedRoute = true;
    if (s.route !== initialEmbedRoute) {
      setState({ route: initialEmbedRoute });
      return;
    }
  }

  if (isEmbedMode && s.route && s.route !== lastNotifiedRoute) {
    lastNotifiedRoute = s.route;
    try {
      window.parent.postMessage({ type: 'VFAS_ROUTE_CHANGED', route: s.route }, '*');
    } catch {}
  }

  const formSnap = captureFormSnapshot(appRoot);
  renderShell(appRoot, renderRouteView);
  hydrateIcons(appRoot);
  const modalOpen = Boolean(document.querySelector('#modal-root .modal-backdrop'));
  restoreFormSnapshot(appRoot, formSnap, { modalOpen });

  if (shouldAutoOpenTechSelector(s) && !isTechAuthModalOpen()) {
    openTechnicianSelectorModal({ wardId: s.profile.wardId, isPostLogin: true });
  }
}

subscribeStore(renderApp);
onPwaStateChange(() => renderApp());
initPwaInstall();
initAuthObserver();

// Controle de inatividade para exigir nova autenticação por PIN nas enfermarias
['click', 'keydown', 'touchstart'].forEach((evt) => {
  window.addEventListener(evt, touchActivity, { passive: true });
});

setInterval(() => {
  const s = getState();
  if (s.profile?.role === 'ward' && s.activeTechnician) {
    const timeoutMs = Math.max(1, Number(s.settings?.inactivityTimeoutMinutes || 5)) * 60000;
    if (Date.now() - s.lastActivityAt > timeoutMs) {
      setState({ activeTechnician: null });
      toast('Sessão da técnica bloqueada por inatividade. Digite seu PIN novamente.', 'warning');
    }
  }
}, 15000);

// Backup automático diário quando ADM MASTER está conectado
let autoBackupAttempted = false;
setInterval(async () => {
  const s = getState();
  if (autoBackupAttempted || s.profile?.role !== 'adm_master' || s.wards.length === 0) return;
  const last = toDate(s.settings?.lastBackupAt);
  const hoursSince = last ? (Date.now() - last.getTime()) / 3600000 : 999;
  if (hoursSince >= 24) {
    autoBackupAttempted = true;
    try {
      await createSystemBackupSnapshot({ automatic: true });
    } catch {
      autoBackupAttempted = false;
    }
  }
}, 45000);
