import type { Lang } from "./i18n";

export interface Ctx {
  go(route: string): void;
  setLang(lang: Lang): void;
  toggleTheme(): void;
  refresh(): void;
}

export interface ViewResult {
  title: string;
  sub: string;
  actions?: string;
  body: HTMLElement;
  bind?: (root: HTMLElement) => void;
}
