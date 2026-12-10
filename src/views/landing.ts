import { getLang, t } from "../i18n";
import type { Ctx } from "../ctx";
import { coaches, clientsOf } from "../store";
import { el, esc, icon, on } from "../ui";

export function brandBlock(role?: string): string {
  return `
    <div class="brand">
      <span class="brand__mark">L</span>
      <span>
        <span class="brand__name">${t("brand.name")}<span>${t("brand.suffix")}</span></span>
        ${role ? `<span class="brand__role">${esc(role)}</span>` : `<span class="brand__role">${esc(t("brand.tagline"))}</span>`}
      </span>
    </div>
  `;
}

export function landingView(ctx: Ctx): HTMLElement {
  const coachOptions = coaches()
    .map((c) => `<option value="${c.id}">${esc(c.name)}</option>`)
    .join("");
  const clientOptions = coaches()
    .map((c) =>
      clientsOf(c.id)
        .map((cl) => `<option value="${cl.id}">${esc(cl.name)} — ${esc(c.name)}</option>`)
        .join(""),
    )
    .join("");

  const node = el(`
    <div class="landing">
      <header class="landing__top">
        ${brandBlock()}
        <div style="margin-inline-start:auto;display:flex;gap:8px;align-items:center">
          <div class="seg">
            <button type="button" data-lang="ar" class="${getLang() === "ar" ? "is-on" : ""}">AR</button>
            <button type="button" data-lang="en" class="${getLang() === "en" ? "is-on" : ""}">EN</button>
          </div>
          <button class="btn btn--quiet" type="button" data-theme>${getLang() === "ar" ? "الوضع" : "Theme"}</button>
        </div>
      </header>

      <main class="landing__body">
        <div class="stack" style="gap:14px">
          <p class="landing__eyebrow">${esc(t("landing.eyebrow"))}</p>
          <h1 class="landing__title">${esc(t("landing.title"))}</h1>
          <p class="landing__lede">${esc(t("landing.lede"))}</p>
        </div>

        <div class="roles">
          <button class="role" type="button" data-go="#/owner">
            <span class="role__n">01 · ${esc(t("role.owner"))}</span>
            <span class="role__title">${esc(t("landing.owner.title"))}</span>
            <span class="role__desc">${esc(t("landing.owner.desc"))}</span>
            <button class="btn btn--primary" type="button" style="justify-content:center;margin-top:auto">${esc(t("landing.open"))}</button>
          </button>

          <div class="role" data-go-coach>
            <span class="role__n">02 · ${esc(t("role.coach"))}</span>
            <span class="role__title">${esc(t("landing.coach.title"))}</span>
            <span class="role__desc">${esc(t("landing.coach.desc"))}</span>
            <select class="select" data-coach-select style="margin-top:auto">${coachOptions}</select>
            <button class="btn btn--primary" type="button" data-open-coach style="justify-content:center">${esc(t("landing.open"))}</button>
          </div>

          <div class="role" data-go-client>
            <span class="role__n">03 · ${esc(t("role.client"))}</span>
            <span class="role__title">${esc(t("landing.client.title"))}</span>
            <span class="role__desc">${esc(t("landing.client.desc"))}</span>
            <select class="select" data-client-select style="margin-top:auto">${clientOptions}</select>
            <button class="btn btn--primary" type="button" data-open-client style="justify-content:center">${esc(t("landing.open"))}</button>
          </div>
        </div>

        <div class="features">
          ${[
            ["f1", "bolt"],
            ["f2", "grid"],
            ["f3", "user"],
            ["f4", "bell"],
          ]
            .map(
              ([k, ic]) => `
            <div class="feature">
              <span style="color:var(--accent-text);display:inline-flex;margin-bottom:8px">${icon(ic)}</span>
              <b>${esc(t(`landing.${k}.t`))}</b>
              <span>${esc(t(`landing.${k}.d`))}</span>
            </div>`,
            )
            .join("")}
        </div>
      </main>

      <footer class="landing__foot">
        ${brandBlock()}
        <span style="margin-inline-start:auto">${esc(t("landing.foot"))}</span>
      </footer>
    </div>
  `);

  on(node, "[data-go]", "click", (target) => ctx.go(target.dataset.go ?? "#/"));
  on(node, "[data-lang]", "click", (target) => ctx.setLang(target.dataset.lang === "en" ? "en" : "ar"));
  on(node, "[data-theme]", "click", () => ctx.toggleTheme());
  on(node, "[data-open-coach]", "click", () => {
    const select = node.querySelector("[data-coach-select]") as HTMLSelectElement | null;
    ctx.go(`#/coach/${select?.value ?? coaches()[0].id}`);
  });
  on(node, "[data-open-client]", "click", () => {
    const select = node.querySelector("[data-client-select]") as HTMLSelectElement | null;
    const first = clientsOf(coaches()[0].id)[0];
    ctx.go(`#/client/${select?.value ?? first?.id ?? ""}`);
  });

  return node;
}
