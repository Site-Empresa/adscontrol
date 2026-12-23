import {
  isCustomNewReplenishmentItem,
  PRODUCT_UNITS,
  REPLENISHMENT_STATUS_META
} from '../../services/domain.js';
import {
  confirmReplenishmentPhysicalDelivery,
  createReplenishmentRequest,
  reviewReplenishmentRequest
} from '../../services/replenishmentService.js';
import { getState } from '../../state/store.js';
import { esc, formatDateTime, formatNum, normalizeStr } from '../../utils/format.js';
import {
  closeModal,
  compressRequestAttachmentImage,
  hydrateIcons,
  openModal,
  toast,
  withLock
} from '../../utils/dom.js';

let statusFilter = 'all';
let wardFilter = 'all';
let searchFilter = '';
const cardNoteDrafts = new Map();

const CARD_ACCENT_MAP = {
  pendente: 'rep-card-pending',
  em_analise: 'rep-card-analysis',
  aprovada: 'rep-card-approved',
  parcial: 'rep-card-approved',
  entregue: 'rep-card-delivered',
  recusada: 'rep-card-rejected'
};

export function renderReplenishmentsView(container) {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';
  const filtered = s.replenishments.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (isAdm && wardFilter !== 'all' && r.wardId !== wardFilter) return false;
    if (searchFilter) {
      const q = normalizeStr(searchFilter);
      const hay = normalizeStr(
        `${r.productName} ${r.wardName} ${r.requestedByName} ${r.reason} ${r.adminNotes} ${r.internalCode}`
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>Solicitações de Reposição</h2>
          <p>Análise em cards com registro de item novo, foto anexada e entrada fechada confirmada em tempo real.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="btn-new-req">
            <i data-lucide="plus"></i>
            <span>Nova Solicitação</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="toolbar">
            <div class="toolbar-filters">
              <div class="search-input-wrap">
                <i data-lucide="search"></i>
                <input id="req-search" class="input input-sm" placeholder="Buscar por produto, técnica, enfermaria ou motivo..." value="${esc(searchFilter)}" />
              </div>
              ${
                isAdm
                  ? `
                <select id="req-ward-filter" class="select select-sm" style="max-width:210px">
                  <option value="all" ${wardFilter === 'all' ? 'selected' : ''}>Todas as enfermarias</option>
                  ${s.wards.map((w) => `<option value="${esc(w.id)}" ${wardFilter === w.id ? 'selected' : ''}>${esc(w.code)} — ${esc(w.name)}</option>`).join('')}
                </select>
              `
                  : ''
              }
              <select id="req-status-filter" class="select select-sm" style="max-width:220px">
                <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>Todos os status (${s.replenishments.length})</option>
                <option value="pendente" ${statusFilter === 'pendente' ? 'selected' : ''}>Pendentes</option>
                <option value="em_analise" ${statusFilter === 'em_analise' ? 'selected' : ''}>Em análise</option>
                <option value="aprovada" ${statusFilter === 'aprovada' ? 'selected' : ''}>Aprovadas</option>
                <option value="parcial" ${statusFilter === 'parcial' ? 'selected' : ''}>Atendimento Parcial</option>
                <option value="entregue" ${statusFilter === 'entregue' ? 'selected' : ''}>Confirmadas / Entregues</option>
                <option value="recusada" ${statusFilter === 'recusada' ? 'selected' : ''}>Recusadas</option>
              </select>
            </div>
            <span class="badge badge-navy">${filtered.length} solicitação(ões)</span>
          </div>

          ${
            filtered.length === 0
              ? '<div class="text-muted" style="text-align:center;padding:32px">Nenhuma solicitação encontrada para os filtros selecionados.</div>'
              : `
            <div class="rep-cards-grid">
              ${filtered
                .map((r) => {
                  const meta = REPLENISHMENT_STATUS_META[r.status] || { badgeClass: 'badge-neutral', label: r.status };
                  const cardAccent = CARD_ACCENT_MAP[r.status] || '';
                  const prioClass =
                    r.priority === 'urgente'
                      ? 'badge-danger'
                      : r.priority === 'alta'
                        ? 'badge-warning'
                        : 'badge-neutral';
                  const isCustomNew = isCustomNewReplenishmentItem(r.catalogProductId);
                  const canEditReview = isAdm && (r.status === 'pendente' || r.status === 'em_analise');
                  const canAdmConfirmApproved = isAdm && (r.status === 'aprovada' || r.status === 'parcial');
                  const canWardConfirm = !isAdm && (r.status === 'aprovada' || r.status === 'parcial');

                  return `
                    <article class="rep-card ${cardAccent}" data-req-card="${esc(r.id)}">
                      <div class="row-between" style="align-items:flex-start;flex-wrap:wrap;gap:6px">
                        <div>
                          <div style="font-weight:700;font-size:13px;color:var(--color-navy-inst)">
                            ${esc(r.wardName)}
                          </div>
                          <div class="mono text-muted" style="font-size:11px">
                            ${esc(formatDateTime(r.createdAt))}
                          </div>
                        </div>
                        <div class="row-gap" style="justify-content:flex-end">
                          ${isCustomNew ? '<span class="badge badge-teal">Item Novo</span>' : ''}
                          <span class="badge ${prioClass}">${esc(String(r.priority || 'normal').toUpperCase())}</span>
                          <span class="badge ${meta.badgeClass}">${esc(meta.label)}</span>
                        </div>
                      </div>

                      <div class="row-between" style="align-items:flex-start;gap:12px">
                        <div style="min-width:0;flex:1">
                          <div style="font-size:14.5px;font-weight:700;color:var(--color-navy-deep);line-height:1.3">
                            ${esc(r.productName)}
                          </div>
                          ${
                            r.internalCode && r.internalCode !== 'NOVO'
                              ? `<div class="mono text-muted" style="font-size:11px">Cód: ${esc(r.internalCode)}</div>`
                              : ''
                          }
                        </div>
                        ${
                          r.attachmentPhotoDataUrl
                            ? `
                          <div style="display:flex;flex-direction:column;align-items:center;gap:4px">
                            <img src="${esc(r.attachmentPhotoDataUrl)}" class="rep-card-photo-thumb" data-view-photo="${esc(r.id)}" alt="Foto anexa" title="Clique para ampliar" />
                            <button type="button" class="btn btn-secondary btn-sm" data-view-photo="${esc(r.id)}" style="height:22px;font-size:10.5px;padding:0 6px">
                              <i data-lucide="zoom-in"></i>
                              <span>Ampliar</span>
                            </button>
                          </div>
                        `
                            : ''
                        }
                      </div>

                      <div class="rep-card-metrics">
                        <div>
                          <div class="rep-card-metric-label">Solicitada</div>
                          <div class="rep-card-metric-val">${formatNum(r.requestedQty)} ${esc(r.unit)}</div>
                        </div>
                        <div>
                          <div class="rep-card-metric-label">Autorizada</div>
                          <div class="rep-card-metric-val">${r.approvedQty !== null ? `${formatNum(r.approvedQty)} ${esc(r.unit)}` : '—'}</div>
                        </div>
                        <div>
                          <div class="rep-card-metric-label">Entregue</div>
                          <div class="rep-card-metric-val">${r.deliveredQty !== null ? `${formatNum(r.deliveredQty)} ${esc(r.unit)}` : '—'}</div>
                        </div>
                      </div>

                      <div class="stack-sm" style="gap:4px;font-size:12px">
                        <div>
                          <span class="text-muted">Solicitado por:</span>
                          <strong>${esc(r.requestedByName)}</strong>
                        </div>
                        <div>
                          <span class="text-muted">Motivo:</span>
                          <span>${esc(r.reason)}</span>
                        </div>
                        ${
                          r.adminNotes
                            ? `
                          <div style="padding:7px 9px;border-radius:6px;background:var(--color-navy-soft);color:var(--color-navy-deep)">
                            <strong>Parecer ADM:</strong> ${esc(r.adminNotes)}
                          </div>
                        `
                            : ''
                        }
                        ${
                          r.status === 'entregue'
                            ? `
                          <div class="text-muted" style="font-size:11.5px">
                            <strong>Entrega:</strong> Lote ${esc(r.deliveredLotNumber || '—')}
                            ${r.deliveredExpiryDate ? ` • Validade: ${esc(r.deliveredExpiryDate)}` : ''}
                            ${r.deliveredByName ? ` • Confirmado por: ${esc(r.deliveredByName)}` : ''}
                          </div>
                        `
                            : ''
                        }
                      </div>

                      ${
                        canEditReview
                          ? `
                        <div class="stack-sm" style="padding-top:8px;border-top:1px solid var(--color-border)">
                          <input
                            class="input input-sm"
                            type="text"
                            data-card-notes="${esc(r.id)}"
                            value="${esc(cardNoteDrafts.has(r.id) ? cardNoteDrafts.get(r.id) : (r.adminNotes || ''))}"
                            placeholder="Observação / parecer do ADM (opcional ao analisar, obrigatório ao recusar)..."
                          />
                          <div class="row-gap" style="justify-content:flex-end">
                            ${
                              r.status === 'pendente'
                                ? `
                              <button type="button" class="btn btn-secondary btn-sm" data-set-analysis="${esc(r.id)}">
                                <i data-lucide="clock"></i>
                                <span>Colocar Em análise</span>
                              </button>
                            `
                                : ''
                            }
                            <button type="button" class="btn btn-primary btn-sm" data-review-req="${esc(r.id)}">
                              <i data-lucide="check-square"></i>
                              <span>Aprovar Qtd</span>
                            </button>
                            <button type="button" class="btn btn-success btn-sm" data-deliver-req="${esc(r.id)}">
                              <i data-lucide="package-check"></i>
                              <span>Confirmar Entrega</span>
                            </button>
                            <button type="button" class="btn btn-danger btn-sm" data-cancel-req="${esc(r.id)}">
                              <i data-lucide="x-circle"></i>
                              <span>Recusar</span>
                            </button>
                          </div>
                        </div>
                      `
                          : ''
                      }

                      ${
                        canAdmConfirmApproved
                          ? `
                        <div class="row-gap" style="padding-top:8px;border-top:1px solid var(--color-border);justify-content:flex-end">
                          <button type="button" class="btn btn-success btn-sm" data-deliver-req="${esc(r.id)}">
                            <i data-lucide="package-check"></i>
                            <span>Confirmar Entrega no Estoque</span>
                          </button>
                          <button type="button" class="btn btn-danger btn-sm" data-cancel-req="${esc(r.id)}">
                            <i data-lucide="x-circle"></i>
                            <span>Recusar</span>
                          </button>
                        </div>
                      `
                          : ''
                      }

                      ${
                        canWardConfirm
                          ? isCustomNew
                            ? `
                        <div style="padding-top:8px;border-top:1px solid var(--color-border);font-size:11.5px" class="text-muted">
                          Item novo fora da lista: o ADM MASTER concluirá o cadastro e a entrada física no estoque.
                        </div>
                      `
                            : `
                        <div class="row-gap" style="padding-top:8px;border-top:1px solid var(--color-border);justify-content:flex-end">
                          <button type="button" class="btn btn-success btn-sm" data-deliver-req="${esc(r.id)}">
                            <i data-lucide="package-check"></i>
                            <span>Confirmar Entrega Física</span>
                          </button>
                        </div>
                      `
                          : ''
                      }
                    </article>
                  `;
                })
                .join('')}
            </div>
          `
          }
        </div>
      </div>
    </div>
  `;

  container.querySelector('#req-search')?.addEventListener('input', (e) => {
    searchFilter = e.target.value;
    renderReplenishmentsView(container);
    const inp = container.querySelector('#req-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(searchFilter.length, searchFilter.length);
    }
  });

  container.querySelector('#req-ward-filter')?.addEventListener('change', (e) => {
    wardFilter = e.target.value;
    renderReplenishmentsView(container);
  });

  container.querySelector('#req-status-filter')?.addEventListener('change', (e) => {
    statusFilter = e.target.value;
    renderReplenishmentsView(container);
  });

  container.querySelector('#btn-new-req')?.addEventListener('click', openNewRequestModal);

  container.querySelectorAll('[data-view-photo]').forEach((el) => {
    el.addEventListener('click', () => {
      const req = getState().replenishments.find((r) => r.id === el.dataset.viewPhoto);
      if (req?.attachmentPhotoDataUrl) openPhotoPreviewModal(req);
    });
  });

  const getCardInlineNote = (requestId) =>
    container.querySelector(`input[data-card-notes="${CSS.escape(requestId)}"]`)?.value?.trim() || '';

  container.querySelectorAll('input[data-card-notes]').forEach((inp) => {
    inp.addEventListener('input', () => {
      cardNoteDrafts.set(inp.dataset.cardNotes, inp.value);
    });
  });

  container.querySelectorAll('[data-set-analysis]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const requestId = btn.dataset.setAnalysis;
      const inlineNote = getCardInlineNote(requestId);
      await withLock(`analysis-req-${requestId}`, btn, async () => {
        try {
          await reviewReplenishmentRequest({
            requestId,
            decision: 'em_analise',
            adminNotes: inlineNote
          });
          cardNoteDrafts.delete(requestId);
          toast('Solicitação colocada em análise pelo ADM MASTER.', 'success');
        } catch (err) {
          toast(err.message, 'danger');
        }
      });
    });
  });

  container.querySelectorAll('[data-review-req]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.reviewReq;
      openReviewRequestModal(id, 'aprovar', getCardInlineNote(id));
    });
  });

  container.querySelectorAll('[data-cancel-req]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.cancelReq;
      openReviewRequestModal(id, 'recusar', getCardInlineNote(id));
    });
  });

  container.querySelectorAll('[data-deliver-req]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.deliverReq;
      openDeliveryModal(id, getCardInlineNote(id));
    });
  });

  hydrateIcons(container);
}

function openPhotoPreviewModal(req) {
  openModal({
    title: `Foto Anexada — ${req.productName}`,
    size: 'lg',
    bodyHtml: `
      <div class="stack-md" style="align-items:center">
        <div style="font-size:12px;color:var(--color-text-muted);width:100%">
          ${esc(req.wardName)} • Solicitado por <strong>${esc(req.requestedByName)}</strong> • ${esc(formatDateTime(req.createdAt))}
        </div>
        <img
          src="${esc(req.attachmentPhotoDataUrl)}"
          alt="Foto da solicitação"
          style="max-width:100%;max-height:68vh;border-radius:8px;border:1px solid var(--color-border);object-fit:contain;background:#f8fafc"
        />
      </div>
    `,
    footerHtml: '<button type="button" class="btn btn-secondary" data-modal-close>Fechar</button>'
  });
}

function openNewRequestModal() {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';
  const defaultWardId = isAdm ? s.wards[0]?.id || 'enf-01' : s.profile.wardId;

  if (!isAdm && !s.activeTechnician) {
    toast('Identifique a técnica responsável com PIN antes de solicitar reposição.', 'warning');
    return;
  }

  let isCustomItem = false;
  let attachmentPhotoDataUrl = '';

  openModal({
    title: 'Nova Solicitação de Reposição',
    size: 'lg',
    bodyHtml: `
      <form id="new-req-form" class="stack-md">
        ${
          isAdm
            ? `
          <div class="field">
            <label class="field-label">Enfermaria Solicitante *</label>
            <select class="select" name="wardId" id="req-ward">
              ${s.wards.filter((w) => w.active).map((w) => `<option value="${esc(w.id)}" ${w.id === defaultWardId ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
            </select>
          </div>
        `
            : `<input type="hidden" name="wardId" value="${esc(defaultWardId)}" />`
        }

        <div class="stack-sm" style="padding:10px 12px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-surface-subtle)">
          <div class="row-between" style="flex-wrap:wrap;gap:6px">
            <label class="field-label" style="margin:0">Produto / Material *</label>
            <button type="button" class="btn btn-secondary btn-sm" id="req-toggle-custom">
              <i data-lucide="plus-circle"></i>
              <span>Item novo (não está na lista — digitar)</span>
            </button>
          </div>

          <div id="req-select-wrap" class="stack-sm">
            <div class="search-input-wrap" style="max-width:none">
              <i data-lucide="search"></i>
              <input class="input input-sm" type="search" id="req-prod-search" placeholder="Digite aqui para buscar na lista ou clique em 'Item novo' para digitar um material novo..." />
            </div>
            <select class="select" name="catalogProductId" id="req-prod" required></select>
            <div id="req-no-match-hint" style="display:none" class="row-between">
              <span class="field-hint">Nenhum produto encontrado com esse nome.</span>
              <button type="button" class="btn btn-teal btn-sm" id="req-use-search-as-new">Usar texto digitado como Item Novo</button>
            </div>
          </div>

          <div id="req-custom-wrap" class="form-grid-2" style="display:none">
            <div class="field">
              <label class="field-label">Nome do Produto / Material Novo *</label>
              <input class="input" name="customProductName" id="req-custom-name" placeholder="Ex: Seringa 20ml com agulha / Curativo especial..." />
            </div>
            <div class="field">
              <label class="field-label">Unidade Padrão *</label>
              <select class="select" name="customUnit" id="req-custom-unit">
                ${PRODUCT_UNITS.map((u) => `<option value="${u}" ${u === 'UN' ? 'selected' : ''}>${u}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Quantidade Solicitada *</label>
            <input class="input" type="number" min="1" step="1" name="requestedQty" required />
          </div>
          <div class="field">
            <label class="field-label">Prioridade *</label>
            <select class="select" name="priority">
              <option value="baixa">Baixa</option>
              <option value="normal" selected>Normal</option>
              <option value="alta">Alta</option>
              <option value="urgente">Urgente</option>
            </select>
          </div>
        </div>

        <div class="field">
          <label class="field-label">Motivo da Solicitação *</label>
          <textarea class="textarea" name="reason" required placeholder="Ex: Aumento de demanda no plantão, proximidade de estoque mínimo ou necessidade de item novo"></textarea>
        </div>

        <div class="field" style="padding:10px 12px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-surface-subtle)">
          <label class="field-label">Foto Anexa (Opcional — Câmera ou Biblioteca de Fotos)</label>
          <input type="file" id="req-photo-camera" accept="image/*" capture="environment" style="display:none" />
          <input type="file" id="req-photo-gallery" accept="image/*" style="display:none" />
          <div class="row-gap">
            <button type="button" class="btn btn-secondary btn-sm" id="req-btn-camera">
              <i data-lucide="camera"></i>
              <span>Tirar Foto (Câmera)</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="req-btn-gallery">
              <i data-lucide="image"></i>
              <span>Biblioteca / Galeria</span>
            </button>
            <button type="button" class="btn btn-danger btn-sm" id="req-btn-clear-photo" style="display:none">
              <i data-lucide="trash-2"></i>
              <span>Remover foto</span>
            </button>
          </div>
          <div id="req-photo-preview-wrap" style="display:none;margin-top:8px">
            <img id="req-photo-preview" alt="Prévia da foto" style="max-width:220px;max-height:140px;border-radius:8px;border:1px solid var(--color-border);object-fit:contain;background:#fff" />
          </div>
          <span class="field-hint">Útil para fotografar rótulo, caixa ou modelo do material solicitado.</span>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="save-req-btn">Enviar Solicitação</button>
    `,
    onMount: (dlg) => {
      const wardSel = dlg.querySelector('#req-ward');
      const prodSel = dlg.querySelector('#req-prod');
      const searchInp = dlg.querySelector('#req-prod-search');
      const toggleCustomBtn = dlg.querySelector('#req-toggle-custom');
      const selectWrap = dlg.querySelector('#req-select-wrap');
      const customWrap = dlg.querySelector('#req-custom-wrap');
      const customNameInp = dlg.querySelector('#req-custom-name');
      const customUnitSel = dlg.querySelector('#req-custom-unit');
      const noMatchHint = dlg.querySelector('#req-no-match-hint');
      const useSearchBtn = dlg.querySelector('#req-use-search-as-new');

      const camInp = dlg.querySelector('#req-photo-camera');
      const galInp = dlg.querySelector('#req-photo-gallery');
      const clearPhotoBtn = dlg.querySelector('#req-btn-clear-photo');
      const previewWrap = dlg.querySelector('#req-photo-preview-wrap');
      const previewImg = dlg.querySelector('#req-photo-preview');

      const setCustomMode = (custom, prefillName = '') => {
        isCustomItem = custom;
        selectWrap.style.display = custom ? 'none' : 'flex';
        customWrap.style.display = custom ? 'grid' : 'none';
        prodSel.required = !custom;
        customNameInp.required = custom;
        if (custom && prefillName && !customNameInp.value) {
          customNameInp.value = prefillName;
        }
        toggleCustomBtn.innerHTML = custom
          ? '<i data-lucide="list"></i><span>Voltar para lista cadastrada</span>'
          : '<i data-lucide="plus-circle"></i><span>Item novo (não está na lista — digitar)</span>';
        hydrateIcons(dlg);
      };

      const syncProds = () => {
        const wid = wardSel ? wardSel.value : defaultWardId;
        const wps = (s.wardProductsByWard[wid] || [])
          .filter((p) => p.active && !p.archivedFromActiveList)
          .slice()
          .sort((a, b) => (a.productName || '').localeCompare(b.productName || '', 'pt-BR'));
        const baseList = wps.length
          ? wps
          : s.catalogProducts
              .filter((c) => c.active)
              .slice()
              .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));

        const q = normalizeStr(searchInp.value || '');
        const list = q
          ? baseList.filter((p) =>
              normalizeStr(`${p.productName || p.name} ${p.internalCode || ''}`).includes(q)
            )
          : baseList;

        prodSel.innerHTML = list.length
          ? list
              .map(
                (p) =>
                  `<option value="${esc(p.catalogProductId || p.id)}">${esc(p.productName || p.name)} (${esc(p.unit || p.defaultUnit)})</option>`
              )
              .join('')
          : '<option value="">Nenhum item encontrado na lista</option>';
        noMatchHint.style.display = !list.length && q ? 'flex' : 'none';
      };

      wardSel?.addEventListener('change', syncProds);
      searchInp.addEventListener('input', syncProds);
      toggleCustomBtn.addEventListener('click', () => setCustomMode(!isCustomItem, searchInp.value.trim()));
      useSearchBtn?.addEventListener('click', () => setCustomMode(true, searchInp.value.trim()));
      syncProds();

      const handleImagePick = async (file) => {
        if (!file) return;
        try {
          attachmentPhotoDataUrl = await compressRequestAttachmentImage(file);
          previewImg.src = attachmentPhotoDataUrl;
          previewWrap.style.display = 'block';
          clearPhotoBtn.style.display = 'inline-flex';
        } catch (err) {
          toast(err.message, 'danger');
        }
      };

      dlg.querySelector('#req-btn-camera').addEventListener('click', () => camInp.click());
      dlg.querySelector('#req-btn-gallery').addEventListener('click', () => galInp.click());
      camInp.addEventListener('change', (e) => handleImagePick(e.target.files?.[0]));
      galInp.addEventListener('change', (e) => handleImagePick(e.target.files?.[0]));
      clearPhotoBtn.addEventListener('click', () => {
        attachmentPhotoDataUrl = '';
        camInp.value = '';
        galInp.value = '';
        previewImg.src = '';
        previewWrap.style.display = 'none';
        clearPhotoBtn.style.display = 'none';
      });

      dlg.querySelector('#save-req-btn').addEventListener('click', async (ev) => {
        const form = dlg.querySelector('#new-req-form');
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        await withLock('create-req', ev.currentTarget, async () => {
          try {
            await createReplenishmentRequest({
              wardId: fd.get('wardId'),
              catalogProductId: isCustomItem ? '' : fd.get('catalogProductId'),
              customProductName: isCustomItem ? customNameInp.value : '',
              customUnit: isCustomItem ? customUnitSel.value : 'UN',
              requestedQty: Number(fd.get('requestedQty')),
              priority: fd.get('priority'),
              reason: fd.get('reason'),
              attachmentPhotoDataUrl
            });
            closeModal();
            toast('Solicitação enviada ao ADM MASTER em tempo real.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });

      hydrateIcons(dlg);
    }
  });
}

function openReviewRequestModal(requestId, defaultDecision = 'aprovar', initialNote = '') {
  const req = getState().replenishments.find((r) => r.id === requestId);
  if (!req) return;
  const canApproveOrAnalyse = req.status === 'pendente' || req.status === 'em_analise';
  const notePrefill = initialNote || req.adminNotes || '';

  openModal({
    title: `Gerenciar Solicitação — ${req.wardName}`,
    size: 'sm',
    bodyHtml: `
      <form id="rev-req-form" class="stack-md">
        <div class="banner banner-info">
          Produto: <strong>${esc(req.productName)}</strong> • Solicitado: <strong>${formatNum(req.requestedQty)} ${esc(req.unit)}</strong>
        </div>
        <div class="field">
          <label class="field-label">Ação do ADM MASTER *</label>
          <select class="select" name="decision" id="req-dec">
            ${
              canApproveOrAnalyse
                ? `
              <option value="aprovar" ${defaultDecision === 'aprovar' ? 'selected' : ''}>Aprovar (total ou parcial)</option>
              <option value="em_analise" ${defaultDecision === 'em_analise' ? 'selected' : ''}>Colocar Em análise</option>
            `
                : ''
            }
            <option value="recusar" ${!canApproveOrAnalyse || defaultDecision === 'recusar' ? 'selected' : ''}>Recusar solicitação</option>
          </select>
        </div>
        <div class="field" id="req-qty-wrap">
          <label class="field-label">Quantidade Autorizada *</label>
          <input class="input" type="number" min="1" step="1" name="approvedQty" id="req-approved-qty" value="${esc(req.approvedQty || req.requestedQty)}" />
        </div>
        <div class="field">
          <label class="field-label">Observações / Parecer</label>
          <textarea class="textarea" name="adminNotes" id="req-admin-notes" placeholder="Opcional ao aprovar/analisar; obrigatório ao recusar">${esc(notePrefill)}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-primary" id="confirm-rev-req">Confirmar Ação</button>
    `,
    onMount: (dlg) => {
      const decSel = dlg.querySelector('#req-dec');
      const qtyWrap = dlg.querySelector('#req-qty-wrap');
      const qtyInp = dlg.querySelector('#req-approved-qty');
      const notesInp = dlg.querySelector('#req-admin-notes');
      const syncDecisionUi = () => {
        const isApprove = decSel.value === 'aprovar';
        qtyWrap.style.display = isApprove ? 'flex' : 'none';
        if (qtyInp) qtyInp.required = isApprove;
        if (notesInp) notesInp.required = decSel.value === 'recusar';
      };
      decSel.addEventListener('change', syncDecisionUi);
      syncDecisionUi();

      dlg.querySelector('#confirm-rev-req').addEventListener('click', async (ev) => {
        const form = dlg.querySelector('#rev-req-form');
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        const decision = fd.get('decision');
        await withLock('rev-req', ev.currentTarget, async () => {
          try {
            await reviewReplenishmentRequest({
              requestId,
              decision,
              approvedQty: Number(fd.get('approvedQty')),
              adminNotes: fd.get('adminNotes')
            });
            cardNoteDrafts.delete(requestId);
            closeModal();
            toast(
              decision === 'em_analise'
                ? 'Solicitação marcada como Em análise.'
                : decision === 'recusar'
                  ? 'Solicitação recusada e registrada.'
                  : 'Solicitação aprovada. Aguardando confirmação da entrega física.',
              'success'
            );
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}

function openDeliveryModal(requestId, initialNote = '') {
  const s = getState();
  const req = s.replenishments.find((r) => r.id === requestId);
  if (!req) return;
  const isAdm = s.profile?.role === 'adm_master';
  const isDirectAdm = isAdm && (req.status === 'pendente' || req.status === 'em_analise');
  const isCustomNew = isCustomNewReplenishmentItem(req.catalogProductId);
  const activeCats = s.categories.filter((c) => c.active);
  const activeCatalog = s.catalogProducts.filter((c) => c.active);

  openModal({
    title: isDirectAdm
      ? `Confirmar Reposição — ${req.productName}`
      : `Confirmar Entrega Física — ${req.productName}`,
    size: isCustomNew && isAdm ? 'lg' : 'sm',
    bodyHtml: `
      <form id="deliv-form" class="stack-md">
        <div class="banner banner-success">
          ${
            isDirectAdm
              ? `Ao confirmar, a solicitação será aprovada e as unidades fechadas entrarão imediatamente no estoque da <strong>${esc(req.wardName)}</strong>.`
              : `Ao confirmar o recebimento físico, o lote será adicionado automaticamente ao estoque da <strong>${esc(req.wardName)}</strong>.`
          }
        </div>

        ${
          isCustomNew && isAdm
            ? `
          <div class="stack-sm" style="padding:10px 12px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-surface-subtle)">
            <strong style="font-size:12.5px;color:var(--color-navy-inst)">Item Novo digitado pela enfermaria</strong>
            <div class="field">
              <label class="field-label">Destino no Catálogo Central *</label>
              <select class="select" name="targetCatalogProductId" id="deliv-target-prod">
                <option value="__create_new__">+ Cadastrar "${esc(req.productName)}" como novo produto e vincular</option>
                ${activeCatalog.map((c) => `<option value="${esc(c.id)}">Vincular ao existente: ${esc(c.name)} (${esc(c.internalCode)})</option>`).join('')}
              </select>
            </div>
            <div id="deliv-new-fields" class="form-grid-2">
              <div class="field">
                <label class="field-label">Categoria *</label>
                <select class="select" name="newCategoryId">
                  ${activeCats.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label class="field-label">Tipo de Consumo *</label>
                <select class="select" name="newUsageMode">
                  <option value="unit">Material de uso por unidade (consumo unitário)</option>
                  <option value="open">Material de uso aberto (ex.: soro, gaze, algodão)</option>
                </select>
              </div>
            </div>
          </div>
        `
            : ''
        }

        <div class="field">
          <label class="field-label">${isDirectAdm ? 'Quantidade Confirmada / Entregue (Fechada) *' : 'Quantidade Recebida Fisicamente *'}</label>
          <input class="input" type="number" min="1" step="0.01" name="deliveredQty" value="${esc(req.approvedQty || req.requestedQty)}" required />
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label">Número do Lote *</label>
            <input class="input" name="lotNumber" required placeholder="Ex: LT2026-REP" />
          </div>
          <div class="field">
            <label class="field-label">Validade</label>
            <input class="input" type="date" name="expiryDate" />
          </div>
        </div>
        <div class="field">
          <label class="field-label">Observações da Entrega</label>
          <input class="input" name="notes" value="${esc(initialNote)}" placeholder="Opcional" />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>
      <button type="button" class="btn btn-success" id="confirm-deliv-btn">Confirmar Entrega no Estoque</button>
    `,
    onMount: (dlg) => {
      const targetSel = dlg.querySelector('#deliv-target-prod');
      const newFields = dlg.querySelector('#deliv-new-fields');
      if (targetSel && newFields) {
        const syncNewFields = () => {
          newFields.style.display = targetSel.value === '__create_new__' ? 'grid' : 'none';
        };
        targetSel.addEventListener('change', syncNewFields);
        syncNewFields();
      }

      dlg.querySelector('#confirm-deliv-btn').addEventListener('click', async (ev) => {
        const form = dlg.querySelector('#deliv-form');
        if (!form.reportValidity()) return;
        const fd = new FormData(form);
        await withLock('deliver-req', ev.currentTarget, async () => {
          try {
            await confirmReplenishmentPhysicalDelivery({
              requestId,
              deliveredQty: Number(fd.get('deliveredQty')),
              lotNumber: fd.get('lotNumber'),
              expiryDate: fd.get('expiryDate'),
              notes: fd.get('notes'),
              targetCatalogProductId: fd.get('targetCatalogProductId') || '',
              newCategoryId: fd.get('newCategoryId') || '',
              newUsageMode: fd.get('newUsageMode') || 'unit'
            });
            cardNoteDrafts.delete(requestId);
            closeModal();
            toast('Entrega física confirmada e estoque atualizado em tempo real.', 'success');
          } catch (err) {
            toast(err.message, 'danger');
          }
        });
      });
    }
  });
}
