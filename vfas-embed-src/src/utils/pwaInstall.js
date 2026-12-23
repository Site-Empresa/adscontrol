import { esc } from './format.js';
import { hydrateIcons, openModal, toast } from './dom.js';

let deferredPrompt = null;
let installed = false;
const listeners = new Set();

function notifyInstallListeners() {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

export function isAppStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator?.standalone === true ||
    installed
  );
}

export function initPwaInstall() {
  if (typeof window === 'undefined') return;

  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notifyInstallListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installed = true;
    toast('Aplicativo VFAS CONTROL instalado com sucesso!', 'success');
    notifyInstallListeners();
  });
}

export function onPwaStateChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function promptInstallApp() {
  if (isAppStandalone()) {
    toast('Você já está utilizando o aplicativo VFAS CONTROL instalado.', 'info');
    return;
  }

  if (deferredPrompt) {
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        deferredPrompt = null;
        notifyInstallListeners();
        return;
      }
    } catch {
      // fall through to guided install modal
    }
  }

  const ua = navigator.userAgent || '';
  const isIos = /iphone|ipad|ipod/i.test(ua);
  const isAndroid = /android/i.test(ua);

  const stepsHtml = isIos
    ? `
      <ol class="stack-sm" style="padding-left:18px;margin:0;font-size:13.5px;color:var(--color-text-secondary)">
        <li>Toque no ícone <strong>Compartilhar</strong> (quadrado com seta para cima) na barra do Safari.</li>
        <li>Role as opções e toque em <strong>"Adicionar à Tela de Início"</strong>.</li>
        <li>Confirme tocando em <strong>Adicionar</strong> para abrir o VFAS CONTROL como app.</li>
      </ol>
    `
    : isAndroid
      ? `
        <ol class="stack-sm" style="padding-left:18px;margin:0;font-size:13.5px;color:var(--color-text-secondary)">
          <li>Toque no menu <strong>⋮</strong> (três pontinhos) no canto superior direito do Chrome.</li>
          <li>Toque em <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.</li>
          <li>Confirme em <strong>Instalar</strong> para criar o ícone direto do VFAS CONTROL.</li>
        </ol>
      `
      : `
        <ol class="stack-sm" style="padding-left:18px;margin:0;font-size:13.5px;color:var(--color-text-secondary)">
          <li>No Google Chrome ou Microsoft Edge, clique no ícone de <strong>Instalar aplicativo (⊕)</strong> no lado direito da barra de endereço; ou abra o menu <strong>⋮ / ⋯</strong> &gt; <strong>Salvar e compartilhar</strong> &gt; <strong>Instalar VFAS CONTROL</strong>.</li>
          <li>Confirme clicando em <strong>Instalar</strong>.</li>
          <li>O atalho do <strong>VFAS CONTROL</strong> será criado automaticamente na sua <strong>Área de Trabalho</strong>.</li>
        </ol>
      `;

  openModal({
    title: 'Baixar / Instalar App VFAS CONTROL',
    size: 'sm',
    bodyHtml: `
      <div class="stack-md">
        <div style="display:flex;align-items:center;gap:12px">
          <img src="/vfas-logo.jpg" alt="VFAS CONTROL" style="width:52px;height:52px;border-radius:50%;border:1px solid var(--color-border);object-fit:cover" />
          <div>
            <div style="font-weight:700;font-size:15px;color:var(--color-navy-deep)">VFAS CONTROL</div>
            <div class="text-muted" style="font-size:12.5px">Aplicativo rápido para Área de Trabalho e Celular</div>
          </div>
        </div>
        ${stepsHtml}
        <div class="field-hint" style="background:var(--color-surface-subtle);padding:9px 11px;border-radius:var(--radius-sm);border:1px solid var(--color-border)">
          Endereço do app: <span class="mono">${esc(window.location.origin)}</span>
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="copy-app-url-btn">
        <i data-lucide="copy"></i>
        <span>Copiar Link</span>
      </button>
      <button type="button" class="btn btn-primary" data-modal-close>Entendi</button>
    `,
    onMount: (dlg) => {
      hydrateIcons(dlg);
      dlg.querySelector('#copy-app-url-btn')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(window.location.origin);
          toast('Link copiado!', 'success');
        } catch {
          toast('Copie o link exibido acima.', 'info');
        }
      });
    }
  });
}
