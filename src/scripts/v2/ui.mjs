// Small shared UI helpers for Life-KB 2.0

export function toast(message, opts = {}) {
  const { type = 'info', timeout = 3600 } = opts;
  let host = document.getElementById('v2-toasts');
  if (!host) {
    host = document.createElement('div');
    host.id = 'v2-toasts';
    host.className = 'v2-toasts';
    host.setAttribute('aria-live', 'polite');
    document.body.appendChild(host);
  }
  const el = document.createElement('div');
  el.className = 'v2-toast' + (type ? ' v2-toast-' + type : '');
  el.textContent = message;
  while (host.children.length >= 3) host.firstElementChild.remove();
  host.appendChild(el);
  window.setTimeout(() => {
    el.classList.add('is-out');
    window.setTimeout(() => el.remove(), 300);
  }, timeout);
  return el;
}

export function openDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
}

export function closeDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

export function qs(sel, root = document) { return root.querySelector(sel); }
export function qsa(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

export function checkboxValue(el) { return !!(el && el.checked); }

export function setHtml(el, html) {
  if (el) el.innerHTML = html;
}

export function onBackdropClose(dialog) {
  if (!dialog) return;
  dialog.addEventListener('click', (ev) => {
    if (ev.target === dialog) dialog.close();
  });
}
