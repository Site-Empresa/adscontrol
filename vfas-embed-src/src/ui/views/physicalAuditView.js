import { reviewPhysicalAudit, submitBatchPhysicalAudit, submitPhysicalAudit } from '../../services/auditService.js';
import { getAllPhysicalAuditsFlat, getState } from '../../state/store.js';
import { esc, formatDateTime, formatNum, normalizeStr } from '../../utils/format.js';
import { closeModal, hydrateIcons, openModal, toast, withLock } from '../../utils/dom.js';

let admWardFilter = 'all';
let admStatusFilter = 'all';
let admInventoryWardId = '';

export function renderPhysicalAuditView(container) {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';
  if (isAdm && !s.wards.some((w) => w.id === admInventoryWardId)) {
    admInventoryWardId = s.selectedWardIdForView || s.wards[0]?.id || 'enf-01';
  }
  const wardId = isAdm ? admInventoryWardId : s.profile.wardId;
  const wps = (s.wardProductsByWard[wardId] || [])
    .filter((p) => p.active && !p.archivedFromActiveList)
    .slice()
    .sort((a, b) => (a.productName || '').localeCompare(b.productName || '', 'pt-BR'));
  const allAudits = isAdm ? getAllPhysicalAuditsFlat(s) : s.physicalAuditsByWard[wardId] || [];
  const audits = isAdm
    ? allAudits.filter((a) => {
      if (admWardFilter !== 'all' && a.wardId !== admWardFilter) return false;
      if (admStatusFilter !== 'all' && a.status !== admStatusFilter) return false;
      return true;
    })
    : allAudits;
  const pendingCount = allAudits.filter((a) => a.status === 'pending_review').length;

  const canRenderForm = isAdm || Boolean(s.activeTechnician);

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>Conferência Física de Estoque</h2>
          <p>Compare o saldo do sistema com a contagem física na prateleira. Divergências nunca ajustam o estoque silenciosamente sem registro.</p>
        </div>
        ${isAdm
      ? `
          <div class="page-actions">
            <button type="button" class="btn btn-primary" id="btn-pa-batch-inventory">
              <i data-lucide="list-checks"></i>
              <span>Inventário em Lote (Todos os Itens)</span>
            </button>
          </div>
        `
      : ''
    }
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title"><i data-lucide="clipboard-check" style="width:16px;height:16px"></i>Registrar Contagem Física</div>
          ${isAdm ? '<span class="badge badge-navy">Acesso liberado: ADM MASTER</span>' : ''}
        </div>
        <div class="card-body">
          ${!canRenderForm
      ? '<div class="banner banner-warning">Autentique sua técnica por PIN na tela <strong>Plantão & Consumo</strong> para enviar conferências físicas.</div>'
      : `
            <form id="phys-audit-form" class="stack-md">
              ${isAdm
        ? `
                <div class="field">
                  <label class="field-label">Enfermaria do Inventário *</label>
                  <select class="select" id="pa-ward-sel" name="wardId" required>
                    ${s.wards.map((w) => `<option value="${esc(w.id)}" ${w.id === wardId ? 'selected' : ''}>${esc(w.code)} — ${esc(w.name)}</option>`).join('')}
                  </select>
                </div>
              `
        : ''
      }
              <div class="form-grid-3">
                <div class="field">
                  <label class="field-label">Produto *</label>
                  <select class="select" name="catalogProductId" id="pa-prod" required>
                    ${wps.length
        ? wps
          .map(
            (p) =>
              `<option value="${esc(p.catalogProductId)}">${esc(p.productName)} (Sistema: ${formatNum(p.totalQty)} ${esc(p.unit)} | F:${formatNum(p.closedQty)} A:${formatNum(p.openedQty)})</option>`
          )
          .join('')
        : '<option value="">Nenhum item ativo nesta enfermaria</option>'
      }
                  </select>
                </div>
                <div class="field">
                  <label class="field-label">Lote (Opcional)</label>
                  <select class="select" name="lotId" id="pa-lot">
                    <option value="">Saldo Geral do Produto</option>
                  </select>
                </div>
                <div class="field">
                  <label class="field-label">Quantidade Contada Fisicamente *</label>
                  <input class="input" type="number" step="0.01" min="0" name="physicalQty" id="pa-qty" required ${wps.length ? '' : 'disabled'} />
                </div>
              </div>

              <div id="pa-diff-preview" class="banner banner-info" style="display:none"></div>

              <div class="field">
                <label class="field-label">Justificativa (Obrigatória se houver divergência)</label>
                <textarea class="textarea" name="justification" id="pa-just" placeholder="Explique a razão da diferença encontrada entre o físico e o sistema..."></textarea>
              </div>

              ${isAdm
        ? `
                <label class="checkbox-row" style="padding:8px 12px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-surface-subtle)">
                  <input type="checkbox" name="autoApprove" id="pa-auto-approve" />
                  <span>Se houver divergência, já aprovar e ajustar o estoque automaticamente ao salvar</span>
                </label>
              `
        : ''
      }

              <div class="row-between">
                <span class="text-muted" style="font-size:12px">
                  ${isAdm
        ? 'Se a opção acima ficar desmarcada, eventuais divergências vão para análise no histórico abaixo.'
        : 'Divergências são enviadas automaticamente para análise do ADM MASTER.'
      }
                </span>
                <button type="submit" id="pa-submit-btn" class="btn btn-primary" ${wps.length ? '' : 'disabled'}>
                  <i data-lucide="send"></i>
                  <span>Registrar Conferência</span>
                </button>
              </div>
            </form>
          `
    }
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <i data-lucide="file-warning" style="width:16px;height:16px"></i>
            Histórico de Conferências e Divergências (${audits.length})
            ${pendingCount > 0 ? `<span class="badge badge-warning">${pendingCount} pendente(s)</span>` : ''}
          </div>
          ${isAdm
      ? `
            <div class="row-gap">
              <select class="select select-sm" id="pa-adm-ward-filter" style="width:auto">
                <option value="all" ${admWardFilter === 'all' ? 'selected' : ''}>Todas as enfermarias</option>
                ${s.wards.map((w) => `<option value="${esc(w.id)}" ${admWardFilter === w.id ? 'selected' : ''}>${esc(w.code)}</option>`).join('')}
              </select>
              <select class="select select-sm" id="pa-adm-status-filter" style="width:auto">
                <option value="all" ${admStatusFilter === 'all' ? 'selected' : ''}>Todos os status</option>
                <option value="pending_review" ${admStatusFilter === 'pending_review' ? 'selected' : ''}>Divergência Pendente</option>
                <option value="matched" ${admStatusFilter === 'matched' ? 'selected' : ''}>Conferido OK</option>
                <option value="approved_adjusted" ${admStatusFilter === 'approved_adjusted' ? 'selected' : ''}>Ajuste Aprovado</option>
                <option value="rejected" ${admStatusFilter === 'rejected' ? 'selected' : ''}>Recusada</option>
              </select>
            </div>
          `
      : ''}
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Data/Hora</th>
                ${isAdm ? '<th>Enfermaria</th>' : ''}
                <th>Produto / Lote</th>
                <th class="num">Sistema</th>
                <th class="num">Físico</th>
                <th class="num">Diferença</th>
                <th>Responsável</th>
                <th>Justificativa</th>
                <th>Status</th>
                ${isAdm ? '<th class="actions">Análise ADM</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${audits.length === 0
      ? `<tr><td colspan="${isAdm ? 10 : 8}" class="text-muted" style="text-align:center;padding:28px">Nenhuma conferência registrada até o momento.</td></tr>`
      : audits
        .map((a) => {
          const statusBadge =
            a.status === 'matched'
              ? '<span class="badge badge-success">Conferido OK</span>'
              : a.status === 'pending_review'
                ? '<span class="badge badge-warning">Divergência Pendente</span>'
                : a.status === 'approved_adjusted'
                  ? '<span class="badge badge-teal">Ajuste Aprovado</span>'
                  : '<span class="badge badge-danger">Recusada</span>';
          return `
                          <tr class="${a.status === 'pending_review' ? 'table-row-warning' : ''}">
                            <td class="mono">${esc(formatDateTime(a.createdAt))}</td>
                            ${isAdm ? `<td>${esc(a.wardName)}</td>` : ''}
                            <td>
                              <strong>${esc(a.productName)}</strong>
                              <div class="text-muted mono" style="font-size:11px">${esc(a.lotNumber)}</div>
                            </td>
                            <td class="num">${formatNum(a.systemQty)} ${esc(a.unit)}</td>
                            <td class="num">${formatNum(a.physicalQty)} ${esc(a.unit)}</td>
                            <td class="num"><strong class="${a.difference !== 0 ? 'text-danger' : 'text-success'}">${a.difference > 0 ? '+' : ''}${formatNum(a.difference)}</strong></td>
                            <td>${esc(a.technicianName)}</td>
                            <td style="font-size:12px;max-width:220px">${esc(a.justification || '—')}</td>
                            <td>${statusBadge}</td>
                            ${isAdm
              ? `
                              <td class="actions">
                                ${a.status === 'pending_review'
                ? `<button type="button" class="btn btn-primary btn-sm" data-review-audit="${esc(a.id)}" data-review-ward="${esc(a.wardId)}">Analisar</button>`
                : `<span class="text-muted" style="font-size:11.5px">${esc(a.reviewedBy || '—')}</span>`
              }
                              </td>
                            `
              : ''
            }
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
  `;

  const wardFormSel = container.querySelector('#pa-ward-sel');
  const prodSel = container.querySelector('#pa-prod');
  const lotSel = container.querySelector('#pa-lot');
  const qtyInp = container.querySelector('#pa-qty');
  const justInp = container.querySelector('#pa-just');
  const diffBox = container.querySelector('#pa-diff-preview');

  if (wardFormSel) {
    wardFormSel.addEventListener('change', (e) => {
      admInventoryWardId = e.target.value;
      renderPhysicalAuditView(container);
    });
  }

  container.querySelector('#btn-pa-batch-inventory')?.addEventListener('click', () => {
    openBatchInventoryModal(container, wardId);
  });

  if (prodSel && lotSel) {
    const syncLots = () => {
      const pid = prodSel.value;
      const lots = pid
        ? (s.lotsByWard[wardId] || []).filter((l) => l.catalogProductId === pid && Number(l.totalQty || 0) >= 0)
        : [];
      lotSel.innerHTML = `<option value="">Saldo Geral do Produto</option>${lots
        .map((l) => `<option value="${esc(l.id)}">Lote ${esc(l.lotNumber)} (Sistema: ${formatNum(l.totalQty)})</option>`)
        .join('')}`;
      updateDiff();
    };

    const updateDiff = () => {
      const pid = prodSel.value;
      if (!pid || qtyInp.value === '') {
        diffBox.style.display = 'none';
        return;
      }
      const lid = lotSel.value;
      const wp = wps.find((p) => p.catalogProductId === pid);
      const lot = lid ? (s.lotsByWard[wardId] || []).find((l) => l.id === lid) : null;
      const sysQty = lot ? Number(lot.totalQty || 0) : Number(wp?.totalQty || 0);
      const phys = Number(qtyInp.value);
      const diff = Math.round((phys - sysQty) * 1000) / 1000;
      diffBox.style.display = 'flex';
      if (diff === 0) {
        diffBox.className = 'banner banner-success';
        diffBox.textContent = `Estoque físico confere exatamente com o sistema (${formatNum(sysQty)} ${wp?.unit || ''}).`;
        justInp.required = false;
      } else {
        diffBox.className = 'banner banner-warning';
        diffBox.textContent = `Divergência detectada: Sistema ${formatNum(sysQty)}, Físico ${formatNum(phys)} (diferença ${diff > 0 ? '+' : ''}${formatNum(diff)}). Justificativa obrigatória.`;
        justInp.required = true;
      }
    };

    prodSel.addEventListener('change', syncLots);
    lotSel.addEventListener('change', updateDiff);
    qtyInp.addEventListener('input', updateDiff);
    syncLots();

    container.querySelector('#phys-audit-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const targetProdId = fd.get('catalogProductId');
      if (!targetProdId) {
        toast('Selecione um produto ativo para conferir.', 'warning');
        return;
      }
      await withLock('submit-pa', container.querySelector('#pa-submit-btn'), async () => {
        try {
          const res = await submitPhysicalAudit({
            wardId,
            catalogProductId: targetProdId,
            lotId: fd.get('lotId') || null,
            physicalQty: Number(fd.get('physicalQty')),
            justification: fd.get('justification'),
            autoApprove: fd.get('autoApprove') === 'on'
          });
          toast(
            res.difference === 0
              ? 'Conferência física registrada sem divergências.'
              : res.autoApproved
                ? 'Divergência registrada e estoque ajustado imediatamente!'
                : 'Divergência registrada e encaminhada ao ADM MASTER.',
            res.difference === 0 || res.autoApproved ? 'success' : 'warning'
          );
          renderPhysicalAuditView(container);
        } catch (err) {
          toast(err.message, 'danger');
        }
      });
    });
  }

  container.querySelector('#pa-adm-ward-filter')?.addEventListener('change', (e) => {
    admWardFilter = e.target.value;
    renderPhysicalAuditView(container);
  });

  container.querySelector('#pa-adm-status-filter')?.addEventListener('change', (e) => {
    admStatusFilter = e.target.value;
    renderPhysicalAuditView(container);
  });

  container.querySelectorAll('[data-review-audit]').forEach((btn) => {
    btn.addEventListener('click', () => openReviewAuditModal(btn.dataset.reviewWard, btn.dataset.reviewAudit));
  });

  hydrateIcons(container);
}

function openReviewAuditModal(wardId, auditId) {
  const audit = (getState().physicalAuditsByWard[wardId] || []).find((a) => a.id === auditId);
  if (!audit) return;

  openModal({
    title: `Analisar Divergência — ${audit.productName}`,
    size: 'sm',
    bodyHtml: `
      <form id="rev-audit-form" class="stack-md">
        <div class="banner banner-warning">
          ${esc(audit.wardName)} • Sistema: <strong>${formatNum(audit.systemQty)}</strong> | Físico: <strong>${formatNum(audit.physicalQty)}</strong> | Diferença: <strong>${audit.difference > 0 ? '+' : ''}${formatNum(audit.difference)}</strong>
        </div>
        <div class="text-muted" style="font-size:12.5px">
          Justificativa da enfermaria: <em>"${esc(audit.justification)}"</em>
        </div>
        <div class="field">
          <label class="field-label">Deliberação *</label>
          <select class="select" name="decision">
            <option value="approve_adjust">Aprovar divergência e ajustar estoque auditavelmente</option>
            <option value="reject">Rejeitar divergência (manter saldo do sistema)</option>
          </select>
        </div>
        <div class="field">
          <label class="field-label">Parecer do ADM MASTER *</label>
          <textarea class="textarea" name="reviewNotes" required placeholder="Informe o parecer técnico..."></textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="save-rev-audit">Confirmar Deliberação</button>
    `,
    onMount: (dlg) => {
      dlg.querySelector('#save-rev-audit').addEventListener('click', async (ev) => {
        const form = dlg.querySelector('#rev-audit-form');
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        await withLock('rev-audit', ev.currentTarget, async () => {
          try {
            await reviewPhysicalAudit({
              wardId,
              auditId,
              decision: fd.get('decision'),
              reviewNotes: fd.get('reviewNotes')
            });
            closeModal();
            toast('Divergência analisada e registrada na auditoria.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}

function openBatchInventoryModal(parentContainer, defaultWardId = '') {
  const s = getState();
  if (s.profile?.role !== 'adm_master') {
    toast('Ação restrita ao administrador.', 'warning');
    return;
  }

  const wards = s.wards || [];
  let currentWardId = wards.some((w) => w.id === defaultWardId) ? defaultWardId : (wards[0]?.id || 'enf-01');
  const draftsByWard = new Map();

  const getDraftMap = (wId) => {
    if (!draftsByWard.has(wId)) draftsByWard.set(wId, new Map());
    return draftsByWard.get(wId);
  };

  const getItems = (wId) => {
    const cur = getState();
    return (cur.wardProductsByWard?.[wId] || [])
      .filter((p) => p.active && !p.archivedFromActiveList)
      .slice()
      .sort((a, b) => (a.productName || '').localeCompare(b.productName || '', 'pt-BR'));
  };

  openModal({
    title: 'Inventário Físico em Lote (Conferência Completa)',
    size: 'xl',
    bodyHtml: `
      <div class="stack-md">
        <div class="banner banner-info">
          Informe a quantidade contada fisicamente na prateleira ao lado de cada item desejado. Itens deixados em branco não serão lançados.
        </div>

        <div class="form-grid-3">
          <div class="field">
            <label class="field-label">Enfermaria *</label>
            <select class="select" id="pa-batch-ward">
              ${wards.map((w) => `<option value="${esc(w.id)}" ${w.id === currentWardId ? 'selected' : ''}>${esc(w.code)} — ${esc(w.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Buscar Material</label>
            <input class="input" type="search" id="pa-batch-search" placeholder="Nome, código ou categoria..." />
          </div>
          <div class="field">
            <label class="field-label">Justificativa Padrão (para divergências)</label>
            <input class="input" type="text" id="pa-batch-just" placeholder="Ex.: Inventário físico administrativo" />
          </div>
        </div>

        <div class="row-between" style="flex-wrap:wrap;gap:8px">
          <label class="checkbox-row">
            <input type="checkbox" id="pa-batch-auto" />
            <span>Se houver divergência, já aprovar e atualizar o estoque automaticamente</span>
          </label>
          <button type="button" class="btn btn-secondary btn-sm" id="pa-batch-fill-sys">
            <i data-lucide="check-check"></i>
            <span>Preencher vazios igual ao sistema</span>
          </button>
        </div>

        <div class="table-wrap" style="max-height:48vh;overflow:auto;border:1px solid var(--color-border);border-radius:10px">
          <table class="data-table">
            <thead style="position:sticky;top:0;z-index:2;background:var(--color-surface)">
              <tr>
                <th>Material / Uso</th>
                <th class="num">Saldo no Sistema</th>
                <th>Contagem Física</th>
                <th>Diferença</th>
              </tr>
            </thead>
            <tbody id="pa-batch-tbody"></tbody>
          </table>
        </div>
      </div>
    `,
    footerHtml: `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;flex-wrap:wrap">
        <span class="badge badge-neutral" id="pa-batch-summary"></span>
        <div style="display:flex;gap:8px;margin-left:auto">
          <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
          <button type="button" class="btn btn-primary" id="pa-batch-submit">Registrar Conferência em Lote</button>
        </div>
      </div>
    `,
    onMount: (dlg) => {
      const wardSel = dlg.querySelector('#pa-batch-ward');
      const searchInp = dlg.querySelector('#pa-batch-search');
      const justInp = dlg.querySelector('#pa-batch-just');
      const autoChk = dlg.querySelector('#pa-batch-auto');
      const fillBtn = dlg.querySelector('#pa-batch-fill-sys');
      const tbody = dlg.querySelector('#pa-batch-tbody');
      const summaryPill = dlg.querySelector('#pa-batch-summary');
      const submitBtn = dlg.querySelector('#pa-batch-submit');

      const updateRowAndSummary = (prodId = null) => {
        const items = getItems(currentWardId);
        const draftMap = getDraftMap(currentWardId);

        if (prodId) {
          const item = items.find((it) => it.catalogProductId === prodId);
          const row = tbody.querySelector(`tr[data-pa-prod="${CSS.escape(prodId)}"]`);
          const diffCell = row?.querySelector('[data-pa-diff]');
          if (item && diffCell) {
            const raw = draftMap.get(prodId);
            const trimmed = raw === undefined ? '' : String(raw).trim();
            if (!trimmed) {
              diffCell.innerHTML = '<span style="color:var(--color-text-muted)">—</span>';
            } else {
              const phys = Number(trimmed);
              if (!Number.isFinite(phys) || phys < 0) {
                diffCell.innerHTML = '<span class="badge badge-danger">Inválido</span>';
              } else {
                const diff = Math.round((phys - Number(item.totalQty || 0)) * 1000) / 1000;
                if (diff === 0) {
                  diffCell.innerHTML = '<span class="badge badge-success">Conferido OK</span>';
                } else if (diff > 0) {
                  diffCell.innerHTML = `<span class="badge badge-teal">+${formatNum(diff)}</span>`;
                } else {
                  diffCell.innerHTML = `<span class="badge badge-warning">${formatNum(diff)}</span>`;
                }
              }
            }
          }
        }

        let counted = 0;
        let divergent = 0;
        for (const it of items) {
          const raw = draftMap.get(it.catalogProductId);
          if (raw === undefined || String(raw).trim() === '') continue;
          const phys = Number(raw);
          if (!Number.isFinite(phys) || phys < 0) continue;
          counted += 1;
          if (Math.round((phys - Number(it.totalQty || 0)) * 1000) / 1000 !== 0) {
            divergent += 1;
          }
        }
        summaryPill.textContent = counted
          ? `${counted} item(ns) conferido(s) • ${divergent} divergência(s)`
          : 'Nenhum item preenchido ainda';
      };

      const renderRows = () => {
        const q = normalizeStr(searchInp.value || '');
        const items = getItems(currentWardId);
        const draftMap = getDraftMap(currentWardId);
        const filtered = items.filter((it) => {
          if (!q) return true;
          return normalizeStr(`${it.productName} ${it.internalCode} ${it.categoryName}`).includes(q);
        });

        if (!filtered.length) {
          tbody.innerHTML = `
            <tr>
              <td colspan="4" class="text-muted" style="text-align:center;padding:24px">
                Nenhum material encontrado nesta enfermaria.
              </td>
            </tr>
          `;
          updateRowAndSummary();
          return;
        }

        tbody.innerHTML = filtered
          .map((it) => {
            const pid = it.catalogProductId;
            const val = draftMap.has(pid) ? draftMap.get(pid) : '';
            const usageBadge = it.trackOpenClosed
              ? '<span class="badge badge-navy">Uso Aberto</span>'
              : '<span class="badge badge-neutral">Uso Unidade</span>';
            return `
              <tr data-pa-prod="${esc(pid)}">
                <td>
                  <div style="font-weight:600">${esc(it.productName)}</div>
                  <div style="font-size:11.5px;color:var(--color-text-muted);display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:2px">
                    <span class="mono">${esc(it.internalCode || '')}</span>
                    ${usageBadge}
                  </div>
                </td>
                <td class="num">
                  <strong>${formatNum(it.totalQty)} ${esc(it.unit)}</strong>
                  <div style="font-size:11px;color:var(--color-text-muted)">
                    F: ${formatNum(it.closedQty)} • A: ${formatNum(it.openedQty)}
                  </div>
                </td>
                <td style="width:170px">
                  <input
                    class="input"
                    type="number"
                    min="0"
                    step="0.01"
                    inputmode="decimal"
                    data-pa-input="${esc(pid)}"
                    value="${esc(val)}"
                    placeholder="Não contado"
                    style="max-width:145px"
                  />
                </td>
                <td data-pa-diff></td>
              </tr>
            `;
          })
          .join('');

        filtered.forEach((it) => updateRowAndSummary(it.catalogProductId));
      };

      tbody.addEventListener('input', (e) => {
        const inp = e.target.closest('input[data-pa-input]');
        if (!inp) return;
        const pid = inp.dataset.paInput;
        getDraftMap(currentWardId).set(pid, inp.value);
        updateRowAndSummary(pid);
      });

      wardSel.addEventListener('change', () => {
        currentWardId = wardSel.value;
        renderRows();
      });

      searchInp.addEventListener('input', renderRows);

      fillBtn.addEventListener('click', () => {
        const items = getItems(currentWardId);
        const draftMap = getDraftMap(currentWardId);
        for (const it of items) {
          const cur = draftMap.get(it.catalogProductId);
          if (cur === undefined || String(cur).trim() === '') {
            draftMap.set(it.catalogProductId, String(Number(it.totalQty || 0)));
          }
        }
        renderRows();
      });

      submitBtn.addEventListener('click', async () => {
        const items = getItems(currentWardId);
        const draftMap = getDraftMap(currentWardId);
        const entries = [];

        for (const it of items) {
          const raw = draftMap.get(it.catalogProductId);
          if (raw === undefined || String(raw).trim() === '') continue;
          const phys = Number(raw);
          if (!Number.isFinite(phys) || phys < 0) {
            toast(`Contagem inválida para "${it.productName}".`, 'warning');
            return;
          }
          entries.push({ catalogProductId: it.catalogProductId, physicalQty: phys });
        }

        if (!entries.length) {
          toast('Preencha a contagem física de pelo menos um item.', 'warning');
          return;
        }

        await withLock('submit-pa-batch', submitBtn, async () => {
          try {
            const res = await submitBatchPhysicalAudit({
              wardId: currentWardId,
              entries,
              defaultJustification: justInp.value.trim(),
              autoApprove: autoChk.checked
            });
            admInventoryWardId = currentWardId;
            closeModal();
            toast(
              res.divergenceCount === 0
                ? `Inventário salvo: ${res.totalCount} item(ns) conferido(s) sem divergências.`
                : res.autoApproved
                  ? `Inventário salvo (${res.totalCount} itens) com ${res.divergenceCount} divergência(s) ajustada(s) no estoque.`
                  : `Inventário salvo: ${res.matchedCount} OK e ${res.divergenceCount} divergência(s) para análise.`,
              res.divergenceCount === 0 || res.autoApproved ? 'success' : 'warning'
            );
            renderPhysicalAuditView(parentContainer);
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });

      renderRows();
      hydrateIcons(dlg);
    }
  });
}

