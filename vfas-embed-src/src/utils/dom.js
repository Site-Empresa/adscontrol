import { createIcons, icons } from 'lucide';
import { esc } from './format.js';

export function hydrateIcons(root = document) {
  createIcons({
    icons,
    root,
    attrs: {
      'stroke-width': '1.85'
    }
  });
}

export function toast(message, type = 'info', durationMs = 4200) {
  const stack = document.getElementById('toast-root');
  if (!stack) return;

  const item = document.createElement('div');
  item.className = `toast ${type}`;
  item.innerHTML = `
    <div style="flex:1;line-height:1.4">${esc(message)}</div>
    <button type="button" aria-label="Fechar" style="background:none;border:none;color:rgba(255,255,255,0.7);padding:0;font-size:15px;line-height:1">×</button>
  `;
  const closeBtn = item.querySelector('button');
  const remove = () => {
    item.remove();
  };
  closeBtn.addEventListener('click', remove);
  stack.appendChild(item);

  if (durationMs > 0) {
    setTimeout(remove, durationMs);
  }
}

let activeModalCleanup = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (activeModalCleanup) {
    activeModalCleanup();
    activeModalCleanup = null;
  }
  if (root) root.innerHTML = '';
}

export function openModal({ title, bodyHtml, footerHtml = '', size = '', onMount = null, closeOnBackdrop = true }) {
  closeModal();
  const root = document.getElementById('modal-root');
  if (!root) return null;

  const sizeClass = size === 'lg' ? 'modal-lg' : size === 'xl' ? 'modal-xl' : size === 'sm' ? 'modal-sm' : '';
  root.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-dialog ${sizeClass}">
        <div class="modal-header">
          <h3 class="modal-title">${esc(title)}</h3>
          <button type="button" class="modal-close" data-modal-close aria-label="Fechar">
            <i data-lucide="x"></i>
          </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;

  const backdrop = root.querySelector('.modal-backdrop');
  const closeBtn = root.querySelector('[data-modal-close]');
  closeBtn?.addEventListener('click', closeModal);

  if (closeOnBackdrop) {
    backdrop?.addEventListener('mousedown', (e) => {
      if (e.target === backdrop) closeModal();
    });
  }

  let extraCleanup = null;
  const onKeyDown = (e) => {
    if (e.key === 'Escape') closeModal();
  };
  document.addEventListener('keydown', onKeyDown);
  activeModalCleanup = () => {
    document.removeEventListener('keydown', onKeyDown);
    if (typeof extraCleanup === 'function') {
      try {
        extraCleanup();
      } catch {
        // ignore modal cleanup errors
      }
    }
  };

  hydrateIcons(root);
  if (typeof onMount === 'function') {
    const maybeCleanup = onMount(root.querySelector('.modal-dialog'));
    if (typeof maybeCleanup === 'function') {
      extraCleanup = maybeCleanup;
    }
  }
  return root.querySelector('.modal-dialog');
}

const activeLocks = new Set();

export async function withLock(lockKey, btnOrNull, fn) {
  if (activeLocks.has(lockKey)) return;
  activeLocks.add(lockKey);
  const prevDisabled = btnOrNull ? btnOrNull.disabled : false;
  const prevHtml = btnOrNull ? btnOrNull.innerHTML : '';
  if (btnOrNull) {
    btnOrNull.disabled = true;
    btnOrNull.dataset.loading = 'true';
  }
  try {
    return await fn();
  } finally {
    activeLocks.delete(lockKey);
    if (btnOrNull) {
      btnOrNull.disabled = prevDisabled;
      delete btnOrNull.dataset.loading;
      if (btnOrNull.innerHTML === '' && prevHtml) {
        btnOrNull.innerHTML = prevHtml;
      }
    }
  }
}

export function compressAvatarImage(file, maxSize = 180, quality = 0.8) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida ou corrompida.'));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 90000) {
          resolve(canvas.toDataURL('image/jpeg', 0.6));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function compressRequestAttachmentImage(file, maxDimension = 960, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      reject(new Error('Selecione uma imagem válida (JPG, PNG ou WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida ou corrompida.'));
      img.onload = () => {
        const renderScaled = (maxDim, q) => {
          const ratio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round((img.width || maxDim) * ratio));
          const h = Math.max(1, Math.round((img.height || maxDim) * ratio));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          return canvas.toDataURL('image/jpeg', q);
        };

        let out = renderScaled(maxDimension, quality);
        if (out.length > 230000) out = renderScaled(maxDimension, 0.62);
        if (out.length > 265000) out = renderScaled(720, 0.56);
        if (out.length > 275000) out = renderScaled(540, 0.5);
        resolve(out);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

