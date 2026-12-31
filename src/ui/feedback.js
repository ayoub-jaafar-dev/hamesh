// Hamesh — toasts and confirm dialog (DESIGN.md §4.11).

import { t, esc } from "../i18n.js";

// ---------- Toast: max 1 visible, new replaces old ----------
let toastTimer = null;
let toastRemaining = 0;
let toastStarted = 0;

function region() {
  return document.getElementById("toast-region");
}

export function hideToast() {
  clearTimeout(toastTimer);
  toastTimer = null;
  region().innerHTML = "";
}

/**
 * @param {string} message plain text
 * @param {{ action?: string, onAction?: () => void, sticky?: boolean, ms?: number }} [opts]
 */
export function showToast(message, opts = {}) {
  hideToast();
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<span class="toast-msg">${esc(message)}</span>` +
    (opts.action ? `<button type="button" class="toast-action">${esc(opts.action)}</button>` : "") +
    (opts.sticky ? `<button type="button" class="toast-close" aria-label="${esc(t("btn.close"))}">×</button>` : "");
  region().appendChild(el);
  el.querySelector(".toast-action")?.addEventListener("click", () => {
    hideToast();
    opts.onAction?.();
  });
  el.querySelector(".toast-close")?.addEventListener("click", hideToast);
  if (opts.sticky) return;

  const duration = opts.ms ?? (opts.action ? 6000 : 5000);
  const start = (ms) => {
    toastRemaining = ms;
    toastStarted = Date.now();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, ms);
  };
  const pause = () => {
    if (!toastTimer) return;
    clearTimeout(toastTimer);
    toastTimer = null;
    toastRemaining = Math.max(1000, toastRemaining - (Date.now() - toastStarted));
  };
  const resume = () => {
    if (!toastTimer && el.isConnected) start(toastRemaining);
  };
  el.addEventListener("mouseenter", pause);
  el.addEventListener("mouseleave", resume);
  el.addEventListener("focusin", pause);
  el.addEventListener("focusout", resume);
  start(duration);
}

// ---------- Confirm dialog ----------
/**
 * @param {{ title: string, body: string, ok: string, extra?: { label: string, onClick: () => void } }} o
 * @returns {Promise<boolean>}
 */
export function confirmDialog(o) {
  const dlg = document.getElementById("confirm-dialog");
  const prevFocus = document.activeElement;
  dlg.querySelector("#dialog-title").textContent = o.title;
  dlg.querySelector("#dialog-body").textContent = o.body;
  dlg.querySelector("#dialog-ok").textContent = o.ok;
  dlg.querySelector("#dialog-cancel").textContent = t("btn.cancel");
  const extra = dlg.querySelector("#dialog-extra");
  extra.innerHTML = "";
  extra.hidden = !o.extra;
  if (o.extra) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "link-btn";
    b.textContent = o.extra.label;
    b.addEventListener("click", o.extra.onClick);
    extra.appendChild(b);
  }
  dlg.returnValue = "";
  return new Promise((resolve) => {
    dlg.addEventListener(
      "close",
      () => {
        resolve(dlg.returnValue === "ok");
        if (prevFocus && prevFocus.isConnected && typeof prevFocus.focus === "function") prevFocus.focus();
      },
      { once: true },
    );
    dlg.showModal();
    dlg.querySelector("#dialog-cancel").focus();
  });
}
