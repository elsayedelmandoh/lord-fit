import { dayName, fmtDate, getLang, t } from "../i18n";
import type { Ctx, ViewResult } from "../ctx";
import {
  addClient,
  assignClient,
  client as getClient,
  clientsOf,
  coach as getCoach,
  daysLeft,
  dueReminders,
  extendClient,
  getDB,
  planOf,
  removeClient,
  setContacts,
  subState,
  type Client,
  type Coach,
} from "../store";
import { avatar, esc, el, on, openModal, qs, statePill, toast } from "../ui";
import { libraryTab, mealsHtml, nutritionTab, plansTab, videoCard, openPlayer, macroBar } from "./library";

const TABS = ["overview", "library", "plans", "nutrition", "clients", "contact"] as const;
type Tab = (typeof TABS)[number];

const TAB_LABEL: Record<Tab, string> = {
  overview: "nav.overview",
  library: "nav.library",
  plans: "nav.plans",
  nutrition: "nav.nutrition",
  clients: "nav.clients",
  contact: "nav.contact",
};

export function coachView(ctx: Ctx, coachId: string, tab: Tab): ViewResult | null {
  const co = getCoach(coachId);
  if (!co) return null;
  const readOnly = co.status === "suspended" || daysLeft(co.subEnd) <= 0;
  const clients = clientsOf(co.id);
  const reminders = dueReminders(co.id);
  const db = getDB();
  const mine = new Set<string>([co.name, ...clients.map((c) => c.name)]);
  const activity = db.log.filter((l) => mine.has(l.subject)).slice(0, 7);

  const body = el(`<div class="stack"></div>`);

  const hero = el(`
    <div class="hero-card">
      <div class="ring" style="--p:${Math.min(1, Math.max(0, (Date.now() - new Date(co.subStart).getTime()) / Math.max(1, new Date(co.subEnd).getTime() - new Date(co.subStart).getTime()))).toFixed(3)}">
        <span class="ring__inner">
          <span class="ring__num">${Math.max(0, daysLeft(co.subEnd))}</span>
          <span class="ring__cap">${esc(t("common.days"))}</span>
        </span>
      </div>
      <div style="display:grid;gap:4px">
        <span class="hero-card__name">${esc(co.name)}</span>
        <span class="hero-card__meta">${esc(co.email)} · ${esc(t("coach.plan", { plan: t(`plan.${co.plan}`) }))}</span>
        <span class="hero-card__meta">${esc(fmtDate(co.subStart))} → ${esc(fmtDate(co.subEnd))}</span>
      </div>
      <div style="margin-inline-start:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        ${statePill(co.subEnd)}
        <span class="pill pill--muted">${esc(t("coach.cap", { n: clients.length, max: co.maxClients }))}</span>
      </div>
    </div>
  `);
  body.appendChild(hero);

  if (readOnly) {
    body.appendChild(
      el(`<div class="banner banner--bad"><b>${esc(co.status === "suspended" ? t("coach.suspended") : t("coach.expired"))}</b></div>`),
    );
  } else if (reminders.some((r) => r.kind === "coach")) {
    const days = reminders.find((r) => r.kind === "coach")?.days ?? 0;
    body.appendChild(el(`<div class="banner"><b>${esc(t("reminder.coachBanner", { n: days }))}</b></div>`));
  }

  const tabs = el(`
    <div class="tabs">
      ${TABS.map(
        (key) => `<button class="tab ${key === tab ? "is-on" : ""}" type="button" data-tab="${key}">${esc(t(TAB_LABEL[key]))}</button>`,
      ).join("")}
    </div>
  `);
  body.appendChild(tabs);

  const content = el(`<div class="stack"></div>`);
  body.appendChild(content);

  if (tab === "library") content.appendChild(libraryTab(ctx, co, readOnly));
  else if (tab === "plans") content.appendChild(plansTab(ctx, co, readOnly));
  else if (tab === "nutrition") content.appendChild(nutritionTab(ctx, co, readOnly));
  else if (tab === "clients") content.appendChild(clientsTab(ctx, co, clients, readOnly));
  else if (tab === "contact") content.appendChild(contactTab(ctx, co, readOnly));
  else content.appendChild(overviewTab(ctx, co, clients, reminders, activity));

  on(body, "[data-tab]", "click", (target) => ctx.go(`#/coach/${co.id}/${target.dataset.tab}`));

  const otherOptions = getDB()
    .coaches.map((c) => `<option value="${c.id}"${c.id === co.id ? " selected" : ""}>${esc(c.name)}</option>`)
    .join("");

  return {
    title: co.name,
    sub: t("coach.sub"),
    actions: `
      <span class="pill pill--muted">${esc(t("coach.cap", { n: clients.length, max: co.maxClients }))}</span>
      <select class="select" data-switch style="width:auto">${otherOptions}</select>
    `,
    body,
    bind: (root) => {
      on(root, "[data-switch]", "change", (target) => {
        const select = target as unknown as HTMLSelectElement;
        ctx.go(`#/coach/${select.value}/overview`);
      });
    },
  };
}

function overviewTab(
  ctx: Ctx,
  co: Coach,
  clients: Client[],
  reminders: ReturnType<typeof dueReminders>,
  activity: { id: string; ts: string; kind: string; subject: string; note: string }[],
): HTMLElement {
  const ending = clients.filter((c) => subState(c.subEnd) === "ending").length;
  const today = new Date().getDay();
  const firstPlan = co.plans[0];
  const focus = (() => {
    if (!firstPlan) return { day: today, items: [] as { id: string; videoId: string | null; name: string; sets: number; reps: string; rest: number }[] };
    for (let i = 0; i < 7; i += 1) {
      const d = (today + i) % 7;
      const found = firstPlan.days.find((x) => x.day === d);
      if (found && found.items.length) return found;
    }
    return { day: today, items: [] as { id: string; videoId: string | null; name: string; sets: number; reps: string; rest: number }[] };
  })();
  const todayItems = focus.items;

  const root = el(`
    <div class="stack">
      <div class="kpis">
        <div class="kpi kpi--accent">
          <span class="kpi__label">${esc(t("coach.kpi.clients"))}</span>
          <span class="kpi__value">${clients.length}</span>
          <span class="kpi__foot">${esc(t("coach.cap", { n: clients.length, max: co.maxClients }))}</span>
        </div>
        <div class="kpi">
          <span class="kpi__label">${esc(t("coach.kpi.ending"))}</span>
          <span class="kpi__value">${ending}</span>
          <span class="kpi__foot">${esc(t("reminder.title", { n: 7 }))}</span>
        </div>
        <div class="kpi">
          <span class="kpi__label">${esc(t("coach.kpi.plans"))}</span>
          <span class="kpi__value">${co.plans.length}</span>
          <span class="kpi__foot">${esc(t("plans.count", { n: co.plans.length }))}</span>
        </div>
        <div class="kpi">
          <span class="kpi__label">${esc(t("coach.kpi.videos"))}</span>
          <span class="kpi__value">${co.videos.length}</span>
          <span class="kpi__foot">${esc(t("library.count", { n: co.videos.length }))}</span>
        </div>
      </div>

      <div class="split">
        <div class="stack">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${esc(t("coach.reminders"))}</span>
              <span class="card__hint">${reminders.length}</span>
            </div>
            <div class="card__body" style="padding-block:8px">
              ${
                reminders.length
                  ? reminders
                      .map(
                        (r) => `
                <div class="meal meal--2">
                  <span class="meal__time">${r.days} ${esc(t("common.days"))}</span>
                  <span><b style="font-weight:600">${esc(r.name)}</b><br><span class="mono">${esc(
                    r.kind === "coach" ? t("role.coach") : t("role.client"),
                  )} · ${esc(fmtDate(r.end))}</span></span>
                  <span class="pill pill--warn">${esc(t("reminder.sent"))}</span>
                </div>`,
                      )
                      .join("")
                  : `<p class="empty">${esc(t("coach.reminders.empty"))}</p>`
              }
            </div>
          </div>

          <div class="card">
            <div class="card__head">
              <span class="card__title">${esc(t("coach.today"))}</span>
              <span class="card__hint">${esc(dayName(focus.day))} · ${esc(firstPlan?.title ?? "")}</span>
            </div>
            <div class="card__body">
              ${
                todayItems.length
                  ? `<div class="grid grid--2">${todayItems
                      .map(
                        (ex) => `
                    <div class="ex" ${ex.videoId ? `data-play="${ex.videoId}"` : ""}>
                      <span class="ex__name">${esc(ex.name)}</span>
                      <span class="ex__spec">${ex.sets} × ${esc(ex.reps)} · ${esc(t("plans.rest"))} ${ex.rest}s</span>
                    </div>`,
                      )
                      .join("")}</div>`
                  : `<p class="empty">${esc(t("portal.rest"))}</p>`
              }
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card__head">
            <span class="card__title">${esc(t("coach.activity"))}</span>
            <span class="card__hint">${activity.length}</span>
          </div>
          <div class="card__body" style="padding-block:8px">
            ${
              activity.length
                ? activity
                    .map(
                      (l) => `
              <div class="meal meal--2">
                <span class="meal__time">${esc(fmtDate(l.ts))}</span>
                <span><b style="font-weight:600">${esc(l.subject)}</b><br><span class="mono">${esc(t(`log.${l.kind}`))}${
                  l.note ? ` · ${esc(l.note)}` : ""
                }</span></span>
              </div>`,
                    )
                    .join("")
                : `<p class="empty">${esc(t("coach.activity.empty"))}</p>`
            }
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card__head">
          <span class="card__title">${esc(t("nav.library"))}</span>
          <span class="spacer"></span>
          <button class="btn btn--sm" type="button" data-go-lib>${esc(t("library.add"))} →</button>
        </div>
        <div class="card__body">
          ${co.videos.length ? `<div class="vidgrid">${co.videos.slice(0, 3).map(videoCard).join("")}</div>` : `<p class="empty">${esc(t("library.empty"))}</p>`}
        </div>
      </div>
    </div>
  `);

  on(root, "[data-play]", "click", (target) => {
    const video = co.videos.find((v) => v.id === target.dataset.play);
    if (video) openPlayer(video);
  });
  on(root, "[data-go-lib]", "click", () => ctx.go(`#/coach/${co.id}/library`));
  return root;
}

function clientsTab(ctx: Ctx, co: Coach, clients: Client[], readOnly: boolean): HTMLElement {
  const planOptions = (selected: string | null) =>
    [`<option value="">${esc(t("common.none"))}</option>`]
      .concat(co.plans.map((p) => `<option value="${p.id}"${p.id === selected ? " selected" : ""}>${esc(p.title)}</option>`))
      .join("");
  const nutOptions = (selected: string | null) =>
    [`<option value="">${esc(t("common.none"))}</option>`]
      .concat(co.nutrition.map((n) => `<option value="${n.id}"${n.id === selected ? " selected" : ""}>${esc(n.title)}</option>`))
      .join("");

  const rows = clients
    .map((cl) => {
      const plan = planOf(co, cl.planId);
      const nut = plan ? co.nutrition.find((n) => n.id === cl.nutritionId) : undefined;
      return `
      <tr>
        <td>
          <div class="cell-name">${avatar(cl.name)}<span><b>${esc(cl.name)}</b><small>${esc(cl.email)}</small></span></div>
        </td>
        <td>
          <div class="mono">${esc(fmtDate(cl.subStart))} → ${esc(fmtDate(cl.subEnd))}</div>
          <div style="margin-top:4px">${statePill(cl.subEnd)}</div>
        </td>
        <td>
          <select class="select" data-plan="${cl.id}" ${readOnly ? "disabled" : ""} style="max-width:190px">${planOptions(cl.planId)}</select>
          <select class="select" data-nut="${cl.id}" ${readOnly ? "disabled" : ""} style="max-width:190px;margin-top:6px">${nutOptions(cl.nutritionId)}</select>
        </td>
        <td>
          <div class="row-actions">
            <button class="btn btn--sm" type="button" data-extend="${cl.id}" ${readOnly ? "disabled" : ""}>${esc(t("clients.extend"))}</button>
            <button class="btn btn--sm" type="button" data-portal="${cl.id}">${esc(t("clients.open"))}</button>
            <button class="btn btn--sm btn--danger" type="button" data-remove="${cl.id}" ${readOnly ? "disabled" : ""}>${esc(t("common.remove"))}</button>
          </div>
        </td>
      </tr>
      <tr style="display:none"><td colspan="4">${plan ? esc(plan.title) : ""}${nut ? " · " + esc(nut.title) : ""}</td></tr>
    `;
    })
    .join("");

  const atCap = clients.length >= co.maxClients;
  const root = el(`
    <div class="stack">
      ${
        atCap
          ? `<div class="banner"><b>${esc(t("clients.cap", { max: co.maxClients }))}</b></div>`
          : ""
      }
      <div class="card">
        <div class="card__head">
          <span class="card__title">${esc(t("nav.clients"))}</span>
          <span class="card__hint">${clients.length} / ${co.maxClients}</span>
          <span class="spacer"></span>
          <button class="btn btn--primary btn--sm" type="button" data-add ${readOnly || atCap ? "disabled" : ""}>+ ${esc(t("clients.add"))}</button>
        </div>
        ${
          clients.length
            ? `<div class="table-scroll"><table class="table">
                <thead>
                  <tr>
                    <th>${esc(t("clients.table.client"))}</th>
                    <th>${esc(t("clients.table.sub"))}</th>
                    <th>${esc(t("clients.table.content"))}</th>
                    <th style="text-align:end">${esc(t("clients.table.actions"))}</th>
                  </tr>
                </thead>
                <tbody>${rows}</tbody>
              </table></div>`
            : `<div class="card__body"><p class="empty">${esc(t("clients.empty"))}</p></div>`
        }
      </div>
    </div>
  `);

  on(root, "[data-plan]", "change", (target) => {
    const select = target as unknown as HTMLSelectElement;
    const cl = getClient(target.dataset.plan ?? "");
    if (cl) {
      assignClient(cl.id, select.value || null, cl.nutritionId);
      toast(t("clients.assigned"));
      ctx.refresh();
    }
  });
  on(root, "[data-nut]", "change", (target) => {
    const select = target as unknown as HTMLSelectElement;
    const cl = getClient(target.dataset.nut ?? "");
    if (cl) {
      assignClient(cl.id, cl.planId, select.value || null);
      toast(t("clients.assigned"));
      ctx.refresh();
    }
  });
  on(root, "[data-portal]", "click", (target) => ctx.go(`#/client/${target.dataset.portal}`));
  on(root, "[data-remove]", "click", (target) => {
    removeClient(target.dataset.remove ?? "");
    toast(t("clients.removed"));
    ctx.refresh();
  });
  on(root, "[data-extend]", "click", (target) => extendModal(ctx, target.dataset.extend ?? ""));
  on(root, "[data-add]", "click", () => addClientModal(ctx, co));

  return root;
}

function addClientModal(ctx: Ctx, co: Coach): void {
  const planOptions = [`<option value="">${esc(t("common.none"))}</option>`]
    .concat(co.plans.map((p) => `<option value="${p.id}">${esc(p.title)}</option>`))
    .join("");
  const nutOptions = [`<option value="">${esc(t("common.none"))}</option>`]
    .concat(co.nutrition.map((n) => `<option value="${n.id}">${esc(n.title)}</option>`))
    .join("");

  const modal = openModal({
    title: t("clients.add.title"),
    body: `
      <div class="form-grid">
        <label class="field"><span>${esc(t("common.name"))}</span><input class="input" name="name"></label>
        <label class="field"><span>${esc(t("common.email"))}</span><input class="input" name="email" type="email"></label>
        <label class="field"><span>${esc(t("common.value"))}</span><input class="input" name="value" type="number" min="1" value="1"></label>
        <label class="field"><span>${esc(t("common.unit"))}</span>
          <select class="select" name="unit">
            <option value="days">${esc(t("unit.days"))}</option>
            <option value="weeks">${esc(t("unit.weeks"))}</option>
            <option value="months" selected>${esc(t("unit.months"))}</option>
            <option value="until">${esc(t("unit.until"))}</option>
          </select>
        </label>
        <label class="field span-2" data-until hidden><span>${esc(t("clients.until"))}</span><input class="input" name="until" type="date"></label>
        <label class="field"><span>${esc(t("clients.plan"))}</span><select class="select" name="plan">${planOptions}</select></label>
        <label class="field"><span>${esc(t("clients.nutrition"))}</span><select class="select" name="nutrition">${nutOptions}</select></label>
      </div>
    `,
    footer: `
      <button class="btn" type="button" data-close>${esc(t("common.cancel"))}</button>
      <button class="btn btn--primary" type="button" data-save>${esc(t("common.save"))}</button>
    `,
  });

  on(modal.root, 'select[name="unit"]', "change", (target) => {
    const select = target as unknown as HTMLSelectElement;
    const until = modal.root.querySelector("[data-until]") as HTMLElement;
    until.hidden = select.value !== "until";
  });

  on(modal.root, "[data-save]", "click", () => {
    const name = qs<HTMLInputElement>(modal.root, 'input[name="name"]').value.trim();
    if (!name) return;
    const created = addClient(co.id, {
      name,
      email: qs<HTMLInputElement>(modal.root, 'input[name="email"]').value.trim(),
      value: Number(qs<HTMLInputElement>(modal.root, 'input[name="value"]').value) || 1,
      unit: qs<HTMLSelectElement>(modal.root, 'select[name="unit"]').value as "days" | "weeks" | "months" | "until",
      until: qs<HTMLInputElement>(modal.root, 'input[name="until"]').value,
      planId: qs<HTMLSelectElement>(modal.root, 'select[name="plan"]').value || null,
      nutritionId: qs<HTMLSelectElement>(modal.root, 'select[name="nutrition"]').value || null,
    });
    if (!created) {
      toast(t("clients.cap", { max: co.maxClients }));
      return;
    }
    modal.close();
    toast(t("clients.added"));
    ctx.refresh();
  });
}

function extendModal(ctx: Ctx, clientId: string): void {
  const cl = getClient(clientId);
  if (!cl) return;
  const modal = openModal({
    title: t("clients.extend.title", { name: cl.name }),
    body: `
      <div class="form-grid">
        <label class="field"><span>${esc(t("common.value"))}</span><input class="input" name="value" type="number" min="1" value="1"></label>
        <label class="field"><span>${esc(t("common.unit"))}</span>
          <select class="select" name="unit">
            <option value="days">${esc(t("unit.days"))}</option>
            <option value="weeks">${esc(t("unit.weeks"))}</option>
            <option value="months" selected>${esc(t("unit.months"))}</option>
            <option value="until">${esc(t("unit.until"))}</option>
          </select>
        </label>
        <label class="field span-2" data-until hidden><span>${esc(t("clients.until"))}</span><input class="input" name="until" type="date"></label>
      </div>
      <p class="mono">${esc(t("clients.to"))}: ${esc(fmtDate(cl.subEnd))}</p>
    `,
    footer: `
      <button class="btn" type="button" data-close>${esc(t("common.cancel"))}</button>
      <button class="btn btn--primary" type="button" data-save>${esc(t("common.save"))}</button>
    `,
  });
  on(modal.root, 'select[name="unit"]', "change", (target) => {
    const select = target as unknown as HTMLSelectElement;
    (modal.root.querySelector("[data-until]") as HTMLElement).hidden = select.value !== "until";
  });
  on(modal.root, "[data-save]", "click", () => {
    extendClient(clientId, {
      value: Number(qs<HTMLInputElement>(modal.root, 'input[name="value"]').value) || 1,
      unit: qs<HTMLSelectElement>(modal.root, 'select[name="unit"]').value as "days" | "weeks" | "months" | "until",
      until: qs<HTMLInputElement>(modal.root, 'input[name="until"]').value,
    });
    modal.close();
    toast(t("clients.extended"));
    ctx.refresh();
  });
}

function contactTab(ctx: Ctx, co: Coach, readOnly: boolean): HTMLElement {
  const root = el(`
    <div class="card">
      <div class="card__head">
        <span class="card__title">${esc(t("contact.title"))}</span>
        <span class="card__hint">${esc(t("role.client"))}</span>
      </div>
      <div class="card__body stack">
        <div class="form-grid">
          <label class="field"><span>${esc(t("contact.whatsapp"))}</span><input class="input" name="whatsapp" value="${esc(co.contacts.whatsapp)}" ${readOnly ? "disabled" : ""}></label>
          <label class="field"><span>${esc(t("contact.instagram"))}</span><input class="input" name="instagram" value="${esc(co.contacts.instagram)}" ${readOnly ? "disabled" : ""}></label>
          <label class="field span-2"><span>${esc(t("contact.email"))}</span><input class="input" name="email" value="${esc(co.contacts.email)}" ${readOnly ? "disabled" : ""}></label>
        </div>
        <p class="mono">${esc(t("contact.note"))}</p>
        <div style="display:flex;justify-content:flex-end">
          <button class="btn btn--primary" type="button" data-save ${readOnly ? "disabled" : ""}>${esc(t("common.save"))}</button>
        </div>
      </div>
    </div>
  `);
  on(root, "[data-save]", "click", () => {
    setContacts(co.id, {
      whatsapp: qs<HTMLInputElement>(root, 'input[name="whatsapp"]').value.trim(),
      instagram: qs<HTMLInputElement>(root, 'input[name="instagram"]').value.trim(),
      email: qs<HTMLInputElement>(root, 'input[name="email"]').value.trim(),
    });
    toast(t("contact.saved"));
    ctx.refresh();
  });
  return root;
}

export function clientCardSummary(co: Coach, cl: Client): string {
  const plan = planOf(co, cl.planId);
  const nut = co.nutrition.find((n) => n.id === cl.nutritionId);
  return `
    <div class="card">
      <div class="card__head">
        <span class="card__title">${esc(cl.name)}</span>
        <span class="card__hint">${esc(getLang() === "ar" ? "مخصص" : "assigned")}</span>
      </div>
      <div class="card__body">
        <p class="mono">${esc(plan?.title ?? t("common.none"))} · ${esc(nut?.title ?? t("common.none"))}</p>
        ${nut ? macroBar(nut) : ""}
        ${nut ? `<div class="meals">${mealsHtml(nut)}</div>` : ""}
      </div>
    </div>
  `;
}
