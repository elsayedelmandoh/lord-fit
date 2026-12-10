import { dayName, fmtDate, fmtDuration, getLang, t, weekOrder } from "../i18n";
import type { Ctx } from "../ctx";
import {
  addExercise,
  addMeal,
  addNutrition,
  addPlan,
  addVideo,
  type Coach,
  type Nutrition,
  type Plan,
  type Video,
  type VideoTag,
} from "../store";
import { el, esc, on, openModal, qs, toast, ytThumb } from "../ui";

const TAGS: VideoTag[] = ["upper", "lower", "core", "cardio", "mobility"];

function tagLabel(tag: string): string {
  return t(`tag.${tag}`);
}

export function playerHtml(video: Video): string {
  if (video.source === "youtube" && video.yt) {
    return `<iframe class="player" src="https://www.youtube-nocookie.com/embed/${esc(video.yt)}?rel=0" title="${esc(video.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }
  if (video.source === "vimeo") {
    const m = video.url.match(/vimeo\.com\/(\d+)/);
    if (m) {
      return `<iframe class="player" src="https://player.vimeo.com/video/${esc(m[1])}" title="${esc(video.title)}" allowfullscreen></iframe>`;
    }
  }
  return `
    <div class="poster ${"poster--" + video.tag}" style="aspect-ratio:16/9;border-radius:12px">
      <span class="poster__glyph">${esc(tagLabel(video.tag))}</span>
    </div>
    <p class="mono" style="margin-top:10px">${esc(t("library.notPlayable"))}</p>
  `;
}

export function openPlayer(video: Video, extra = ""): void {
  openModal({
    title: video.title,
    width: 760,
    body: `${playerHtml(video)}${extra}`,
  });
}

export function videoCard(video: Video): string {
  const thumb = video.yt
    ? `<img src="${esc(ytThumb(video.yt))}" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.72" />`
    : "";
  return `
    <article class="vidcard" data-video="${video.id}">
      <div class="poster poster--${video.tag}">
        ${thumb}
        <span class="poster__play">▶</span>
        <span class="poster__dur">${esc(fmtDuration(video.duration))}</span>
      </div>
      <div class="vidcard__meta">
        <span class="vidcard__title">${esc(video.title)}</span>
        <span class="vidcard__foot">${esc(tagLabel(video.tag))} · ${esc(video.source)}</span>
      </div>
    </article>
  `;
}

function addVideoModal(ctx: Ctx, co: Coach): void {
  const modal = openModal({
    title: t("library.add.title"),
    body: `
      <div class="form-grid">
        <label class="field span-2"><span>${esc(t("common.title"))}</span><input class="input" name="title" required></label>
        <label class="field"><span>${esc(t("library.source"))}</span>
          <select class="select" name="source">
            <option value="youtube">${esc(t("library.source.youtube"))}</option>
            <option value="vimeo">${esc(t("library.source.vimeo"))}</option>
            <option value="upload">${esc(t("library.source.upload"))}</option>
          </select>
        </label>
        <label class="field"><span>${esc(t("library.duration"))}</span><input class="input" name="duration" type="number" min="5" value="120"></label>
        <label class="field span-2" data-url-field><span>${esc(t("library.url"))}</span><input class="input" name="url" placeholder="https://www.youtube.com/watch?v=..."></label>
        <label class="field"><span>${esc(t("library.tag"))}</span>
          <select class="select" name="tag">${TAGS.map((tg) => `<option value="${tg}">${esc(tagLabel(tg))}</option>`).join("")}</select>
        </label>
      </div>
    `,
    footer: `
      <button class="btn" type="button" data-close>${esc(t("common.cancel"))}</button>
      <button class="btn btn--primary" type="button" data-save>${esc(t("common.save"))}</button>
    `,
  });

  on(modal.root, "[data-save]", "click", () => {
    const title = qs<HTMLInputElement>(modal.root, 'input[name="title"]').value.trim();
    const source = qs<HTMLSelectElement>(modal.root, 'select[name="source"]').value as Video["source"];
    const url = qs<HTMLInputElement>(modal.root, 'input[name="url"]').value.trim();
    const duration = Number(qs<HTMLInputElement>(modal.root, 'input[name="duration"]').value) || 120;
    const tag = qs<HTMLSelectElement>(modal.root, 'select[name="tag"]').value as VideoTag;
    if (!title) return;
    let yt: string | undefined;
    const m = url.match(/(?:v=|youtu\.be\/)([\w-]{6,})/);
    if (source === "youtube" && m) yt = m[1];
    addVideo(co.id, { title, source, url, yt, duration, tag });
    modal.close();
    toast(t("library.added"));
    ctx.refresh();
  });
}

export function libraryTab(ctx: Ctx, co: Coach, readOnly: boolean): HTMLElement {
  const root = el(`
    <div class="stack">
      <div class="card">
        <div class="card__head">
          <span class="card__title">${esc(t("nav.library"))}</span>
          <span class="card__hint">${esc(t("library.count", { n: co.videos.length }))}</span>
          <span class="spacer"></span>
          <button class="btn btn--primary btn--sm" type="button" data-add ${readOnly ? "disabled" : ""}>+ ${esc(t("library.add"))}</button>
        </div>
        <div class="card__body">
          ${
            co.videos.length
              ? `<div class="vidgrid">${co.videos.map(videoCard).join("")}</div>`
              : `<p class="empty">${esc(t("library.empty"))}</p>`
          }
        </div>
      </div>
    </div>
  `);

  on(root, "[data-add]", "click", () => addVideoModal(ctx, co));
  on(root, "[data-video]", "click", (target) => {
    const video = co.videos.find((v) => v.id === target.dataset.video);
    if (video) openPlayer(video);
  });
  return root;
}

function addPlanModal(ctx: Ctx, co: Coach): void {
  const modal = openModal({
    title: t("plans.add.title"),
    body: `
      <div class="form-grid">
        <label class="field span-2"><span>${esc(t("common.title"))}</span><input class="input" name="title" placeholder="${esc(getLang() === "ar" ? "خطة 4 أيام - قوة" : "4-day strength")}"></label>
        <label class="field"><span>${esc(t("common.level"))}</span>
          <select class="select" name="level">
            <option>${esc(getLang() === "ar" ? "مبتدئ" : "Beginner")}</option>
            <option selected>${esc(getLang() === "ar" ? "متوسط" : "Intermediate")}</option>
            <option>${esc(getLang() === "ar" ? "متقدم" : "Advanced")}</option>
          </select>
        </label>
      </div>
    `,
    footer: `
      <button class="btn" type="button" data-close>${esc(t("common.cancel"))}</button>
      <button class="btn btn--primary" type="button" data-save>${esc(t("common.save"))}</button>
    `,
  });
  on(modal.root, "[data-save]", "click", () => {
    const title = qs<HTMLInputElement>(modal.root, 'input[name="title"]').value.trim();
    if (!title) return;
    const level = qs<HTMLSelectElement>(modal.root, 'select[name="level"]').value;
    addPlan(co.id, title, level);
    modal.close();
    toast(t("plans.added"));
    ctx.refresh();
  });
}

function addExerciseModal(ctx: Ctx, co: Coach, plan: Plan, day: number): void {
  const videoOptions = [`<option value="">${esc(t("common.none"))}</option>`]
    .concat(co.videos.map((v) => `<option value="${v.id}">${esc(v.title)}</option>`))
    .join("");
  const modal = openModal({
    title: t("plans.item.title"),
    body: `
      <div class="form-grid">
        <label class="field span-2"><span>${esc(t("plans.item.name"))}</span><input class="input" name="name"></label>
        <label class="field span-2"><span>${esc(t("plans.item.video"))}</span><select class="select" name="video">${videoOptions}</select></label>
        <label class="field"><span>${esc(t("plans.item.sets"))}</span><input class="input" name="sets" type="number" min="1" value="3"></label>
        <label class="field"><span>${esc(t("plans.item.reps"))}</span><input class="input" name="reps" value="10"></label>
        <label class="field"><span>${esc(t("plans.item.rest"))}</span><input class="input" name="rest" type="number" min="0" value="60"></label>
      </div>
    `,
    footer: `
      <button class="btn" type="button" data-close>${esc(t("common.cancel"))}</button>
      <button class="btn btn--primary" type="button" data-save>${esc(t("common.save"))}</button>
    `,
  });
  on(modal.root, "[data-save]", "click", () => {
    const name = qs<HTMLInputElement>(modal.root, 'input[name="name"]').value.trim();
    const videoId = qs<HTMLSelectElement>(modal.root, 'select[name="video"]').value || null;
    const sets = Number(qs<HTMLInputElement>(modal.root, 'input[name="sets"]').value) || 3;
    const reps = qs<HTMLInputElement>(modal.root, 'input[name="reps"]').value || "10";
    const rest = Number(qs<HTMLInputElement>(modal.root, 'input[name="rest"]').value) || 60;
    const video = co.videos.find((v) => v.id === videoId);
    if (!name && !video) return;
    addExercise(co.id, plan.id, day, { name: name || video?.title || "", videoId, sets, reps, rest });
    modal.close();
    toast(t("plans.itemAdded"));
    ctx.refresh();
  });
}

export function plansTab(ctx: Ctx, co: Coach, readOnly: boolean): HTMLElement {
  const today = new Date().getDay();
  const cards = co.plans
    .map(
      (plan) => `
      <div class="card">
        <div class="card__head">
          <span class="card__title">${esc(plan.title)}</span>
          <span class="card__hint">${esc(plan.level)}</span>
          <span class="spacer"></span>
          <span class="mono">${esc(t("plans.days"))}</span>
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
                  <div class="daycol__title">${esc(d?.title || (items.length ? "" : t("plans.none")))}</div>
                  ${items
                    .map(
                      (ex) => `
                    <div class="ex" ${ex.videoId ? `data-play="${ex.videoId}"` : ""}>
                      <span class="ex__name">${esc(ex.name)}</span>
                      <span class="ex__spec">${ex.sets} × ${esc(ex.reps)} · ${esc(t("plans.rest"))} ${ex.rest}s</span>
                    </div>`,
                    )
                    .join("")}
                  <button class="btn btn--quiet btn--sm" type="button" data-add-ex="${plan.id}" data-day="${day}" ${readOnly ? "disabled" : ""}>+</button>
                </div>`;
              })
              .join("")}
          </div>
        </div>
      </div>
    `,
    )
    .join("");

  const root = el(`
    <div class="stack">
      <div class="card">
        <div class="card__head">
          <span class="card__title">${esc(t("nav.plans"))}</span>
          <span class="card__hint">${esc(t("plans.count", { n: co.plans.length }))}</span>
          <span class="spacer"></span>
          <button class="btn btn--primary btn--sm" type="button" data-add-plan ${readOnly ? "disabled" : ""}>+ ${esc(t("plans.add"))}</button>
        </div>
        ${co.plans.length ? "" : `<div class="card__body"><p class="empty">${esc(t("plans.empty"))}</p></div>`}
      </div>
      ${cards}
    </div>
  `);

  on(root, "[data-add-plan]", "click", () => addPlanModal(ctx, co));
  on(root, "[data-add-ex]", "click", (target) => {
    const plan = co.plans.find((p) => p.id === target.dataset.addEx);
    if (plan) addExerciseModal(ctx, co, plan, Number(target.dataset.day));
  });
  on(root, "[data-play]", "click", (target) => {
    const video = co.videos.find((v) => v.id === target.dataset.play);
    if (video) openPlayer(video);
  });
  return root;
}

function addNutritionModal(ctx: Ctx, co: Coach): void {
  const modal = openModal({
    title: t("nutrition.add.title"),
    body: `
      <div class="form-grid">
        <label class="field span-2"><span>${esc(t("common.title"))}</span><input class="input" name="title"></label>
        <label class="field"><span>${esc(t("nutrition.target"))} (${esc(t("common.kcal"))})</span><input class="input" name="kcal" type="number" value="2000"></label>
        <label class="field"><span>${esc(t("nutrition.protein"))} (g)</span><input class="input" name="protein" type="number" value="150"></label>
        <label class="field"><span>${esc(t("nutrition.carbs"))} (g)</span><input class="input" name="carbs" type="number" value="180"></label>
        <label class="field"><span>${esc(t("nutrition.fat"))} (g)</span><input class="input" name="fat" type="number" value="60"></label>
      </div>
    `,
    footer: `
      <button class="btn" type="button" data-close>${esc(t("common.cancel"))}</button>
      <button class="btn btn--primary" type="button" data-save>${esc(t("common.save"))}</button>
    `,
  });
  on(modal.root, "[data-save]", "click", () => {
    const title = qs<HTMLInputElement>(modal.root, 'input[name="title"]').value.trim();
    if (!title) return;
    addNutrition(
      co.id,
      title,
      Number(qs<HTMLInputElement>(modal.root, 'input[name="kcal"]').value) || 2000,
      Number(qs<HTMLInputElement>(modal.root, 'input[name="protein"]').value) || 0,
      Number(qs<HTMLInputElement>(modal.root, 'input[name="carbs"]').value) || 0,
      Number(qs<HTMLInputElement>(modal.root, 'input[name="fat"]').value) || 0,
    );
    modal.close();
    toast(t("nutrition.added"));
    ctx.refresh();
  });
}

function addMealModal(ctx: Ctx, co: Coach, nut: Nutrition): void {
  const modal = openModal({
    title: t("nutrition.addMeal"),
    body: `
      <div class="form-grid">
        <label class="field"><span>${esc(t("nutrition.meal.name"))}</span><input class="input" name="name"></label>
        <label class="field"><span>${esc(t("nutrition.meal.time"))}</span><input class="input" name="time" value="12:00"></label>
        <label class="field"><span>${esc(t("nutrition.meal.kcal"))}</span><input class="input" name="kcal" type="number" value="450"></label>
        <label class="field span-2"><span>${esc(t("nutrition.meal.items"))}</span><input class="input" name="items"></label>
      </div>
    `,
    footer: `
      <button class="btn" type="button" data-close>${esc(t("common.cancel"))}</button>
      <button class="btn btn--primary" type="button" data-save>${esc(t("common.save"))}</button>
    `,
  });
  on(modal.root, "[data-save]", "click", () => {
    const name = qs<HTMLInputElement>(modal.root, 'input[name="name"]').value.trim();
    if (!name) return;
    addMeal(co.id, nut.id, {
      name,
      time: qs<HTMLInputElement>(modal.root, 'input[name="time"]').value || "12:00",
      kcal: Number(qs<HTMLInputElement>(modal.root, 'input[name="kcal"]').value) || 0,
      items: qs<HTMLInputElement>(modal.root, 'input[name="items"]').value,
    });
    modal.close();
    toast(t("nutrition.mealAdded"));
    ctx.refresh();
  });
}

export function macroBar(nut: Nutrition): string {
  const p = nut.protein * 4;
  const c = nut.carbs * 4;
  const f = nut.fat * 9;
  const total = Math.max(1, p + c + f);
  return `
    <div class="macrobar" style="margin:10px 0 6px">
      <span style="width:${(p / total) * 100}%;background:var(--accent)"></span>
      <span style="width:${(c / total) * 100}%;background:var(--info)"></span>
      <span style="width:${(f / total) * 100}%;background:var(--warn)"></span>
    </div>
    <div class="mono">${nut.protein}g ${esc(t("nutrition.protein"))} · ${nut.carbs}g ${esc(t("nutrition.carbs"))} · ${nut.fat}g ${esc(t("nutrition.fat"))}</div>
  `;
}

export function mealsHtml(nut: Nutrition): string {
  return nut.meals
    .map(
      (m) => `
      <div class="meal">
        <span class="meal__time">${esc(m.time)}</span>
        <span><b style="font-weight:600">${esc(m.name)}</b><br><span class="mono">${esc(m.items)}</span></span>
        <span class="meal__kcal">${m.kcal} ${esc(t("common.kcal"))}</span>
      </div>`,
    )
    .join("");
}

export function nutritionTab(ctx: Ctx, co: Coach, readOnly: boolean): HTMLElement {
  const cards = co.nutrition
    .map(
      (nut) => `
      <div class="card">
        <div class="card__head">
          <span class="card__title">${esc(nut.title)}</span>
          <span class="card__hint">${nut.kcal} ${esc(t("common.kcal"))}</span>
          <span class="spacer"></span>
          <button class="btn btn--sm" type="button" data-add-meal="${nut.id}" ${readOnly ? "disabled" : ""}>+ ${esc(t("nutrition.addMeal"))}</button>
        </div>
        <div class="card__body">
          ${macroBar(nut)}
          <div class="meals">${mealsHtml(nut)}</div>
          <p class="mono" style="margin-top:10px">${esc(fmtDate(new Date().toISOString()))}</p>
        </div>
      </div>`,
    )
    .join("");

  const root = el(`
    <div class="stack">
      <div class="card">
        <div class="card__head">
          <span class="card__title">${esc(t("nav.nutrition"))}</span>
          <span class="card__hint">${esc(t("nutrition.count", { n: co.nutrition.length }))}</span>
          <span class="spacer"></span>
          <button class="btn btn--primary btn--sm" type="button" data-add-nut ${readOnly ? "disabled" : ""}>+ ${esc(t("nutrition.add"))}</button>
        </div>
        ${co.nutrition.length ? "" : `<div class="card__body"><p class="empty">${esc(t("nutrition.empty"))}</p></div>`}
      </div>
      ${cards}
    </div>
  `);

  on(root, "[data-add-nut]", "click", () => addNutritionModal(ctx, co));
  on(root, "[data-add-meal]", "click", (target) => {
    const nut = co.nutrition.find((n) => n.id === target.dataset.addMeal);
    if (nut) addMealModal(ctx, co, nut);
  });
  return root;
}
