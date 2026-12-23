import { logoutSession } from '../firebase/auth.js';
import { isProductIssueAlert } from '../services/alertService.js';
import { isReplenishmentOpenStatus } from '../services/domain.js';
import { getAllPhysicalAuditsFlat, getState, setState } from '../state/store.js';
import { esc, initials } from '../utils/format.js';
import { closeModal, hydrateIcons, openModal, toast } from '../utils/dom.js';
import { isAppStandalone, promptInstallApp } from '../utils/pwaInstall.js';
import { openTechnicianSelectorModal } from './techSelectorModal.js';

export const ADM_MENU = [
  { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', section: 'Visão Geral' },
  { id: 'wards', label: 'Enfermarias', icon: 'building-2', section: 'Visão Geral' },
  { id: 'catalog', label: 'Catálogo de produtos', icon: 'package', section: 'Estoque & Catálogo' },
  { id: 'ward_lists', label: 'Listas por enfermaria', icon: 'clipboard-list', section: 'Estoque & Catálogo' },
  { id: 'stock_general', label: 'Estoque geral', icon: 'boxes', section: 'Estoque & Catálogo' },
  { id: 'physical_audit', label: 'Conferência Física', icon: 'clipboard-check', section: 'Estoque & Catálogo' },
  { id: 'technicians', label: 'Técnicas de enfermagem', icon: 'users', section: 'Operações & Equipe' },
  { id: 'movements', label: 'Movimentações', icon: 'arrow-left-right', section: 'Operações & Equipe' },
  { id: 'alerts', label: 'Alertas', icon: 'bell-ring', section: 'Operações & Equipe' },
  { id: 'replenishments', label: 'Solicitações', icon: 'truck', section: 'Operações & Equipe' },
  { id: 'reports', label: 'Relatórios', icon: 'bar-chart-3', section: 'Gestão' },
  { id: 'settings', label: 'Configurações', icon: 'settings', section: 'Gestão' }
];

export const WARD_MENU = [
  { id: 'ward_hub', label: 'Plantão & Consumo', icon: 'stethoscope' },
  { id: 'stock_general', label: 'Estoque da Enfermaria', icon: 'boxes' },
  { id: 'ward_lists', label: 'Lista de Produtos', icon: 'clipboard-list' },
  { id: 'physical_audit', label: 'Conferência Física', icon: 'clipboard-check' },
  { id: 'movements', label: 'Movimentações', icon: 'arrow-left-right' },
  { id: 'alerts', label: 'Alertas', icon: 'bell-ring' },
  { id: 'replenishments', label: 'Solicitações', icon: 'truck' },
  { id: 'reports', label: 'Relatórios', icon: 'bar-chart-3' },
  { id: 'settings', label: 'Segurança / Senha', icon: 'lock' }
];

export const WARD_MOBILE_PRIMARY_TABS = [
  { id: 'ward_hub', label: 'Plantão', icon: 'stethoscope' },
  { id: 'stock_general', label: 'Estoque', icon: 'boxes' },
  { id: 'physical_audit', label: 'Conferir', icon: 'clipboard-check' },
  { id: 'movements', label: 'Histórico', icon: 'arrow-left-right' }
];

export const WARD_MOBILE_MORE_ITEMS = [
  { id: 'alerts', label: 'Alertas', icon: 'bell-ring', desc: 'Produtos em falta ou fora da validade' },
  { id: 'replenishments', label: 'Solicitações', icon: 'truck', desc: 'Pedir reposição ao ADM' },
  { id: 'ward_lists', label: 'Lista de Produtos', icon: 'clipboard-list', desc: 'Itens ativos na unidade' },
  { id: 'reports', label: 'Relatórios', icon: 'bar-chart-3', desc: 'Consumo e exportação PDF/Excel' },
  { id: 'settings', label: 'Segurança / Senha', icon: 'lock', desc: 'Alterar senha do setor' }
];

function openWardMoreSheet({ ward, activeRoute, unackAlertsCount, pendingReqCount, activeTechnician, onSwitchTech }) {
  const unitTitle = ward?.code || ward?.name || 'Menu da Enfermaria';
  openModal({
    title: unitTitle,
    size: 'sm',
    bodyHtml: `
      <div class="stack-md">
        <div class="row-between" style="padding:10px 12px;background:var(--color-surface-subtle);border:1px solid var(--color-border);border-radius:var(--radius-md)">
          <div style="min-width:0">
            <div style="font-size:11px;color:var(--color-text-muted)">Profissional no plantão</div>
            <div style="font-weight:700;font-size:13.5px;color:var(--color-navy-deep);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              ${esc(activeTechnician ? activeTechnician.fullName : 'Nenhuma técnica autenticada')}
            </div>
          </div>
          <button type="button" class="btn btn-teal btn-sm" id="sheet-switch-tech">
            <i data-lucide="user-round-cog"></i>
            <span>${activeTechnician ? 'Trocar' : 'Entrar PIN'}</span>
          </button>
        </div>

        <div class="mobile-more-grid">
          ${WARD_MOBILE_MORE_ITEMS.map((item) => {
      const count =
        item.id === 'alerts'
          ? unackAlertsCount
          : item.id === 'replenishments'
            ? pendingReqCount
            : 0;
      const badgeClass = item.id === 'alerts' ? 'badge-danger' : 'badge-warning';
      return `
              <button type="button" class="mobile-more-item ${activeRoute === item.id ? 'active' : ''}" data-sheet-route="${esc(item.id)}">
                <div class="mobile-more-item-head">
                  <span class="mobile-more-item-icon"><i data-lucide="${esc(item.icon)}" style="width:16px;height:16px"></i></span>
                  ${count > 0 ? `<span class="badge ${badgeClass}">${count}</span>` : ''}
                </div>
                <div class="mobile-more-item-title">${esc(item.label)}</div>
                <div class="mobile-more-item-desc">${esc(item.desc)}</div>
              </button>
            `;
    }).join('')}
        </div>

        ${!isAppStandalone()
        ? `
          <button type="button" class="btn btn-secondary" id="sheet-install-app" style="width:100%;justify-content:center">
            <i data-lucide="download"></i>
            <span>Baixar App no Celular</span>
          </button>
        `
        : ''
      }
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-danger" id="sheet-logout-btn">
        <i data-lucide="log-out"></i>
        <span>Encerrar Sessão</span>
      </button>
      <button type="button" class="btn btn-secondary" data-modal-close>Fechar</button>
    `,
    onMount: (dlg) => {
      dlg.querySelectorAll('[data-sheet-route]').forEach((btn) => {
        btn.addEventListener('click', () => {
          closeModal();
          setState({ route: btn.dataset.sheetRoute });
        });
      });

      dlg.querySelector('#sheet-switch-tech')?.addEventListener('click', () => {
        onSwitchTech();
      });

      dlg.querySelector('#sheet-install-app')?.addEventListener('click', async () => {
        closeModal();
        await promptInstallApp();
      });

      dlg.querySelector('#sheet-logout-btn')?.addEventListener('click', async () => {
        closeModal();
        await logoutSession();
        toast('Sessão encerrada com segurança.', 'info');
      });
    }
  });
}

export function renderShell(root, renderActiveView) {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';
  const menu = isAdm ? ADM_MENU : WARD_MENU;
  const activeMenu = menu.find((m) => m.id === s.route) || menu[0];

  const unackAlertsCount = s.alerts.filter((a) => !a.acknowledged && isProductIssueAlert(a)).length;
  const pendingReqCount = s.replenishments.filter((r) => isReplenishmentOpenStatus(r.status)).length;
  const pendingAuditCount = isAdm
    ? getAllPhysicalAuditsFlat(s).filter((a) => a.status === 'pending_review').length
    : (s.physicalAuditsByWard[s.profile?.wardId] || []).filter((a) => a.status === 'pending_review').length;
  const ward = !isAdm ? s.wards.find((w) => w.id === s.profile.wardId) : null;

  const techPillHtml = !isAdm
    ? s.activeTechnician
      ? `
        <button type="button" class="tech-active-pill" id="btn-tech-pill-switch" title="Toque para trocar a técnica responsável" style="cursor:pointer">
          ${s.activeTechnician.photoDataUrl
        ? `<img src="${esc(s.activeTechnician.photoDataUrl)}" class="tech-pill-avatar" alt="" />`
        : `<span class="tech-pill-avatar">${esc(initials(s.activeTechnician.fullName))}</span>`
      }
          <span>${esc(s.activeTechnician.fullName)}</span>
          <i data-lucide="chevron-down" style="width:13px;height:13px;opacity:0.7"></i>
        </button>
        <button type="button" class="btn btn-secondary btn-sm desktop-only-switch" id="btn-switch-tech">
          <i data-lucide="user-round-cog"></i>
          <span>Trocar Responsável</span>
        </button>
      `
      : `
        <button type="button" class="tech-active-pill unidentified" id="btn-identify-tech" style="cursor:pointer">
          <i data-lucide="key-round" style="width:14px;height:14px"></i>
          <span>Identificar (PIN)</span>
        </button>
      `
    : '';

  const isMoreRouteActive = WARD_MOBILE_MORE_ITEMS.some((item) => item.id === activeMenu.id);
  const moreBadgeTotal = unackAlertsCount + pendingReqCount;
  const showInstallBtn = !isAppStandalone();
  let lastSection = '';

  root.innerHTML = `
    <div class="app-shell ${isAdm ? 'app-adm-mode' : 'app-ward-mode'}">
      <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
      <aside class="sidebar" id="app-sidebar">
        <div class="sidebar-brand">
          <img src="/vfas-logo.jpg" alt="VFAS CONTROL" class="brand-logo-img" />
          <div class="brand-text-group">
            <div class="brand-name">${esc(s.settings?.institutionName || 'VFAS CONTROL')}</div>
            <div class="brand-sub">Vital Family • Saúde</div>
          </div>
        </div>

        <div class="sidebar-role-strip">
          <div class="sidebar-role-label">${isAdm ? 'Nível Administrativo' : 'Setor Conectado'}</div>
          <div class="sidebar-role-value">
            <i data-lucide="${isAdm ? 'shield-check' : 'building-2'}" style="width:14px;height:14px;color:#5EC2D6"></i>
            <span>${esc(isAdm ? 'ADM MASTER' : ward?.name || s.profile?.displayName || 'Enfermaria')}</span>
          </div>
        </div>

        <nav class="sidebar-nav" aria-label="Navegação principal">
          ${menu
      .map((item) => {
        let sectionHtml = '';
        if (isAdm && item.section && item.section !== lastSection) {
          lastSection = item.section;
          sectionHtml = `<div class="nav-section-label">${esc(item.section)}</div>`;
        }
        let badge = '';
        if (item.id === 'alerts' && unackAlertsCount > 0) {
          badge = `<span class="nav-badge danger">${unackAlertsCount}</span>`;
        } else if (item.id === 'replenishments' && pendingReqCount > 0) {
          badge = `<span class="nav-badge warning">${pendingReqCount}</span>`;
        } else if (item.id === 'physical_audit' && pendingAuditCount > 0) {
          badge = `<span class="nav-badge warning">${pendingAuditCount}</span>`;
        }
        return `
                ${sectionHtml}
                <button type="button" class="nav-item ${item.id === activeMenu.id ? 'active' : ''}" data-route="${item.id}">
                  <i data-lucide="${item.icon}"></i>
                  <span>${esc(item.label)}</span>
                  ${badge}
                </button>
              `;
      })
      .join('')}
        </nav>

        <div class="sidebar-footer">
          ${showInstallBtn
      ? `
              <button type="button" class="btn btn-install-sidebar btn-sm" data-install-app title="Baixar VFAS CONTROL na área de trabalho">
                <i data-lucide="download"></i>
                <span>Baixar App (Desktop)</span>
              </button>
            `
      : ''
    }
          <button type="button" class="btn btn-ghost-light btn-sm" id="btn-logout" style="width:100%;justify-content:flex-start">
            <i data-lucide="log-out"></i>
            <span>Encerrar Sessão</span>
          </button>
        </div>
      </aside>

      <div class="main-wrapper">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="mobile-menu-btn" id="btn-mobile-menu" aria-label="Abrir menu">
              <i data-lucide="menu"></i>
            </button>
            <div class="topbar-title-group">
              <div class="topbar-page-title">${esc(isAdm ? activeMenu.label : ward?.code || activeMenu.label)}</div>
              <div class="topbar-breadcrumb">
                ${esc(isAdm ? `${s.settings?.institutionName || 'VFAS CONTROL'} — Gestão de 7 Enfermarias` : `${activeMenu.label}${ward?.name ? ` • ${ward.name}` : ''}`)}
              </div>
            </div>
          </div>

          <div class="topbar-right">
            ${techPillHtml}
            ${showInstallBtn
      ? `
                <button type="button" class="btn btn-install-top btn-sm" data-install-app title="Baixar VFAS CONTROL como aplicativo">
                  <i data-lucide="download"></i>
                  <span class="install-top-label">Baixar App</span>
                </button>
              `
      : ''
    }
            <div class="realtime-pill" title="Sincronização em tempo real com Firebase Cloud Firestore">
              <span class="realtime-dot"></span>
              <span class="rt-label">${s.realtimeConnected ? 'Tempo real ativo' : 'Sincronizando...'}</span>
            </div>
          </div>
        </header>

        <main class="content-body" id="view-container"></main>
      </div>

      ${!isAdm
      ? `
        <nav class="mobile-quick-bar" aria-label="Menu principal do aplicativo da enfermaria">
          ${WARD_MOBILE_PRIMARY_TABS.map((tab) => {
        const tabBadge =
          tab.id === 'physical_audit' && pendingAuditCount > 0
            ? `<span class="mobile-tab-badge warning">${pendingAuditCount}</span>`
            : '';
        return `
              <button type="button" class="mobile-quick-btn ${activeMenu.id === tab.id ? 'primary' : ''}" data-route="${esc(tab.id)}">
                ${tabBadge}
                <i data-lucide="${esc(tab.icon)}"></i>
                <span>${esc(tab.label)}</span>
              </button>
            `;
      }).join('')}
          <button type="button" class="mobile-quick-btn ${isMoreRouteActive ? 'primary' : ''}" id="btn-mobile-more">
            ${moreBadgeTotal > 0 ? `<span class="mobile-tab-badge">${moreBadgeTotal}</span>` : ''}
            <i data-lucide="layout-grid"></i>
            <span>Mais</span>
          </button>
        </nav>
      `
      : ''
    }
    </div>
  `;

  const sidebar = root.querySelector('#app-sidebar');
  const backdrop = root.querySelector('#sidebar-backdrop');
  const closeDrawer = () => {
    sidebar.classList.remove('open');
    backdrop.classList.remove('open');
  };

  root.querySelector('#btn-mobile-menu')?.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    backdrop.classList.toggle('open');
  });
  backdrop?.addEventListener('click', closeDrawer);

  root.querySelectorAll('[data-route]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeDrawer();
      setState({ route: btn.dataset.route });
    });
  });

  const triggerTechSelector = ({ disconnectCurrent = false } = {}) => {
    const wardId = s.profile?.wardId;
    if (disconnectCurrent && s.activeTechnician) {
      setState({ activeTechnician: null, techPromptDismissed: false });
      toast('Responsável desconectada. Selecione a próxima técnica e digite o PIN.', 'info');
    }
    if (wardId) {
      openTechnicianSelectorModal({ wardId });
    } else {
      setState({ route: 'ward_hub' });
    }
  };

  root.querySelector('#btn-switch-tech')?.addEventListener('click', () => triggerTechSelector({ disconnectCurrent: true }));
  root.querySelector('#btn-tech-pill-switch')?.addEventListener('click', () => triggerTechSelector({ disconnectCurrent: true }));
  root.querySelector('#btn-identify-tech')?.addEventListener('click', () => triggerTechSelector({ disconnectCurrent: false }));

  root.querySelector('#btn-mobile-more')?.addEventListener('click', () => {
    openWardMoreSheet({
      ward,
      activeRoute: activeMenu.id,
      unackAlertsCount,
      pendingReqCount,
      activeTechnician: s.activeTechnician,
      onSwitchTech: () => triggerTechSelector({ disconnectCurrent: Boolean(s.activeTechnician) })
    });
  });

  root.querySelectorAll('[data-install-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeDrawer();
      promptInstallApp();
    });
  });

  root.querySelector('#btn-logout')?.addEventListener('click', async () => {
    await logoutSession();
    toast('Sessão encerrada com segurança.', 'info');
  });

  const viewContainer = root.querySelector('#view-container');
  renderActiveView(viewContainer, activeMenu.id);
  hydrateIcons(root);
}

