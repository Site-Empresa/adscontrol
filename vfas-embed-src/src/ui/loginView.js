import { loginWithEmailPassword } from '../firebase/auth.js';
import { WARDS_SEED } from '../services/domain.js';
import { esc } from '../utils/format.js';
import { hydrateIcons, toast, withLock } from '../utils/dom.js';
import { isAppStandalone, promptInstallApp } from '../utils/pwaInstall.js';

const WARD_LOGIN_SUBTITLES = {
  'enf-01': 'Karla Jussana Lima de Almeida',
  'enf-02': 'Alexandre do Nascimento Salomão',
  'enf-03': 'Antônio Gualberto de Freitas',
  'enf-04': 'Diego Luiz Lima de Medeiros',
  'enf-05': 'Lucicarlos Cavalcanti Moura',
  'enf-06': 'Thyago Lima de Medeiros',
  'enf-07': 'Francisco Canindé de Lima Rodrigues'
};

const ACCESS_PROFILES = [
  { id: 'adm', label: 'ADM MASTER', sub: 'Administração Geral', email: 'admmaster@sigehospitalar.local', icon: 'shield-check' },
  ...WARDS_SEED.map((w) => ({
    id: w.id,
    label: w.code,
    sub: WARD_LOGIN_SUBTITLES[w.id] || w.name,
    email: w.email,
    icon: 'building-2'
  }))
];

export function renderLoginView(root) {
  let selectedId = 'adm';

  root.innerHTML = `
    <div class="login-page">
      <section class="login-brand-panel">
        <div>
          <div class="login-brand-head">
            <img src="/vfas-logo.jpg" alt="VFAS CONTROL" class="login-brand-logo" />
            <div>
              <div class="login-brand-title">VFAS CONTROL</div>
              <div style="font-size:12px;color:rgba(255,255,255,0.68)">Vital Family • Gestão Integrada de Estoque Hospitalar</div>
            </div>
          </div>
        </div>

        <div class="login-hero">
          <h1>Controle institucional de medicamentos e materiais por enfermaria.</h1>
          <p>
            Plataforma em tempo real conectada ao Firebase para rastreabilidade completa de saldos, lotes,
            validades pós-abertura, consumo por plantão e auditoria hospitalar.
          </p>
          <div class="login-feature-list">
            <div class="login-feature-item">
              <i data-lucide="lock" style="width:16px;height:16px;color:#5EC2D6"></i>
              <span>Isolamento rigoroso entre as 7 enfermarias no banco de dados</span>
            </div>
            <div class="login-feature-item">
              <i data-lucide="activity" style="width:16px;height:16px;color:#5EC2D6"></i>
              <span>Sincronização instantânea de estoques, alertas e reposições</span>
            </div>
            <div class="login-feature-item">
              <i data-lucide="user-check" style="width:16px;height:16px;color:#5EC2D6"></i>
              <span>Identificação individual das técnicas por PIN de 4 dígitos</span>
            </div>
            <div class="login-feature-item">
              <i data-lucide="file-check-2" style="width:16px;height:16px;color:#5EC2D6"></i>
              <span>Trilha de auditoria imutável e adequação à LGPD</span>
            </div>
          </div>
        </div>

        <div style="font-size:12px;color:rgba(255,255,255,0.52)">
          Exclusivo para gestão de materiais e estoque hospitalar — sem dados clínicos ou pessoais de pacientes.
        </div>
      </section>

      <section class="login-form-panel">
        <div class="login-card">
          <div style="margin-bottom:18px">
            <h2 style="font-size:20px;font-weight:700">Acesso Institucional</h2>
            <p class="text-muted" style="font-size:13px;margin-top:4px">
              Selecione o setor ou informe as credenciais do acesso autorizado.
            </p>
          </div>

          <div class="login-access-grid" id="access-selector">
            ${ACCESS_PROFILES.map(
    (p) => `
              <button type="button" class="access-chip ${p.id === selectedId ? 'selected' : ''}" data-access-id="${esc(p.id)}" data-email="${esc(p.email)}">
                <i data-lucide="${p.icon}" style="width:14px;height:14px;flex-shrink:0"></i>
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.label)}</span>
              </button>
            `
  ).join('')}
          </div>

          <form id="login-form" class="stack-md">
            <div class="field">
              <label class="field-label" for="login-email">E-mail Institucional</label>
              <input id="login-email" class="input" type="email" required autocomplete="username" value="${esc(ACCESS_PROFILES[0].email)}" />
            </div>

            <div class="field">
              <label class="field-label" for="login-password">Senha de Acesso</label>
              <input id="login-password" class="input" type="password" required autocomplete="current-password" placeholder="Digite sua senha" />
            </div>

            <div id="login-error" class="banner banner-danger" style="display:none"></div>

            <button type="submit" id="login-submit-btn" class="btn btn-primary btn-lg" style="width:100%">
              <i data-lucide="log-in"></i>
              <span>Entrar no Sistema</span>
            </button>
          </form>

          ${!isAppStandalone()
      ? `
            <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--color-border);display:flex;justify-content:center">
              <button type="button" id="login-install-app-btn" class="btn btn-secondary btn-sm" style="width:100%">
                <i data-lucide="download"></i>
                <span>Baixar App VFAS CONTROL (PC / Celular)</span>
              </button>
            </div>
          `
      : ''}
        </div>
      </section>
    </div>
  `;

  hydrateIcons(root);

  const emailInput = root.querySelector('#login-email');
  const pwdInput = root.querySelector('#login-password');
  const errBox = root.querySelector('#login-error');
  const submitBtn = root.querySelector('#login-submit-btn');

  root.querySelector('#login-install-app-btn')?.addEventListener('click', () => {
    promptInstallApp();
  });

  root.querySelectorAll('[data-access-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedId = btn.dataset.accessId;
      root.querySelectorAll('[data-access-id]').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      emailInput.value = btn.dataset.email || '';
      errBox.style.display = 'none';
      pwdInput.focus();
    });
  });

  root.querySelector('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.style.display = 'none';
    await withLock('login', submitBtn, async () => {
      try {
        await loginWithEmailPassword(emailInput.value, pwdInput.value);
        toast('Sessão autenticada com sucesso.', 'success');
      } catch (err) {
        let msg = err?.message || 'Falha ao autenticar.';
        if (err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password' || err?.code === 'auth/user-not-found') {
          msg = 'Credenciais inválidas para este acesso institucional.';
        } else if (err?.code === 'auth/too-many-requests') {
          msg = 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
        }
        errBox.textContent = msg;
        errBox.style.display = 'flex';
      }
    });
  });
}

