import { authenticateTechnicianByPin } from '../services/technicianService.js';
import { setState, touchActivity } from '../state/store.js';
import { esc, initials } from '../utils/format.js';
import { closeModal, openModal, toast } from '../utils/dom.js';

export function openTechnicianPinModal(tech, wardId, onAuthenticated = null, { onBack = null } = {}) {
  let pin = '';
  let isSubmitting = false;

  const avatarHtml = tech.photoDataUrl
    ? `<img src="${esc(tech.photoDataUrl)}" alt="${esc(tech.fullName)}" class="tech-avatar tech-avatar-lg" />`
    : `<div class="tech-avatar tech-avatar-lg">${esc(initials(tech.fullName))}</div>`;

  const modalEl = openModal({
    title: 'Identificação por PIN — Plantão',
    size: 'sm',
    bodyHtml: `
      <div class="stack-md" style="text-align:center">
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
          ${avatarHtml}
          <div>
            <div style="font-weight:700;font-size:15px;color:var(--color-navy-deep)">${esc(tech.fullName)}</div>
            <div class="text-muted" style="font-size:12px">${esc(tech.professionalId || 'Técnica de Enfermagem')}</div>
          </div>
        </div>

        <p class="text-muted" style="font-size:12.5px">
          Digite seu PIN individual de 4 dígitos para liberar registros de consumo e movimentações.
        </p>

        <div class="pin-dots" id="pin-dots">
          <div class="pin-dot"></div>
          <div class="pin-dot"></div>
          <div class="pin-dot"></div>
          <div class="pin-dot"></div>
        </div>

        <div id="pin-error" class="banner banner-danger" style="display:none;text-align:left"></div>

        <div class="pin-keypad" id="pin-keypad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9]
        .map((d) => `<button type="button" class="pin-key" data-digit="${d}">${d}</button>`)
        .join('')}
          <button type="button" class="pin-key" data-action="clear" title="Limpar" style="font-size:12px">Limpar</button>
          <button type="button" class="pin-key" data-digit="0">0</button>
          <button type="button" class="pin-key" data-action="back" title="Apagar">⌫</button>
        </div>
      </div>
    `,
    footerHtml: `
      ${typeof onBack === 'function'
        ? '<button type="button" id="pin-back-btn" class="btn btn-secondary">← Outra técnica</button>'
        : '<button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>'
      }
      <button type="button" id="pin-confirm-btn" class="btn btn-primary" disabled>Confirmar PIN</button>
    `,
    onMount: (dlg) => {
      const dots = dlg.querySelectorAll('.pin-dot');
      const confirmBtn = dlg.querySelector('#pin-confirm-btn');
      const keypadBtns = dlg.querySelectorAll('#pin-keypad button');
      const errBox = dlg.querySelector('#pin-error');

      const syncDots = () => {
        dots.forEach((d, idx) => d.classList.toggle('filled', idx < pin.length));
        confirmBtn.disabled = isSubmitting || pin.length !== 4;
      };

      const setLoading = (loading) => {
        isSubmitting = loading;
        confirmBtn.textContent = loading ? 'Validando PIN...' : 'Confirmar PIN';
        keypadBtns.forEach((b) => {
          b.disabled = loading;
        });
        syncDots();
      };

      const submitPin = async () => {
        if (isSubmitting || pin.length !== 4) return;
        errBox.style.display = 'none';
        setLoading(true);
        try {
          const verifiedTech = await authenticateTechnicianByPin({
            techId: tech.id,
            pin,
            wardId
          });
          setState({
            activeTechnician: {
              id: verifiedTech.id,
              fullName: verifiedTech.fullName,
              professionalId: verifiedTech.professionalId || '',
              photoDataUrl: verifiedTech.photoDataUrl || '',
              verifiedAt: new Date().toISOString()
            },
            techPromptDismissed: true
          });
          touchActivity();
          closeModal();
          toast(`Responsável identificada: ${verifiedTech.fullName}`, 'success');
          if (typeof onAuthenticated === 'function') onAuthenticated(verifiedTech);
        } catch (err) {
          pin = '';
          errBox.textContent = err?.message || 'Não foi possível validar o PIN.';
          errBox.style.display = 'flex';
          setLoading(false);
        }
      };

      dlg.querySelectorAll('[data-digit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isSubmitting) return;
          if (pin.length < 4) {
            pin += btn.dataset.digit;
            errBox.style.display = 'none';
            syncDots();
            if (pin.length === 4) submitPin();
          }
        });
      });

      dlg.querySelector('[data-action="back"]').addEventListener('click', () => {
        if (isSubmitting) return;
        pin = pin.slice(0, -1);
        syncDots();
      });

      dlg.querySelector('[data-action="clear"]').addEventListener('click', () => {
        if (isSubmitting) return;
        pin = '';
        errBox.style.display = 'none';
        syncDots();
      });

      confirmBtn.addEventListener('click', submitPin);
      dlg.querySelector('#pin-back-btn')?.addEventListener('click', () => {
        if (isSubmitting) return;
        onBack?.();
      });

      const onKey = (e) => {
        if (!document.body.contains(dlg)) {
          document.removeEventListener('keydown', onKey);
          return;
        }
        if (isSubmitting) return;
        if (/^\d$/.test(e.key) && pin.length < 4) {
          pin += e.key;
          errBox.style.display = 'none';
          syncDots();
          if (pin.length === 4) submitPin();
        } else if (e.key === 'Backspace') {
          pin = pin.slice(0, -1);
          syncDots();
        } else if (e.key === 'Enter' && pin.length === 4) {
          submitPin();
        }
      };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }
  });

  return modalEl;
}

