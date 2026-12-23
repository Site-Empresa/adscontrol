import {
  createTechnician,
  resetTechnicianPin,
  toggleTechnicianStatus,
  updateTechnician
} from '../../services/technicianService.js';
import { getAllMovementsFlat, getAllShiftsFlat, getState } from '../../state/store.js';
import { esc, formatDateTime, formatNum, initials, normalizeStr, toDate } from '../../utils/format.js';
import { closeModal, compressAvatarImage, hydrateIcons, openModal, toast, withLock } from '../../utils/dom.js';

let techSearch = '';
let showInactiveTechs = false;

export function renderTechniciansView(container) {
  const s = getState();
  const wardMap = new Map(s.wards.map((w) => [w.id, w.code || w.name]));
  const inactiveCount = s.technicians.filter((t) => !t.active).length;
  const filtered = s.technicians.filter((t) => {
    if (!showInactiveTechs && !t.active) return false;
    if (!techSearch) return true;
    const n = normalizeStr(techSearch);
    return normalizeStr(t.fullName).includes(n) || normalizeStr(t.professionalId).includes(n);
  });

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>Técnicas de Enfermagem (Cadastro Ilimitado)</h2>
          <p>Gerencie profissionais sem limite de quantidade, fotos de identificação, enfermarias autorizadas e PIN individual com hash.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="btn-new-tech">
            <i data-lucide="user-plus"></i>
            <span>Cadastrar Técnica</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-filters">
              <div class="search-input-wrap">
                <i data-lucide="search"></i>
                <input id="tech-search" class="input input-sm" placeholder="Buscar por nome ou registro profissional..." value="${esc(techSearch)}" />
              </div>
              ${inactiveCount > 0
      ? `
                <label class="checkbox-row" style="font-size:12.5px">
                  <input type="checkbox" id="toggle-inactive-techs" ${showInactiveTechs ? 'checked' : ''} />
                  <span>Exibir inativas (${inactiveCount})</span>
                </label>
              `
      : ''
    }
            </div>
            <span class="badge badge-navy">${filtered.length} profissional(is) cadastrada(s)</span>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Profissional</th>
                  <th>Identificação</th>
                  <th>Enfermarias Autorizadas</th>
                  <th>Segurança PIN</th>
                  <th>Status</th>
                  <th class="actions">Ações</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0
      ? '<tr><td colspan="6" class="text-muted" style="text-align:center;padding:28px">Nenhuma técnica cadastrada ainda.</td></tr>'
      : filtered
        .map((t) => {
          const lockedUntil = toDate(t.lockedUntil);
          const isLocked = lockedUntil && lockedUntil.getTime() > Date.now();
          const avatar = t.photoDataUrl
            ? `<img src="${esc(t.photoDataUrl)}" class="tech-avatar" style="width:36px;height:36px" alt="" />`
            : `<div class="tech-avatar" style="width:36px;height:36px;font-size:12px">${esc(initials(t.fullName))}</div>`;
          return `
                            <tr class="${t.active ? '' : 'table-row-muted'}">
                              <td>
                                <div class="row-gap">
                                  ${avatar}
                                  <strong>${esc(t.fullName)}</strong>
                                </div>
                              </td>
                              <td>${esc(t.professionalId || '—')}</td>
                              <td>
                                <div class="row-gap">
                                  ${(t.authorizedWards || []).map((wid) => `<span class="badge badge-navy">${esc(wardMap.get(wid) || wid)}</span>`).join('')}
                                </div>
                              </td>
                              <td>
                                ${isLocked
              ? '<span class="badge badge-danger">Bloqueado temp.</span>'
              : '<span class="badge badge-teal">PIN Protegido (Hash)</span>'
            }
                              </td>
                              <td><span class="badge ${t.active ? 'badge-success' : 'badge-danger'}">${t.active ? 'Ativa' : 'Inativa'}</span></td>
                              <td class="actions">
                                <button type="button" class="btn btn-secondary btn-sm" data-tech-history="${esc(t.id)}" title="Histórico, movimentações e plantões">
                                  <i data-lucide="history"></i>
                                </button>
                                <button type="button" class="btn btn-secondary btn-sm" data-tech-edit="${esc(t.id)}" title="Editar / Foto">
                                  <i data-lucide="pencil"></i>
                                </button>
                                <button type="button" class="btn btn-secondary btn-sm" data-tech-pin="${esc(t.id)}" title="Redefinir PIN">
                                  <i data-lucide="key-round"></i>
                                </button>
                                <button type="button" class="btn btn-secondary btn-sm" data-tech-toggle="${esc(t.id)}" title="${t.active ? 'Desativar' : 'Reativar'}">
                                  <i data-lucide="${t.active ? 'user-x' : 'user-check'}"></i>
                                </button>
                              </td>
                            </tr>
                          `;
        })
        .join('')
    }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#tech-search')?.addEventListener('input', (e) => {
    techSearch = e.target.value;
    renderTechniciansView(container);
    const inp = container.querySelector('#tech-search');
    inp.focus();
    inp.setSelectionRange(techSearch.length, techSearch.length);
  });

  container.querySelector('#toggle-inactive-techs')?.addEventListener('change', (e) => {
    showInactiveTechs = e.target.checked;
    renderTechniciansView(container);
  });

  container.querySelector('#btn-new-tech')?.addEventListener('click', () => openTechnicianFormModal(null));
  container.querySelectorAll('[data-tech-edit]').forEach((b) => {
    b.addEventListener('click', () => openTechnicianFormModal(b.dataset.techEdit));
  });
  container.querySelectorAll('[data-tech-pin]').forEach((b) => {
    b.addEventListener('click', () => openResetPinModal(b.dataset.techPin));
  });
  container.querySelectorAll('[data-tech-history]').forEach((b) => {
    b.addEventListener('click', () => openTechnicianHistoryModal(b.dataset.techHistory));
  });
  container.querySelectorAll('[data-tech-toggle]').forEach((b) => {
    b.addEventListener('click', async () => {
      const t = s.technicians.find((x) => x.id === b.dataset.techToggle);
      if (!t) return;
      await withLock(`toggle-tech-${t.id}`, b, async () => {
        try {
          await toggleTechnicianStatus(t.id, !t.active);
          toast(`${t.fullName} ${!t.active ? 'reativada' : 'desativada'}.`, 'success');
        } catch (err) {
          toast(err.message, 'danger');
        }
      });
    });
  });
}

function openTechnicianFormModal(techId) {
  const s = getState();
  const tech = techId ? s.technicians.find((t) => t.id === techId) : null;
  let currentPhotoDataUrl = tech?.photoDataUrl || '';

  openModal({
    title: tech ? `Editar Profissional — ${tech.fullName}` : 'Cadastrar Nova Técnica de Enfermagem',
    bodyHtml: `
      <form id="tech-form" class="stack-md">
        <div class="row-gap" style="align-items:center">
          <div id="tech-photo-preview">
            ${currentPhotoDataUrl
        ? `<img src="${esc(currentPhotoDataUrl)}" class="tech-avatar tech-avatar-lg" alt="" />`
        : `<div class="tech-avatar tech-avatar-lg">${esc(initials(tech?.fullName || 'TE'))}</div>`
      }
          </div>
          <div class="field" style="flex:1">
            <label class="field-label">Foto de Perfil</label>
            <input type="file" id="tech-photo-input" accept="image/*" class="input" style="padding-top:6px" />
            <span class="field-hint">A imagem é ajustada automaticamente para exibição no plantão.</span>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Nome Completo *</label>
            <input class="input" name="fullName" required value="${esc(tech?.fullName || '')}" />
          </div>
          <div class="field">
            <label class="field-label">Identificação Profissional (COREN / Matrícula)</label>
            <input class="input" name="professionalId" value="${esc(tech?.professionalId || '')}" placeholder="Ex: COREN-SP 482910" />
          </div>
        </div>

        <div class="field">
          <label class="field-label">Enfermarias Autorizadas * (pode vincular a mais de uma)</label>
          <div class="multi-check-grid">
            ${s.wards
        .map((w) => {
          const checked = tech ? (tech.authorizedWards || []).includes(w.id) : w.id === 'enf-01';
          const shortName = w.name.replace(/^Enfermaria \d+\s*-?\s*/i, '') || w.name;
          const label = normalizeStr(w.code) === normalizeStr(shortName) ? w.code : `${w.code} — ${shortName}`;
          return `
                  <label class="checkbox-row">
                    <input type="checkbox" name="authorizedWards" value="${esc(w.id)}" ${checked ? 'checked' : ''} />
                    <span>${esc(label)}</span>
                  </label>
                `;
        })
        .join('')}
          </div>
        </div>

        ${!tech
        ? `
          <div class="form-grid-2">
            <div class="field">
              <label class="field-label">PIN Individual (4 dígitos) *</label>
              <input class="input mono" type="password" inputmode="numeric" pattern="\\d{4}" maxlength="4" name="pin" required placeholder="••••" />
            </div>
            <div class="field">
              <label class="field-label">Confirmar PIN *</label>
              <input class="input mono" type="password" inputmode="numeric" pattern="\\d{4}" maxlength="4" name="confirmPin" required placeholder="••••" />
            </div>
          </div>
        `
        : ''
      }
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="save-tech-btn">${tech ? 'Salvar Alterações' : 'Cadastrar Técnica'}</button>
    `,
    onMount: (dlg) => {
      const photoInput = dlg.querySelector('#tech-photo-input');
      const preview = dlg.querySelector('#tech-photo-preview');
      photoInput.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          currentPhotoDataUrl = await compressAvatarImage(file);
          preview.innerHTML = `<img src="${esc(currentPhotoDataUrl)}" class="tech-avatar tech-avatar-lg" alt="" />`;
        } catch (err) {
          toast(err.message, 'danger');
        }
      });

      dlg.querySelector('#save-tech-btn').addEventListener('click', async (ev) => {
        const form = dlg.querySelector('#tech-form');
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        const wards = Array.from(dlg.querySelectorAll('input[name="authorizedWards"]:checked')).map((el) => el.value);

        await withLock('save-tech', ev.currentTarget, async () => {
          try {
            if (tech) {
              await updateTechnician(tech.id, {
                fullName: fd.get('fullName'),
                professionalId: fd.get('professionalId'),
                authorizedWards: wards,
                photoDataUrl: currentPhotoDataUrl,
                active: tech.active
              });
              toast('Dados da profissional atualizados.', 'success');
            } else {
              await createTechnician({
                fullName: fd.get('fullName'),
                professionalId: fd.get('professionalId'),
                authorizedWards: wards,
                pin: fd.get('pin'),
                confirmPin: fd.get('confirmPin'),
                photoDataUrl: currentPhotoDataUrl
              });
              toast('Técnica cadastrada com PIN protegido.', 'success');
            }
            closeModal();
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });

      hydrateIcons(dlg);
    }
  });
}

function openResetPinModal(techId) {
  const tech = getState().technicians.find((t) => t.id === techId);
  if (!tech) return;

  openModal({
    title: `Redefinir PIN — ${tech.fullName}`,
    size: 'sm',
    bodyHtml: `
      <form id="reset-pin-form" class="stack-md">
        <div class="field">
          <label class="field-label">Novo PIN (4 dígitos) *</label>
          <input class="input mono" type="password" inputmode="numeric" pattern="\\d{4}" maxlength="4" name="pin" required />
        </div>
        <div class="field">
          <label class="field-label">Confirmar Novo PIN *</label>
          <input class="input mono" type="password" inputmode="numeric" pattern="\\d{4}" maxlength="4" name="confirmPin" required />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="save-pin-btn">Redefinir PIN</button>
    `,
    onMount: (dlg) => {
      dlg.querySelector('#save-pin-btn').addEventListener('click', async (ev) => {
        const form = dlg.querySelector('#reset-pin-form');
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        await withLock('reset-pin', ev.currentTarget, async () => {
          try {
            await resetTechnicianPin(techId, fd.get('pin'), fd.get('confirmPin'));
            closeModal();
            toast('PIN redefinido e desbloqueado com sucesso.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}

function openTechnicianHistoryModal(techId) {
  const s = getState();
  const tech = s.technicians.find((t) => t.id === techId);
  if (!tech) return;
  const movs = getAllMovementsFlat(s).filter((m) => m.technicianId === techId).slice(0, 50);
  const shifts = getAllShiftsFlat(s).filter((sh) => sh.openedByTechId === techId || sh.closedByTechId === techId).slice(0, 20);
  const audits = s.auditLogs.filter((a) => a.technicianId === techId).slice(0, 40);

  openModal({
    title: `Histórico da Profissional — ${tech.fullName}`,
    size: 'lg',
    bodyHtml: `
      <div class="stack-md">
        <div class="grid grid-3">
          <div class="kpi-card"><div class="kpi-label">Movimentações</div><div class="kpi-value">${movs.length}</div></div>
          <div class="kpi-card"><div class="kpi-label">Plantões Participados</div><div class="kpi-value">${shifts.length}</div></div>
          <div class="kpi-card"><div class="kpi-label">Eventos Auditados</div><div class="kpi-value">${audits.length}</div></div>
        </div>
        <div class="table-wrap" style="max-height:320px;overflow:auto">
          <table class="data-table">
            <thead><tr><th>Data/Hora</th><th>Enfermaria</th><th>Tipo</th><th>Produto</th><th class="num">Qtd</th><th>Observação</th></tr></thead>
            <tbody>
              ${movs.length === 0
        ? '<tr><td colspan="6" class="text-muted" style="text-align:center">Nenhuma movimentação registrada por esta técnica.</td></tr>'
        : movs
          .map(
            (m) => `
                  <tr>
                    <td class="mono">${esc(formatDateTime(m.createdAt))}</td>
                    <td>${esc(m.wardName)}</td>
                    <td><span class="badge badge-neutral">${esc(m.type)}</span></td>
                    <td>${esc(m.productName)}</td>
                    <td class="num">${formatNum(m.quantity)} ${esc(m.unit)}</td>
                    <td style="font-size:12px">${esc(m.observation || '—')}</td>
                  </tr>`
          )
          .join('')
      }
            </tbody>
          </table>
        </div>
      </div>
    `,
    footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Fechar</button>`
  });
}

