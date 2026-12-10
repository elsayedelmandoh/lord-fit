import { fmtDate, t } from "../i18n";
import type { Ctx, ViewResult } from "../ctx";
import {
  PLAN_PRICE,
  addCoach,
  clientsOf,
  coaches,
  daysLeft,
  extendCoach,
  getDB,
  platformStats,
  setCoachStatus,
  type CoachPlan,
} from "../store";
import { avatar, esc, el, on, openModal, qs, statePill, toast } from "../ui";

function planLabel(plan: CoachPlan): string {
  return t(`plan.${plan}`);
}

export function ownerView(ctx: Ctx): ViewResult {
  const stats = platformStats();
  const list = coaches();
  const db = getDB();

  const rows = list
    .map((co) => {
      const count = clientsOf(co.id).length;
      const suspended = co.status === "suspended";
      return `
        <tr>
          <td>
            <div class="cell-name">
              ${avatar(co.name)}
              <span><b>${esc(co.name)}</b><small>${esc(co.email)}</small></span>
            </div>
          </td>
          <td><span class="pill pill--plain">${esc(planLabel(co.plan))}</span><br><span class="mono">${co.price} ${esc(t("common.month"))}</span></td>
          <td>
            <div class="mono">${esc(fmtDate(co.subStart))} → ${esc(fmtDate(co.subEnd))}</div>
            <div style="margin-top:4px">${statePill(co.subEnd)}</div>
          </td>
          <td>
            <span dir="ltr"><b>${count}</b><span class="mono"> / ${co.maxClients}</span></span>
            ${count >= co.maxClients ? `<div class="mono" style="color:var(--warn)">${esc(t("owner.full"))}</div>` : ""}
          </td>
          <td><span class="pill ${suspended ? "pill--bad" : "pill--good"}">${esc(suspended ? t("common.suspended") : t("common.active"))}</span></td>
          <td>
            <div class="row-actions">
              <button class="btn btn--sm" type="button" data-extend="${co.id}" data-days="30">${esc(t("owner.extend30"))}</button>
              <button class="btn btn--sm" type="button" data-extend="${co.id}" data-days="7">${esc(t("owner.extend7"))}</button>
              <button class="btn btn--sm ${suspended ? "" : "btn--danger"}" type="button" data-status="${co.id}" data-next="${suspended ? "active" : "suspended"}">
                ${esc(suspended ? t("owner.resume") : t("owner.suspend"))}
              </button>
              <button class="btn btn--sm" type="button" data-open="${co.id}">${esc(t("owner.open"))}</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  const clientRows = db.clients
    .map((cl) => {
      const co = db.coaches.find((c) => c.id === cl.coachId);
      return `
        <tr>
          <td><div class="cell-name">${avatar(cl.name)}<span><b>${esc(cl.name)}</b><small>${esc(cl.email)}</small></span></div></td>
          <td>${esc(co?.name ?? "—")}</td>
          <td class="mono">${esc(fmtDate(cl.subEnd))}</td>
          <td>${statePill(cl.subEnd)}</td>
          <td class="mono">${daysLeft(cl.subEnd)} ${esc(t("common.days"))}</td>
        </tr>
      `;
    })
    .join("");

  const body = el(`
    <div class="stack">
      <div class="kpis">
        <div class="kpi kpi--accent">
          <span class="kpi__label">${esc(t("owner.kpi.coaches"))}</span>
          <span class="kpi__value">${stats.coaches}</span>
          <span class="kpi__foot">${esc(t("owner.kpi.coaches.foot", { n: stats.suspended }))}</span>
        </div>
        <div class="kpi">
          <span class="kpi__label">${esc(t("owner.kpi.active"))}</span>
          <span class="kpi__value">${stats.activeCoaches}</span>
          <span class="kpi__foot">${esc(t("owner.table.plan"))}: ${esc(planLabel("pro"))} · ${esc(planLabel("elite"))}</span>
        </div>
        <div class="kpi">
          <span class="kpi__label">${esc(t("owner.kpi.clients"))}</span>
          <span class="kpi__value">${stats.clients}</span>
          <span class="kpi__foot">${esc(t("owner.kpi.clients.foot", { n: stats.endingClients }))}</span>
        </div>
        <div class="kpi">
          <span class="kpi__label">${esc(t("owner.kpi.mrr"))}</span>
          <span class="kpi__value">${stats.mrr.toLocaleString("en-US")}<span style="font-size:14px;color:var(--ink-3)"> EGP</span></span>
          <span class="kpi__foot">${esc(t("owner.kpi.mrr.foot"))}</span>
        </div>
      </div>

      <div class="banner banner--info">
        <b>${esc(t("owner.noSelfSignup"))}</b>
        <span class="spacer"></span>
        <button class="btn btn--primary" type="button" data-add>${esc(t("owner.addCoach"))}</button>
      </div>

      <div class="card">
        <div class="card__head">
          <span class="card__title">${esc(t("nav.coaches"))}</span>
          <span class="card__hint">${list.length}</span>
        </div>
        <div class="table-scroll">
          <table class="table">
            <thead>
              <tr>
                <th>${esc(t("owner.table.coach"))}</th>
                <th>${esc(t("owner.table.plan"))}</th>
                <th>${esc(t("owner.table.sub"))}</th>
                <th>${esc(t("owner.table.clients"))}</th>
                <th>${esc(t("owner.table.status"))}</th>
                <th style="text-align:end">${esc(t("owner.table.actions"))}</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card__head">
          <span class="card__title">${esc(t("owner.allClients"))}</span>
          <span class="card__hint">${db.clients.length}</span>
        </div>
        <div class="table-scroll">
          <table class="table">
            <thead>
              <tr>
                <th>${esc(t("owner.table.client"))}</th>
                <th>${esc(t("owner.table.coachCol"))}</th>
                <th>${esc(t("owner.table.ends"))}</th>
                <th>${esc(t("owner.table.status"))}</th>
                <th>${esc(t("owner.table.left"))}</th>
              </tr>
            </thead>
            <tbody>${clientRows}</tbody>
          </table>
        </div>
      </div>
    </div>
  `);

  const bind = (root: HTMLElement) => {
    on(root, "[data-extend]", "click", (target) => {
      extendCoach(target.dataset.extend ?? "", Number(target.dataset.days ?? 30));
      toast(t("owner.extended"));
      ctx.refresh();
    });
    on(root, "[data-status]", "click", (target) => {
      const next = target.dataset.next === "active" ? "active" : "suspended";
      setCoachStatus(target.dataset.status ?? "", next);
      toast(next === "active" ? t("owner.resumed") : t("owner.suspended"));
      ctx.refresh();
    });
    on(root, "[data-open]", "click", (target) => ctx.go(`#/coach/${target.dataset.open}`));
    on(root, "[data-add]", "click", () => {
      const planOptions = (["starter", "pro", "elite"] as CoachPlan[])
        .map((p) => `<option value="${p}"${p === "pro" ? " selected" : ""}>${esc(planLabel(p))} · ${PLAN_PRICE[p]} EGP</option>`)
        .join("");
      const modal = openModal({
        title: t("owner.add.title"),
        body: `
          <div class="form-grid">
            <label class="field"><span>${esc(t("common.name"))}</span><input class="input" name="name" required></label>
            <label class="field"><span>${esc(t("common.email"))}</span><input class="input" name="email" type="email" required></label>
            <label class="field"><span>${esc(t("common.plan"))}</span><select class="select" name="plan">${planOptions}</select></label>
            <label class="field"><span>${esc(t("owner.add.months"))}</span>
              <select class="select" name="months">
                <option value="1">1</option><option value="3" selected>3</option><option value="6">6</option><option value="12">12</option>
              </select>
            </label>
            <label class="field"><span>${esc(t("owner.add.maxClients"))}</span><input class="input" name="maxClients" type="number" min="1" max="200" value="25"></label>
          </div>
        `,
        footer: `
          <button class="btn" type="button" data-close>${esc(t("common.cancel"))}</button>
          <button class="btn btn--primary" type="button" data-save>${esc(t("common.save"))}</button>
        `,
      });
      on(modal.root, "[data-save]", "click", () => {
        const name = qs<HTMLInputElement>(modal.root, 'input[name="name"]').value.trim();
        const email = qs<HTMLInputElement>(modal.root, 'input[name="email"]').value.trim();
        if (!name) return;
        const plan = qs<HTMLSelectElement>(modal.root, 'select[name="plan"]').value as CoachPlan;
        const months = Number(qs<HTMLSelectElement>(modal.root, 'select[name="months"]').value);
        const maxClients = Number(qs<HTMLInputElement>(modal.root, 'input[name="maxClients"]').value);
        addCoach({ name, email, plan, months, maxClients });
        modal.close();
        toast(t("owner.add.created"));
        ctx.refresh();
      });
    });
  };

  return {
    title: t("owner.title"),
    sub: t("owner.sub"),
    actions: `<button class="btn btn--primary" type="button" data-add-top>+ ${esc(t("owner.addCoach"))}</button>`,
    body,
    bind: (root) => {
      bind(root);
      const top = root.querySelector("[data-add-top]") as HTMLElement | null;
      top?.addEventListener("click", () => {
        const inner = root.querySelector("[data-add]") as HTMLElement | null;
        inner?.click();
      });
    },
  };
}
