import "./styles.css";
import { getLang, setLang, t, type Lang } from "./i18n";
import type { Ctx, ViewResult } from "./ctx";
import { brandBlock, landingView } from "./views/landing";
import { ownerView } from "./views/owner";
import { coachView } from "./views/coach";
import { clientView } from "./views/client";
import { coach as getCoach, client as getClient, coaches, clientsOf, getDB, subscribe, syncReminders } from "./store";
import { esc, icon, on, qs } from "./ui";

const LANG_KEY = "lordfit.lang";
const THEME_KEY = "lordfit.theme";

type Route =
  | { name: "landing" }
  | { name: "owner" }
  | { name: "coach"; coachId: string; tab: "overview" | "library" | "plans" | "nutrition" | "clients" | "contact" }
  | { name: "client"; clientId: string; tab: "portal" | "workouts" | "nutrition" };

function parseRoute(): Route {
  const hash = window.location.hash.replace(/^#\/?/, "");
  const parts = hash.split("/").filter(Boolean);
  if (parts[0] === "owner") return { name: "owner" };
  if (parts[0] === "coach" && parts[1]) {
    const tab = (parts[2] ?? "overview") as "overview" | "library" | "plans" | "nutrition" | "clients" | "contact";
    return { name: "coach", coachId: parts[1], tab };
  }
  if (parts[0] === "client" && parts[1]) {
    const tab = (parts[2] ?? "portal") as "portal" | "workouts" | "nutrition";
    return { name: "client", clientId: parts[1], tab };
  }
  return { name: "landing" };
}

const ctx: Ctx = {
  go: (route: string) => {
    if (window.location.hash === route) render();
    else window.location.hash = route;
  },
  setLang: (lang: Lang) => {
    setLang(lang);
    localStorage.setItem(LANG_KEY, lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    render();
  },
  toggleTheme: () => {
    const current = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    const next = current === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    localStorage.setItem(THEME_KEY, next);
    render();
  },
  refresh: () => render(),
};

function boot(): void {
  const storedLang = (localStorage.getItem(LANG_KEY) as Lang | null) ?? "ar";
  setLang(storedLang);
  document.documentElement.lang = storedLang;
  document.documentElement.dir = storedLang === "ar" ? "rtl" : "ltr";
  const storedTheme = localStorage.getItem(THEME_KEY);
  if (storedTheme === "light" || storedTheme === "dark") document.documentElement.dataset.theme = storedTheme;
  syncReminders();
  window.addEventListener("hashchange", render);
  render();
}

function rail(route: Route): string {
  const db = getDB();
  const firstCoach = db.coaches[0]?.id ?? "";
  const firstClient = db.clients[0]?.id ?? "";
  const items: Array<{ label: string; href: string; ic: string; active: boolean; count?: number }> = [];

  if (route.name === "owner" || route.name === "landing") {
    items.push({ label: t("owner.title"), href: "#/owner", ic: "grid", active: route.name === "owner", count: db.coaches.length });
  }
  if (route.name === "coach") {
    const co = getCoach(route.coachId);
    const tabs: Array<["overview" | "library" | "plans" | "nutrition" | "clients" | "contact", string, string]> = [
      ["overview", "nav.overview", "grid"],
      ["library", "nav.library", "video"],
      ["plans", "nav.plans", "calendar"],
      ["nutrition", "nav.nutrition", "apple"],
      ["clients", "nav.clients", "users"],
      ["contact", "nav.contact", "chat"],
    ];
    for (const [key, label, ic] of tabs) {
      items.push({
        label: t(label),
        href: `#/coach/${route.coachId}/${key}`,
        ic,
        active: route.tab === key,
        count: key === "clients" ? (co ? clientsOf(co.id).length : undefined) : key === "library" ? co?.videos.length : key === "plans" ? co?.plans.length : undefined,
      });
    }
  }
  if (route.name === "client") {
    items.push({ label: t("nav.portal"), href: `#/client/${route.clientId}/portal`, ic: "grid", active: route.tab === "portal" });
    items.push({ label: t("nav.workouts"), href: `#/client/${route.clientId}/workouts`, ic: "calendar", active: route.tab === "workouts" });
    items.push({ label: t("nav.plan"), href: `#/client/${route.clientId}/nutrition`, ic: "apple", active: route.tab === "nutrition" });
  }

  const roleLabel =
    route.name === "owner" ? t("role.owner") : route.name === "coach" ? t("role.coach") : route.name === "client" ? t("role.client") : t("brand.tagline");

  return `
    <aside class="rail">
      ${brandBlock(roleLabel)}
      <nav class="nav">
        <span class="nav__label">${esc(route.name === "landing" ? t("role.owner") : roleLabel)}</span>
        ${items
          .map(
            (it) => `
          <a class="nav__item ${it.active ? "is-active" : ""}" href="${it.href}">
            <span class="ico">${icon(it.ic)}</span>
            <span>${esc(it.label)}</span>
            ${it.count !== undefined ? `<span class="nav__count">${it.count}</span>` : ""}
          </a>`,
          )
          .join("")}
        <span class="nav__label nav__switch" style="margin-top:14px">${esc(t("nav.switch"))}</span>
        <a class="nav__item nav__switch" href="#/"><span class="ico">${icon("bolt")}</span><span>${esc(t("landing.open"))}</span></a>
        <a class="nav__item nav__switch" href="#/coach/${firstCoach}/overview"><span class="ico">${icon("users")}</span><span>${esc(t("role.coach"))}</span></a>
        <a class="nav__item nav__switch" href="#/client/${firstClient}/portal"><span class="ico">${icon("user")}</span><span>${esc(t("role.client"))}</span></a>
      </nav>
      <div class="rail__foot">
        <div class="seg">
          <button type="button" data-lang="ar" class="${getLang() === "ar" ? "is-on" : ""}">AR</button>
          <button type="button" data-lang="en" class="${getLang() === "en" ? "is-on" : ""}">EN</button>
        </div>
        <button class="btn btn--quiet" type="button" data-theme aria-label="${getLang() === "ar" ? "الوضع الليلي والنهاري" : "Dark and light mode"}">◐ <span class="theme-label">${getLang() === "ar" ? "الوضع" : "Theme"}</span></button>
      </div>
    </aside>
  `;
}

function render(): void {
  const route = parseRoute();
  const app = document.getElementById("app");
  if (!app) return;

  if (route.name === "landing") {
    app.innerHTML = "";
    app.appendChild(landingView(ctx));
    return;
  }

  let view: ViewResult | null = null;
  if (route.name === "owner") view = ownerView(ctx);
  else if (route.name === "coach") view = coachView(ctx, route.coachId, route.tab);
  else if (route.name === "client") view = clientView(ctx, route.clientId, route.tab);

  if (!view) {
    window.location.hash = "#/";
    return;
  }

  app.innerHTML = `
    <div class="shell">
      ${rail(route)}
      <main class="main">
        <header class="topbar">
          <div>
            <h1 class="topbar__title">${esc(view.title)}</h1>
            <p class="topbar__sub">${esc(view.sub)}</p>
          </div>
          <div class="topbar__actions">${view.actions ?? ""}</div>
        </header>
        <div class="view" id="view-root"></div>
      </main>
    </div>
  `;

  const viewRoot = qs(document, "#view-root");
  viewRoot.appendChild(view.body);
  view.bind?.(viewRoot);

  on(app, "[data-lang]", "click", (target) => ctx.setLang(target.dataset.lang === "en" ? "en" : "ar"));
  on(app, "[data-theme]", "click", () => ctx.toggleTheme());
}

subscribe(() => {
  /* mutations call ctx.refresh explicitly; keep the subscription so future listeners can hook in */
});

boot();

export { ctx, getCoach, getClient, coaches, clientsOf };
