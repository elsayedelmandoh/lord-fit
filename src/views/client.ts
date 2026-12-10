import { dayName, fmtDate, t, weekOrder } from "../i18n";
import type { Ctx, ViewResult } from "../ctx";
import { client as getClient, clientsOf, coach as getCoach, daysLeft, nutritionOf, planOf, subState, videoOf, type Client, type Coach } from "../store";
import { esc, el, icon, on, statePill } from "../ui";
import { macroBar, mealsHtml, openPlayer } from "./library";

const TABS = ["portal", "workouts", "nutrition"] as const;
type Tab = (typeof TABS)[number];

const TAB_LABEL: Record<Tab, string> = {
  portal: "nav.portal",
  workouts: "nav.workouts",
  nutrition: "nav.plan",
};

function contactLinks(co: Coach): string {
  const links: string[] = [];
  const wa = co.contacts.whatsapp.replace(/[^\d]/g, "");
  if (wa) links.push(`<a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">${icon("chat")} ${esc(t("contact.whatsapp"))}</a>`);
  if (co.contacts.instagram) links.push(`<a href="${esc(co.contacts.instagram)}" target="_blank" rel="noopener">${icon("user")} ${esc(t("contact.instagram"))}</a>`);
  if (co.contacts.email) links.push(`<a href="mailto:${esc(co.contacts.email)}">${icon("bell")} ${esc(t("contact.email"))}</a>`);
  return links.join("");
}

function reminderBanner(cl: Client): string {
  const d = daysLeft(cl.subEnd);
  if (d === 7) return `<div class="banner"><b>${esc(t("portal.reminder7"))}</b><span class="spacer"></span><span class="mono">${esc(fmtDate(cl.subEnd))}</span></div>`;
  if (d === 3) return `<div class="banner"><b>${esc(t("portal.reminder3"))}</b><span class="spacer"></span><span class="mono">${esc(fmtDate(cl.subEnd))}</span></div>`;
  if (d === 1) return `<div class="banner"><b>${esc(t("portal.reminder1"))}</b><span class="spacer"></span><span class="mono">${esc(fmtDate(cl.subEnd))}</span></div>`;
  return "";
}

export function clientView(ctx: Ctx, clientId: string, tab: Tab): ViewResult | null {
  const cl = getClient(clientId);
  if (!cl) return null;
  const co = getCoach(cl.coachId);
  if (!co) return null;

  const plan = planOf(co, cl.planId);
  const nut = nutritionOf(co, cl.nutritionId);
  const locked = subState(cl.subEnd) === "locked";
  const left = Math.max(0, daysLeft(cl.subEnd));
  const total = Math.max(1, Math.round((new Date(cl.subEnd).getTime() - new Date(cl.subStart).getTime()) / 86400000));
  const progress = Math.min(1, Math.max(0, left / total));
  const today = new Date().getDay();

  const body = el(`<div class="stack"></div>`);

  body.appendChild(
    el(`
    <div class="hero-card">
      <div class="ring" style="--p:${progress.toFixed(3)}">
        <span class="ring__inner">
          <span class="ring__num">${left}</span>
          <span class="ring__cap">${esc(t("portal.remaining"))}</span>
        </span>
      </div>
      <div style="display:grid;gap:4px">
        <span class="hero-card__name">${esc(t("portal.hello", { name: cl.name }))}</span>
        <span class="hero-card__meta">${esc(t("portal.coach", { name: co.name }))}</span>
        <span class="hero-card__meta">${esc(t("portal.endsOn", { date: fmtDate(cl.subEnd) }))}</span>
      </div>
      <div style="margin-inline-start:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        ${statePill(cl.subEnd)}
      </div>
    </div>
  `),
  );

  if (locked) {
    body.appendChild(
      el(`<div class="banner banner--bad"><b>${esc(t("portal.locked"))}</b> · ${esc(t("portal.lockedBanner", { date: fmtDate(cl.subEnd) }))}</div>`),
    );
    body.appendChild(el(`<div class="banner banner--info"><b>${esc(t("portal.lockedNote"))}</b></div>`));
  } else {
    const banner = reminderBanner(cl);
    if (banner) body.appendChild(el(banner));
  }

  body.appendChild(
    el(`
    <div class="tabs">
      ${TABS.map(
        (key) => `<button class="tab ${key === tab ? "is-on" : ""}" type="button" data-tab="${key}">${esc(t(TAB_LABEL[key]))}</button>`,
      ).join("")}
    </div>
  `),
  );

  const content = el(`<div class="stack${locked ? " locked-veil" : ""}"></div>`);
  body.appendChild(content);

  if (tab === "workouts") {
    content.appendChild(weekCard(co, plan, today));
  } else if (tab === "nutrition") {
    content.appendChild(nutritionCard(nut));
  } else {
    content.appendChild(todayCard(co, plan, today));
    const split = el(`<div class="split"></div>`);
    split.appendChild(nutritionCard(nut));
    split.appendChild(
      el(`
      <div class="card">
        <div class="card__head"><span class="card__title">${esc(t("nav.coach"))}</span></div>
        <div class="card__body stack">
          <div class="cell-name" style="gap:12px">
            <span class="avatar" style="width:42px;height:42px;border-radius:12px;font-size:15px">${esc(co.name.slice(0, 1))}</span>
            <span><b>${esc(co.name)}</b><small>${esc(co.email)}</small></span>
          </div>
          <div class="contact-links">${contactLinks(co)}</div>
          <p class="mono">${esc(t("contact.note"))}</p>
        </div>
      </div>
    `),
    );
    content.appendChild(split);
  }

  on(body, "[data-tab]", "click", (target) => ctx.go(`#/client/${cl.id}/${target.dataset.tab}`));
  on(body, "[data-play]", "click", (target) => {
    const video = videoOf(co, target.dataset.play ?? null);
    if (video) openPlayer(video);
  });

  const otherOptions = clientsOf(co.id)
    .map((c) => `<option value="${c.id}"${c.id === cl.id ? " selected" : ""}>${esc(c.name)}</option>`)
    .join("");

  return {
    title: t("nav.portal"),
    sub: `${cl.name} · ${co.name}`,
    actions: `
      ${statePill(cl.subEnd)}
      <select class="select" data-switch style="width:auto">${otherOptions}</select>
    `,
    body,
    bind: (root) => {
      on(root, "[data-switch]", "change", (target) => {
        const select = target as unknown as HTMLSelectElement;
        ctx.go(`#/client/${select.value}/portal`);
      });
    },
  };
}

function todayCard(co: Coach, plan: ReturnType<typeof planOf>, today: number): HTMLElement {
  const focus = (() => {
    if (!plan) return { day: today, items: [] as { id: string; videoId: string | null; name: string; sets: number; reps: string; rest: number }[] };
    for (let i = 0; i < 7; i += 1) {
      const d = (today + i) % 7;
      const found = plan.days.find((x) => x.day === d);
      if (found && found.items.length) return found;
    }
    return { day: today, items: [] as { id: string; videoId: string | null; name: string; sets: number; reps: string; rest: number }[] };
  })();
  const items = focus.items;
  return el(`
    <div class="card">
      <div class="card__head">
        <span class="card__title">${esc(t("portal.workout"))}</span>
        <span class="card__hint">${esc(dayName(focus.day))}</span>
      </div>
      <div class="card__body">
        ${
          items.length
            ? `<div class="grid grid--2">${items
                .map((ex) => {
                  const v = videoOf(co, ex.videoId);
                  return `<div class="ex" ${ex.videoId ? `data-play="${ex.videoId}"` : ""}>
                    <span class="ex__name">${esc(ex.name)}</span>
                    <span class="ex__spec">${ex.sets} × ${esc(ex.reps)} · ${esc(t("plans.rest"))} ${ex.rest}s</span>
                    ${v ? `<span class="mono">▶ ${esc(v.title)}</span>` : ""}
                  </div>`;
                })
                .join("")}</div>`
            : `<p class="empty">${esc(plan ? t("portal.rest") : t("portal.noPlan"))}</p>`
        }
      </div>
    </div>
  `);
}

function weekCard(co: Coach, plan: ReturnType<typeof planOf>, today: number): HTMLElement {
  if (!plan) return el(`<div class="card"><div class="card__body"><p class="empty">${esc(t("portal.noPlan"))}</p></div></div>`);
  return el(`
    <div class="card">
      <div class="card__head">
        <span class="card__title">${esc(plan.title)}</span>
        <span class="card__hint">${esc(plan.level)}</span>
        <span class="spacer"></span>
        <span class="mono">${esc(t("portal.week"))}</span>
      </div>
      <div class="card__body">
        <div class="week">
          ${weekOrder()
            .map((day) => {
              const d = plan.days.find((x) => x.day === day);
              const items = d?.items ?? [];
              return `
              <div class="daycol ${day === today ? "is-today" : ""}">
                <div class="daycol__name"><span>${esc(dayName(day))}</span><span>${day === today ? esc(t("common.today")) : ""}</span></div>
                ${items
                  .map((ex) => {
                    const v = videoOf(co, ex.videoId);
                    return `<div class="ex" ${ex.videoId ? `data-play="${ex.videoId}"` : ""}>
                      <span class="ex__name">${esc(ex.name)}</span>
                      <span class="ex__spec">${ex.sets} × ${esc(ex.reps)}</span>
                      ${v ? `<span class="mono">▶</span>` : ""}
                    </div>`;
                  })
                  .join("")}
                ${items.length ? "" : `<span class="mono">${esc(t("portal.rest"))}</span>`}
              </div>`;
            })
            .join("")}
        </div>
      </div>
    </div>
  `);
}

function nutritionCard(nut: ReturnType<typeof nutritionOf>): HTMLElement {
  if (!nut) return el(`<div class="card"><div class="card__body"><p class="empty">${esc(t("portal.noNutrition"))}</p></div></div>`);
  return el(`
    <div class="card">
      <div class="card__head">
        <span class="card__title">${esc(nut.title)}</span>
        <span class="card__hint">${esc(t("portal.totalKcal", { n: nut.kcal }))}</span>
      </div>
      <div class="card__body">
        ${macroBar(nut)}
        <div class="meals">${mealsHtml(nut)}</div>
      </div>
    </div>
  `);
}
