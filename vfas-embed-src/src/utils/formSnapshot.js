/**
 * Captura valores atuais dos formulários renderizados dentro de `rootEl`
 * antes de uma re-renderização reativa em tempo real.
 */
export function captureFormSnapshot(rootEl) {
  if (!rootEl) return null;
  const active = typeof document !== 'undefined' ? document.activeElement : null;
  const activeId = active?.id || '';
  const activeName = active?.name || '';
  const selStart = typeof active?.selectionStart === 'number' ? active.selectionStart : null;
  const selEnd = typeof active?.selectionEnd === 'number' ? active.selectionEnd : null;

  const forms = {};
  rootEl.querySelectorAll('form[id]').forEach((f) => {
    const entries = {};
    f.querySelectorAll('input[name], select[name], textarea[name]').forEach((el) => {
      if (el.type === 'checkbox') entries[el.name] = el.checked;
      else entries[el.name] = el.value;
    });
    forms[f.id] = entries;
  });

  return { activeId, activeName, selStart, selEnd, forms };
}

/**
 * Restaura valores do formulário após atualização em tempo real sem sobrescrever
 * seletores recém-populados com vazio ("") ou opções inexistentes, e re-disparando
 * eventos `change` em cascata para atualizar lotes, ações e validações.
 */
export function restoreFormSnapshot(rootEl, snap, { modalOpen = false } = {}) {
  if (!rootEl || !snap) return;

  for (const [formId, entries] of Object.entries(snap.forms || {})) {
    const escapedFormId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(formId) : formId;
    const form = rootEl.querySelector(`form#${escapedFormId}`);
    if (!form) continue;

    for (const [name, val] of Object.entries(entries || {})) {
      const escapedName = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(name) : name;
      const el = form.querySelector(`[name="${escapedName}"]`);
      if (!el || el.type === 'password') continue;

      if (el.type === 'checkbox') {
        const nextChecked = Boolean(val);
        if (el.checked !== nextChecked) {
          el.checked = nextChecked;
          if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') {
            el.dispatchEvent(new Event('change', { bubbles: false }));
          }
        }
        continue;
      }

      if (val === undefined || val === null) continue;

      if (el.tagName === 'SELECT') {
        const strVal = String(val);
        // Nunca sobrescreve um <select> com valor vazio ("") ou opção indisponível
        // (ex.: lote chegou em tempo real depois que o item estava zerado).
        if (strVal === '') continue;
        const hasOption = Array.from(el.options || []).some((opt) => opt.value === strVal);
        if (!hasOption) continue;

        if (el.value !== strVal) {
          el.value = strVal;
          if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') {
            el.dispatchEvent(new Event('change', { bubbles: false }));
          }
        }
        continue;
      }

      if (el.tagName === 'INPUT' && el.type === 'number' && el.min !== '' && String(val) !== '') {
        const numVal = Number(val);
        const minVal = Number(el.min);
        if (Number.isFinite(numVal) && Number.isFinite(minVal) && numVal < minVal) {
          continue;
        }
      }

      el.value = val;
    }
  }

  if (!modalOpen && snap.activeId) {
    const escapedId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(snap.activeId) : snap.activeId;
    const target = rootEl.querySelector(`#${escapedId}`);
    if (target && typeof target.focus === 'function') {
      target.focus({ preventScroll: true });
      if (snap.selStart !== null && typeof target.setSelectionRange === 'function') {
        try {
          target.setSelectionRange(snap.selStart, snap.selEnd ?? snap.selStart);
        } catch {
          // ignore non-text inputs
        }
      }
    }
  }
}
