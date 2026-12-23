import { addDoc, collection } from 'firebase/firestore';
import { changeCurrentAccountPassword, changeWardAccountPassword } from '../../firebase/auth.js';
import { db } from '../../firebase/config.js';
import { buildAuditPayload } from '../../services/auditHelper.js';
import { createSystemBackupSnapshot, saveSystemSettings } from '../../services/backupService.js';
import { WARDS_SEED } from '../../services/domain.js';
import { getState } from '../../state/store.js';
import { esc, formatDateTime } from '../../utils/format.js';
import { toast, withLock } from '../../utils/dom.js';

export function renderSettingsView(container) {
  const s = getState();
  const isAdm = s.profile?.role === 'adm_master';
  const cfg = s.settings || {};
  const wardsList = (s.wards && s.wards.length ? s.wards : WARDS_SEED).slice();
  const firstWard = wardsList[0] || null;
  const ownPwdCardHtml = `
    <div class="card" ${isAdm ? '' : 'style="max-width:540px"'}>
      <div class="card-header">
        <div class="card-title"><i data-lucide="key-round" style="width:16px;height:16px"></i>${isAdm ? 'Alterar Senha de Acesso Institucional (ADM)' : 'Alterar Senha de Acesso Institucional'}</div>
      </div>
      <div class="card-body">
        <form id="pwd-form" class="stack-md">
          <div class="field">
            <label class="field-label">Conta Conectada</label>
            <input class="input" value="${esc(s.profile?.email || '')}" disabled />
          </div>
          <div class="field">
            <label class="field-label">Senha Atual *</label>
            <input class="input" type="password" name="currentPassword" required autocomplete="current-password" />
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label class="field-label">Nova Senha *</label>
              <input class="input" type="password" minlength="6" name="newPassword" required autocomplete="new-password" />
            </div>
            <div class="field">
              <label class="field-label">Confirmar Nova Senha *</label>
              <input class="input" type="password" minlength="6" name="confirmPassword" required autocomplete="new-password" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end">
            <button type="submit" id="btn-change-pwd" class="btn btn-primary">${isAdm ? 'Atualizar Senha do ADM' : 'Atualizar Senha'}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>${isAdm ? 'Configurações, Segurança e Backups' : 'Segurança da Conta e Conformidade'}</h2>
          <p>Parâmetros institucionais, política de PIN, prazos de alerta de validade, backups e conformidade LGPD.</p>
        </div>
      </div>

      <div class="banner banner-info">
        <div>
          <strong>Adequação à LGPD:</strong> O VFAS CONTROL destina-se exclusivamente à gestão de estoque, medicamentos e materiais hospitalares.
          Não armazene dados clínicos, prontuários ou informações pessoais de pacientes em observações ou cadastros.
        </div>
      </div>

      ${
        isAdm
          ? `
        <div class="grid grid-2">
          <div class="card">
            <div class="card-header">
              <div class="card-title"><i data-lucide="sliders-horizontal" style="width:16px;height:16px"></i>Parâmetros do Sistema e Alertas</div>
            </div>
            <div class="card-body">
              <form id="settings-form" class="stack-md">
                <div class="field">
                  <label class="field-label">Nome Institucional</label>
                  <input class="input" name="institutionName" value="${esc(cfg.institutionName || 'VFAS CONTROL')}" required />
                </div>
                <div class="field">
                  <label class="field-label">Prazos de Alerta de Validade (dias, separados por vírgula)</label>
                  <input class="input mono" name="expiryAlertDays" value="${esc((cfg.expiryAlertDays || [30, 60, 90]).join(', '))}" required />
                  <span class="field-hint">Padrão institucional: 30, 60, 90 dias antes do vencimento.</span>
                </div>
                <div class="form-grid-3">
                  <div class="field">
                    <label class="field-label">Inatividade PIN (min)</label>
                    <input class="input" type="number" min="1" max="120" name="inactivityTimeoutMinutes" value="${esc(cfg.inactivityTimeoutMinutes ?? 5)}" required />
                  </div>
                  <div class="field">
                    <label class="field-label">Tentativas PIN</label>
                    <input class="input" type="number" min="3" max="10" name="maxPinAttempts" value="${esc(cfg.maxPinAttempts ?? 5)}" required />
                  </div>
                  <div class="field">
                    <label class="field-label">Bloqueio PIN (min)</label>
                    <input class="input" type="number" min="1" max="60" name="pinLockoutMinutes" value="${esc(cfg.pinLockoutMinutes ?? 5)}" required />
                  </div>
                </div>
                <div style="display:flex;justify-content:flex-end">
                  <button type="submit" id="save-settings-btn" class="btn btn-primary">Salvar Configurações</button>
                </div>
              </form>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div class="card-title"><i data-lucide="database-backup" style="width:16px;height:16px"></i>Backup Automático e Snapshot</div>
            </div>
            <div class="card-body stack-md">
              <p class="text-muted" style="font-size:13px">
                O sistema registra backups automáticos diários em nuvem (Cloud Firestore) e permite exportar cópia integral em JSON a qualquer momento.
              </p>
              <div class="row-between" style="padding:10px 12px;background:var(--color-surface-subtle);border:1px solid var(--color-border);border-radius:var(--radius-sm)">
                <span class="text-muted">Último backup registrado:</span>
                <strong>${esc(formatDateTime(cfg.lastBackupAt))}</strong>
              </div>
              <button type="button" id="btn-manual-backup" class="btn btn-teal">
                <i data-lucide="download"></i>
                <span>Gerar e Baixar Backup Completo (JSON)</span>
              </button>
              <div class="table-wrap" style="max-height:190px;overflow:auto">
                <table class="data-table">
                  <thead><tr><th>Data/Hora</th><th>Tipo</th><th class="num">Tamanho</th><th>Responsável</th></tr></thead>
                  <tbody>
                    ${
                      s.backups.length === 0
                        ? '<tr><td colspan="4" class="text-muted" style="text-align:center">Nenhum registro de backup ainda.</td></tr>'
                        : s.backups
                            .slice(0, 10)
                            .map(
                              (b) => `
                        <tr>
                          <td class="mono">${esc(formatDateTime(b.createdAt))}</td>
                          <td><span class="badge badge-neutral">${esc(b.type)}</span></td>
                          <td class="num">${b.sizeKb} KB</td>
                          <td>${esc(b.createdBy)}</td>
                        </tr>`
                            )
                            .join('')
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      `
          : ''
      }

      ${
        isAdm
          ? `
        <div class="grid grid-2">
          ${ownPwdCardHtml}

          <div class="card">
            <div class="card-header">
              <div class="card-title"><i data-lucide="building-2" style="width:16px;height:16px"></i>Alterar Senha dos Logins das Enfermarias</div>
            </div>
            <div class="card-body">
              <form id="ward-pwd-form" class="stack-md">
                <div class="field">
                  <label class="field-label">Enfermaria / Unidade *</label>
                  <select class="select" name="wardId" id="ward-pwd-select" required>
                    ${wardsList
                      .map((w) => {
                        const email = w.authEmail || w.email || '';
                        return `<option value="${esc(w.id)}" data-email="${esc(email)}">${esc(w.code)} — ${esc(w.name)}</option>`;
                      })
                      .join('')}
                  </select>
                </div>
                <div class="field">
                  <label class="field-label">Login Institucional Selecionado</label>
                  <input class="input mono" id="ward-pwd-email" value="${esc(firstWard?.authEmail || firstWard?.email || '')}" disabled />
                </div>
                <div class="field">
                  <label class="field-label">Senha Atual da Enfermaria *</label>
                  <input class="input" type="password" name="currentPassword" required autocomplete="off" placeholder="Digite a senha atual deste setor" />
                </div>
                <div class="form-grid-2">
                  <div class="field">
                    <label class="field-label">Nova Senha *</label>
                    <input class="input" type="password" minlength="6" name="newPassword" required autocomplete="new-password" />
                  </div>
                  <div class="field">
                    <label class="field-label">Confirmar Nova Senha *</label>
                    <input class="input" type="password" minlength="6" name="confirmPassword" required autocomplete="new-password" />
                  </div>
                </div>
                <div class="field-hint">
                  Altera o acesso no Firebase Authentication sem desconectar sua sessão ADM MASTER. Requer a senha atual da enfermaria (sem Cloud Functions/Blaze ativo no projeto).
                </div>
                <div style="display:flex;justify-content:flex-end">
                  <button type="submit" id="btn-change-ward-pwd" class="btn btn-teal">Atualizar Senha da Enfermaria</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      `
          : ownPwdCardHtml
      }
    </div>
  `;

  container.querySelector('#settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const days = String(fd.get('expiryAlertDays') || '')
      .split(',')
      .map((x) => Number(x.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    await withLock('save-settings', container.querySelector('#save-settings-btn'), async () => {
      try {
        await saveSystemSettings({
          institutionName: fd.get('institutionName'),
          expiryAlertDays: days,
          inactivityTimeoutMinutes: Number(fd.get('inactivityTimeoutMinutes')),
          maxPinAttempts: Number(fd.get('maxPinAttempts')),
          pinLockoutMinutes: Number(fd.get('pinLockoutMinutes'))
        });
        toast('Configurações salvas e aplicadas em tempo real.', 'success');
      } catch (err) {
        toast(err.message, 'danger');
      }
    });
  });

  container.querySelector('#btn-manual-backup')?.addEventListener('click', async (e) => {
    await withLock('manual-backup', e.currentTarget, async () => {
      try {
        const res = await createSystemBackupSnapshot({ automatic: false });
        toast(`Backup completo gerado (${res.sizeKb} KB).`, 'success');
      } catch (err) {
        toast(err.message, 'danger');
      }
    });
  });

  container.querySelector('#pwd-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const np = String(fd.get('newPassword') || '');
    const cp = String(fd.get('confirmPassword') || '');
    if (np !== cp) {
      toast('A nova senha e a confirmação não conferem.', 'danger');
      return;
    }
    await withLock('change-pwd', container.querySelector('#btn-change-pwd'), async () => {
      try {
        await changeCurrentAccountPassword(String(fd.get('currentPassword') || ''), np);
        form.reset();
        toast('Senha institucional atualizada com sucesso.', 'success');
      } catch (err) {
        toast(err.message, 'danger');
      }
    });
  });

  const wardSelect = container.querySelector('#ward-pwd-select');
  const wardEmailInput = container.querySelector('#ward-pwd-email');
  wardSelect?.addEventListener('change', () => {
    const opt = wardSelect.selectedOptions?.[0];
    if (wardEmailInput) {
      wardEmailInput.value = opt?.dataset?.email || '';
    }
  });

  container.querySelector('#ward-pwd-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const wardId = String(fd.get('wardId') || '');
    const targetWard = wardsList.find((w) => w.id === wardId);
    const wardEmail = targetWard?.authEmail || targetWard?.email || '';
    const np = String(fd.get('newPassword') || '');
    const cp = String(fd.get('confirmPassword') || '');

    if (np !== cp) {
      toast('A nova senha da enfermaria e a confirmação não conferem.', 'danger');
      return;
    }

    await withLock('change-ward-pwd', container.querySelector('#btn-change-ward-pwd'), async () => {
      try {
        await changeWardAccountPassword({
          wardEmail,
          currentPassword: String(fd.get('currentPassword') || ''),
          newPassword: np
        });
        await addDoc(
          collection(db, 'auditLogs'),
          buildAuditPayload({
            wardId: targetWard?.id || 'ADM',
            wardName: targetWard?.name || 'Enfermaria',
            operationType: 'alteracao_senha_enfermaria',
            justification: 'Atualização administrativa de senha da unidade pelo ADM MASTER.',
            details: `Senha do login ${wardEmail} atualizada via Configurações do ADM MASTER.`
          })
        ).catch(() => {});

        form.reset();
        if (wardSelect && wardId) wardSelect.value = wardId;
        if (wardEmailInput) wardEmailInput.value = wardEmail;
        toast(`Senha do acesso ${targetWard?.code || wardId} atualizada com sucesso.`, 'success');
      } catch (err) {
        toast(err.message, 'danger');
      }
    });
  });
}

