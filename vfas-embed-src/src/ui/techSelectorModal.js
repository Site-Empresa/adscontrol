import { WARDS_SEED } from '../services/domain.js';
import { getState, setState, subscribeStore } from '../state/store.js';
import { esc, initials } from '../utils/format.js';
import { closeModal, hydrateIcons, openModal } from '../utils/dom.js';
import { openTechnicianPinModal } from './pinModal.js';

export function getAuthorizedActiveTechnicians(state, wardId) {
  const list = Array.isArray(state?.technicians) ? state.technicians : [];
  const isExtra = (t) => t?.id === 'tech-extra' || String(t?.fullName || '').trim().toUpperCase() === 'EXTRA';
  return list
    .filter((t) => {
      if (!t || !t.active) return false;
      if (!wardId) return true;
      return !Array.isArray(t.authorizedWards) || t.authorizedWards.includes(wardId);
    })
    .slice()
    .sort((a, b) => {
      const aExtra = isExtra(a);
      const bExtra = isExtra(b);
      if (aExtra !== bExtra) return aExtra ? 1 : -1;
      return String(a.fullName || '').localeCompare(String(b.fullName || ''), 'pt-BR');
    });
}

export function shouldAutoOpenTechSelector(state) {
  if (!state?.authReady || state?.profile?.role !== 'ward' || !state?.profile?.wardId) return false;
  if (!state.techniciansLoaded) return false;
  if (state.activeTechnician) return false;
  if (state.techPromptDismissed) return false;
  return true;
}

export function isTechAuthModalOpen() {
  return Boolean(document.querySelector('#tech-selector-modal, #pin-keypad'));
}

export function renderTechSelectionCards(techs = [], activeTechId = null, dataAttr = 'data-auth-tech') {
  if (!techs.length) return '';
  return `
    <div class="tech-grid">
      ${techs
      .map((t) => {
        const isCurrent = Boolean(activeTechId && activeTechId === t.id);
        const avatar = t.photoDataUrl
          ? `<img src="${esc(t.photoDataUrl)}" class="tech-avatar" alt="${esc(t.fullName)}" />`
          : `<div class="tech-avatar">${esc(initials(t.fullName))}</div>`;
        return `
            <button type="button" class="tech-card ${isCurrent ? 'active-session' : ''}" ${dataAttr}="${esc(t.id)}">
              ${avatar}
              <div class="tech-info">
                <div class="tech-name">${esc(t.fullName)}</div>
                <div class="tech-reg">${esc(t.professionalId || 'Técnica de Enfermagem')}</div>
                <div style="margin-top:4px">
                  ${isCurrent
            ? '<span class="badge badge-success">Autenticada</span>'
            : '<span class="badge badge-teal"><i data-lucide="key-round" style="width:11px;height:11px"></i> Digitar PIN</span>'}
                </div>
              </div>
            </button>
          `;
      })
      .join('')}
    </div>
  `;
}

export function openTechnicianSelectorModal({ wardId, isPostLogin = false, onAuthenticated = null } = {}) {
  const readWardAndTechs = (s = getState()) => {
    const ward = s.wards.find((w) => w.id === wardId) || WARDS_SEED.find((w) => w.id === wardId);
    const techs = getAuthorizedActiveTechnicians(s, wardId);
    return { ward, techs, loaded: Boolean(s.techniciansLoaded), activeId: s.activeTechnician?.id || null };
  };

  let snap = readWardAndTechs();
  let navigatingToPin = false;

  const renderBody = (dlg, currentSnap) => {
    const bodyRoot = dlg.querySelector('#tech-selector-modal');
    if (!bodyRoot) return;

    const unitLabel = currentSnap.ward
      ? `${currentSnap.ward.code}${currentSnap.ward.identification ? ` • ${currentSnap.ward.identification}` : ''}`
      : 'Unidade Setorial';

    let contentHtml = '';
    if (!currentSnap.loaded && currentSnap.techs.length === 0) {
      contentHtml = `
        <div class="empty-state">
          <div class="empty-state-title">Carregando equipe de enfermagem...</div>
          <div class="empty-state-desc">Sincronizando técnicas autorizadas para esta unidade.</div>
        </div>
      `;
    } else if (currentSnap.techs.length === 0) {
      contentHtml = `
        <div class="empty-state">
          <i data-lucide="users"></i>
          <div class="empty-state-title">Nenhuma técnica vinculada a esta unidade</div>
          <div class="empty-state-desc">Solicite ao ADM MASTER o cadastro e vínculo das profissionais em Técnicas de enfermagem.</div>
        </div>
      `;
    } else {
      contentHtml = renderTechSelectionCards(currentSnap.techs, currentSnap.activeId, 'data-modal-select-tech');
    }

    bodyRoot.innerHTML = `
      <div class="banner banner-info" style="margin-bottom:14px">
        <div>
          <strong>${esc(unitLabel)}</strong>
          <div style="font-size:12.5px;margin-top:2px">
            Toque no ícone/perfil da técnica que está assumindo o plantão e digite o PIN individual de 4 dígitos.
          </div>
        </div>
      </div>
      ${contentHtml}
    `;
    hydrateIcons(bodyRoot);

    bodyRoot.querySelectorAll('[data-modal-select-tech]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tech = currentSnap.techs.find((t) => t.id === btn.dataset.modalSelectTech);
        if (!tech) return;
        navigatingToPin = true;
        openTechnicianPinModal(tech, wardId, onAuthenticated, {
          onBack: () => openTechnicianSelectorModal({ wardId, isPostLogin, onAuthenticated })
        });
      });
    });
  };

  openModal({
    title: 'Quem está assumindo o plantão?',
    size: 'lg',
    bodyHtml: `<div id="tech-selector-modal"></div>`,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="tech-selector-dismiss">
        ${isPostLogin ? 'Apenas visualizar (sem identificar)' : 'Fechar'}
      </button>
    `,
    onMount: (dlg) => {
      renderBody(dlg, snap);

      dlg.querySelector('#tech-selector-dismiss')?.addEventListener('click', () => {
        setState({ techPromptDismissed: true });
        closeModal();
      });

      const unsub = subscribeStore((nextState) => {
        if (!dlg.isConnected) return;
        const nextSnap = readWardAndTechs(nextState);
        const changed =
          nextSnap.loaded !== snap.loaded ||
          nextSnap.ward !== snap.ward ||
          nextSnap.activeId !== snap.activeId ||
          nextSnap.techs.length !== snap.techs.length ||
          nextSnap.techs.some((t, i) => t !== snap.techs[i]);

        if (!changed) return;
        snap = nextSnap;
        renderBody(dlg, snap);
      });

      return () => {
        unsub();
        const st = getState();
        if (!navigatingToPin && st.profile?.role === 'ward' && !st.activeTechnician && !st.techPromptDismissed) {
          setState({ techPromptDismissed: true });
        }
      };
    }
  });
}
