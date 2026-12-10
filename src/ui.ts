import { t } from "./i18n";
import { daysLeft, subState, type SubState } from "./store";

export function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function el(html: string): HTMLElement {
  const wrap = document.createElement("div");
  wrap.innerHTML = html.trim();
  return wrap.firstElementChild as HTMLElement;
}

export function qs<T extends Element = HTMLElement>(root: ParentNode, sel: string): T {
  const found = root.querySelector(sel);
  if (!found) throw new Error(`missing element: ${sel}`);
  return found as T;
}

export function qsa(root: ParentNode, sel: string): HTMLElement[] {
  return Array.from(root.querySelectorAll(sel)) as HTMLElement[];
}

export function on<K extends keyof HTMLElementEventMap>(
  root: ParentNode,
  sel: string,
  event: K,
  handler: (target: HTMLElement, ev: HTMLElementEventMap[K]) => void,
): void {
  root.addEventListener(event, (ev) => {
    const target = (ev.target as HTMLElement | null)?.closest(sel);
    if (target && root.contains(target)) handler(target as HTMLElement, ev as HTMLElementEventMap[K]);
  });
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0] ?? "").join("");
}

export function avatar(name: string): string {
  return `<span class="avatar">${esc(initials(name))}</span>`;
}

const STATE_LABEL: Record<SubState, string> = {
  active: "common.active",
  ending: "common.ending",
  locked: "common.expired",
};

const STATE_CLASS: Record<SubState, string> = {
  active: "pill--good",
  ending: "pill--warn",
  locked: "pill--bad",
};

export function statePill(endIso: string): string {
  const state = subState(endIso);
  const left = daysLeft(endIso);
  const label = state === "locked" ? t(STATE_LABEL.locked) : `${t(STATE_LABEL[state])} · ${left}`;
  return `<span class="pill ${STATE_CLASS[state]}">${esc(label)}</span>`;
}

export function toast(message: string): void {
  document.querySelectorAll(".toast").forEach((n) => n.remove());
  const node = el(`<div class="toast">${esc(message)}</div>`);
  document.body.appendChild(node);
  window.setTimeout(() => node.remove(), 2200);
}

export interface ModalOptions {
  title: string;
  body: string;
  footer?: string;
  width?: number;
}

export function openModal(opts: ModalOptions): { root: HTMLElement; close: () => void } {
  const overlay = el(`
    <div class="overlay">
      <div class="modal" role="dialog" aria-modal="true" style="width:min(${opts.width ?? 560}px, 100%)">
        <div class="modal__head">
          <span class="modal__title">${esc(opts.title)}</span>
          <button class="x" type="button" data-close aria-label="${esc(t("common.close"))}">&times;</button>
        </div>
        <div class="modal__body">${opts.body}</div>
        ${opts.footer ? `<div class="modal__foot">${opts.footer}</div>` : ""}
      </div>
    </div>
  `);
  const close = () => {
    overlay.remove();
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === "Escape") close();
  };
  overlay.addEventListener("click", (ev) => {
    const target = ev.target as HTMLElement;
    if (target === overlay || target.closest("[data-close]")) close();
  });
  document.addEventListener("keydown", onKey);
  document.body.appendChild(overlay);
  return { root: overlay, close };
}

const ICONS: Record<string, string> = {
  grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/>',
  video: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 13 6 4V7l-6 4z"/>',
  calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/>',
  apple: '<path d="M12 8c0-2 1.5-4 4-4"/><path d="M7 8c2.5 0 3.5 1 5 1s2.5-1 5-1c2 0 3 2 3 4 0 4-3 9-5 9-1 0-2-1-3-1s-2 1-3 1c-2 0-5-5-5-9 0-2 1-4 3-4z"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 9 9 0 0 1-3.9-.9L3 21l1.9-4.6a8.3 8.3 0 0 1-1-4A8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
};

export function icon(name: keyof typeof ICONS | string): string {
  return `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] ?? ""}</svg>`;
}

export function posterClass(tag: string): string {
  return `poster poster--${tag}`;
}

export function ytThumb(yt: string): string {
  return `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`;
}
