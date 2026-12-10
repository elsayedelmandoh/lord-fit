export type VideoTag = "upper" | "lower" | "core" | "cardio" | "mobility";
export type VideoSource = "youtube" | "vimeo" | "upload";
export type CoachPlan = "starter" | "pro" | "elite";

export interface Video {
  id: string;
  title: string;
  source: VideoSource;
  url: string;
  yt?: string;
  duration: number;
  tag: VideoTag;
}

export interface Exercise {
  id: string;
  videoId: string | null;
  name: string;
  sets: number;
  reps: string;
  rest: number;
}

export interface PlanDay {
  day: number;
  title: string;
  items: Exercise[];
}

export interface Plan {
  id: string;
  title: string;
  level: string;
  days: PlanDay[];
}

export interface Meal {
  id: string;
  name: string;
  time: string;
  kcal: number;
  items: string;
}

export interface Nutrition {
  id: string;
  title: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  meals: Meal[];
}

export interface Contacts {
  whatsapp: string;
  instagram: string;
  email: string;
}

export interface Coach {
  id: string;
  name: string;
  email: string;
  plan: CoachPlan;
  price: number;
  subStart: string;
  subEnd: string;
  maxClients: number;
  status: "active" | "suspended";
  contacts: Contacts;
  videos: Video[];
  plans: Plan[];
  nutrition: Nutrition[];
  createdAt: string;
}

export interface Client {
  id: string;
  coachId: string;
  name: string;
  email: string;
  subStart: string;
  subEnd: string;
  planId: string | null;
  nutritionId: string | null;
  createdAt: string;
}

export type LogKind =
  | "reminder"
  | "extend"
  | "create"
  | "suspend"
  | "resume"
  | "assign"
  | "lock"
  | "plan"
  | "video";

export interface LogEntry {
  id: string;
  ts: string;
  kind: LogKind;
  subject: string;
  note: string;
}

export interface DB {
  version: number;
  createdAt: string;
  coaches: Coach[];
  clients: Client[];
  log: LogEntry[];
  remindersSent: string[];
}

const KEY = "lordfit.db.v1";
const DAY = 86_400_000;

export const PLAN_PRICE: Record<CoachPlan, number> = { starter: 900, pro: 1800, elite: 3200 };
export const REMINDER_DAYS = [7, 3, 1];

let uid = 0;
export function id(prefix = "id"): string {
  uid += 1;
  return `${prefix}_${Date.now().toString(36)}${uid.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

export function addDays(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * DAY).toISOString();
}

export function addMonths(iso: string, months: number): string {
  const d = new Date(iso);
  const target = new Date(d);
  target.setMonth(target.getMonth() + months);
  return target.toISOString();
}

export function daysLeft(endIso: string, now = Date.now()): number {
  return Math.ceil((new Date(endIso).getTime() - now) / DAY);
}

export type SubState = "active" | "ending" | "locked";

export function subState(endIso: string, now = Date.now()): SubState {
  const left = daysLeft(endIso, now);
  if (left <= 0) return "locked";
  if (left <= 7) return "ending";
  return "active";
}

export function progressOf(startIso: string, endIso: string, now = Date.now()): number {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (end <= start) return 0;
  const p = (now - start) / (end - start);
  return Math.min(1, Math.max(0, 1 - p));
}

/* ---------------- seed ---------------- */

function weekdayTitle(day: number, ar: boolean): string {
  const map: Record<number, [string, string]> = {
    6: ["قوة الجزء السفلي", "Lower body strength"],
    0: ["راحة", "Rest"],
    1: ["دفع الجزء العلوي", "Upper body push"],
    2: ["كارديو خفيف", "Light cardio"],
    3: ["سحب الجزء العلوي", "Upper body pull"],
    4: ["راحة", "Rest"],
    5: ["مرونة وحركة", "Mobility"],
  };
  return (ar ? map[day][0] : map[day][1]) ?? "";
}

function seedPlan(ar: boolean, videos: Video[]): Plan {
  const v = (tag: VideoTag) => videos.find((x) => x.tag === tag)?.id ?? null;
  const day = (d: number, items: Array<[string, number, string, number, VideoTag]>): PlanDay => ({
    day: d,
    title: weekdayTitle(d, ar),
    items: items.map(([name, sets, reps, rest, tag]) => ({
      id: id("ex"),
      videoId: v(tag),
      name,
      sets,
      reps,
      rest,
    })),
  });
  return {
    id: id("plan"),
    title: ar ? "خطة 5 أيام - تضخيم" : "5-day hypertrophy",
    level: ar ? "متوسط" : "Intermediate",
    days: [
      day(6, [
        [ar ? "سكوات بالبار" : "Barbell back squat", 4, "8-10", 90, "lower"],
        [ar ? "رفعة رومانية" : "Romanian deadlift", 3, "10-12", 75, "lower"],
      ]),
      day(0, []),
      day(1, [
        [ar ? "ضغط كتف بالدمبل" : "Dumbbell shoulder press", 4, "10", 60, "upper"],
        [ar ? "تمرين البطن" : "Plank", 3, "45s", 45, "core"],
      ]),
      day(2, [[ar ? "بيربي" : "Burpee intervals", 5, "40s", 60, "cardio"]]),
      day(3, [
        [ar ? "سحب أرضي" : "Romanian deadlift", 4, "8", 90, "lower"],
        [ar ? "تمرين البطن" : "Plank", 3, "60s", 45, "core"],
      ]),
      day(4, [
        [ar ? "تمرين البطن" : "Plank", 3, "45s", 45, "core"],
        [ar ? "روتين حركة الحوض" : "Hip mobility routine", 1, "8m", 0, "mobility"],
      ]),
      day(5, [[ar ? "روتين حركة الحوض" : "Hip mobility routine", 1, "12m", 0, "mobility"]]),
    ],
  };
}

function seedNutrition(ar: boolean): Nutrition {
  return {
    id: id("nut"),
    title: ar ? "تنشيف متوسط السعرات" : "Moderate-cut nutrition",
    kcal: 2100,
    protein: 160,
    carbs: 190,
    fat: 65,
    meals: [
      { id: id("meal"), name: ar ? "فطار" : "Breakfast", time: "07:30", kcal: 520, items: ar ? "بيض، شوفان، لبن، موز" : "Eggs, oats, milk, banana" },
      { id: id("meal"), name: ar ? "سناك" : "Snack", time: "11:00", kcal: 260, items: ar ? "زبادي يوناني، لوز" : "Greek yogurt, almonds" },
      { id: id("meal"), name: ar ? "غدا" : "Lunch", time: "14:30", kcal: 720, items: ar ? "صدور فراخ، رز، سلطة" : "Chicken breast, rice, salad" },
      { id: id("meal"), name: ar ? "قبل التمرين" : "Pre-workout", time: "17:30", kcal: 240, items: ar ? "توست، جبنة، تفاح" : "Toast, cheese, apple" },
      { id: id("meal"), name: ar ? "عشا" : "Dinner", time: "21:00", kcal: 360, items: ar ? "سمك مشوي، خضار" : "Grilled fish, vegetables" },
    ],
  };
}

function seed(): DB {
  const now = new Date().toISOString();
  const ar = true;

  const vids1: Video[] = [
    { id: id("v"), title: ar ? "سكوات بالبار" : "Barbell back squat", source: "youtube", url: "https://www.youtube.com/watch?v=-bJIpOq-LWk", yt: "-bJIpOq-LWk", duration: 188, tag: "lower" },
    { id: id("v"), title: ar ? "رفعة رومانية" : "Romanian deadlift", source: "youtube", url: "https://www.youtube.com/watch?v=2SHsk9AzdjA", yt: "2SHsk9AzdjA", duration: 244, tag: "lower" },
    { id: id("v"), title: ar ? "ضغط كتف بالدمبل" : "Dumbbell shoulder press", source: "youtube", url: "https://www.youtube.com/watch?v=B-aVuyhvLHU", yt: "B-aVuyhvLHU", duration: 152, tag: "upper" },
    { id: id("v"), title: ar ? "تمرين البطن" : "Plank", source: "youtube", url: "https://www.youtube.com/watch?v=mwlp75MS6Rg", yt: "mwlp75MS6Rg", duration: 118, tag: "core" },
    { id: id("v"), title: ar ? "بيربي" : "Burpee", source: "youtube", url: "https://www.youtube.com/watch?v=JZQA08SlJnM", yt: "JZQA08SlJnM", duration: 142, tag: "cardio" },
    { id: id("v"), title: ar ? "روتين حركة الحوض" : "Hip mobility routine", source: "youtube", url: "https://www.youtube.com/watch?v=jj2AAH6jbHk", yt: "jj2AAH6jbHk", duration: 742, tag: "mobility" },
  ];

  const plan1 = seedPlan(ar, vids1);
  const nut1 = seedNutrition(ar);

  const vids2: Video[] = [
    { id: id("v"), title: ar ? "سكوات بالبار" : "Barbell back squat", source: "youtube", url: "https://www.youtube.com/watch?v=rrJIyZGlK8c", yt: "rrJIyZGlK8c", duration: 196, tag: "lower" },
    { id: id("v"), title: ar ? "تمرين البطن" : "Plank", source: "youtube", url: "https://www.youtube.com/watch?v=pvIjsG5Svck", yt: "pvIjsG5Svck", duration: 96, tag: "core" },
    { id: id("v"), title: ar ? "بيربي" : "Burpee", source: "youtube", url: "https://www.youtube.com/watch?v=qLBImHhCXSw", yt: "qLBImHhCXSw", duration: 131, tag: "cardio" },
  ];
  const plan2 = seedPlan(ar, vids2);
  const nut2 = seedNutrition(ar);

  const coach1: Coach = {
    id: "coach_mahmoud",
    name: "محمود السيد",
    email: "mahmoud@lordfit.co",
    plan: "pro",
    price: PLAN_PRICE.pro,
    subStart: addDays(now, -320),
    subEnd: addDays(now, 49),
    maxClients: 25,
    status: "active",
    contacts: {
      whatsapp: "+20 100 555 0110",
      instagram: "https://instagram.com/mahmoud.lifts",
      email: "mahmoud@lordfit.co",
    },
    videos: vids1,
    plans: [plan1],
    nutrition: [nut1],
    createdAt: addDays(now, -320),
  };

  const coach2: Coach = {
    id: "coach_sara",
    name: "سارة عبد الله",
    email: "sara@lordfit.co",
    plan: "elite",
    price: PLAN_PRICE.elite,
    subStart: addDays(now, -174),
    subEnd: addDays(now, 6),
    maxClients: 40,
    status: "active",
    contacts: {
      whatsapp: "+20 101 220 4477",
      instagram: "https://instagram.com/sara.coaches",
      email: "sara@lordfit.co",
    },
    videos: vids2,
    plans: [plan2],
    nutrition: [nut2],
    createdAt: addDays(now, -174),
  };

  const coach3: Coach = {
    id: "coach_karim",
    name: "كريم فتحي",
    email: "karim@lordfit.co",
    plan: "starter",
    price: PLAN_PRICE.starter,
    subStart: addDays(now, -95),
    subEnd: addDays(now, 25),
    maxClients: 10,
    status: "suspended",
    contacts: { whatsapp: "+20 102 771 9930", instagram: "", email: "karim@lordfit.co" },
    videos: [],
    plans: [],
    nutrition: [],
    createdAt: addDays(now, -95),
  };

  const clients: Client[] = [
    {
      id: "client_nour",
      coachId: coach1.id,
      name: "نور حسن",
      email: "nour.hassan@example.com",
      subStart: addDays(now, -57),
      subEnd: addDays(now, 3),
      planId: plan1.id,
      nutritionId: nut1.id,
      createdAt: addDays(now, -57),
    },
    {
      id: "client_ahmed",
      coachId: coach1.id,
      name: "أحمد رأفت",
      email: "ahmed.raafat@example.com",
      subStart: addDays(now, -9),
      subEnd: addDays(now, 21),
      planId: plan1.id,
      nutritionId: nut1.id,
      createdAt: addDays(now, -9),
    },
    {
      id: "client_mennah",
      coachId: coach1.id,
      name: "منة الله فؤاد",
      email: "mennah.fouad@example.com",
      subStart: addDays(now, -59),
      subEnd: addDays(now, 1),
      planId: plan1.id,
      nutritionId: null,
      createdAt: addDays(now, -59),
    },
    {
      id: "client_youssef",
      coachId: coach1.id,
      name: "يوسف عادل",
      email: "youssef.adel@example.com",
      subStart: addDays(now, -34),
      subEnd: addDays(now, -4),
      planId: plan1.id,
      nutritionId: nut1.id,
      createdAt: addDays(now, -34),
    },
    {
      id: "client_heba",
      coachId: coach2.id,
      name: "هبة مجدي",
      email: "heba.magdy@example.com",
      subStart: addDays(now, -18),
      subEnd: addDays(now, 12),
      planId: plan2.id,
      nutritionId: nut2.id,
      createdAt: addDays(now, -18),
    },
    {
      id: "client_ziad",
      coachId: coach2.id,
      name: "زياد صلاح",
      email: "ziad.salah@example.com",
      subStart: addDays(now, -50),
      subEnd: addDays(now, 40),
      planId: plan2.id,
      nutritionId: nut2.id,
      createdAt: addDays(now, -50),
    },
    {
      id: "client_omar",
      coachId: coach3.id,
      name: "عمر خالد",
      email: "omar.khaled@example.com",
      subStart: addDays(now, -20),
      subEnd: addDays(now, 30),
      planId: null,
      nutritionId: null,
      createdAt: addDays(now, -20),
    },
  ];

  return {
    version: 1,
    createdAt: now,
    coaches: [coach1, coach2, coach3],
    clients,
    log: [
      { id: id("log"), ts: addDays(now, -2), kind: "extend", subject: "نور حسن", note: "+30" },
      { id: id("log"), ts: addDays(now, -6), kind: "assign", subject: "أحمد رأفت", note: "" },
      { id: id("log"), ts: addDays(now, -9), kind: "create", subject: "أحمد رأفت", note: "" },
      { id: id("log"), ts: addDays(now, -12), kind: "video", subject: "مكتبة محمود السيد", note: "6" },
    ],
    remindersSent: [],
  };
}

/* ---------------- store ---------------- */

let db: DB = load();
const listeners = new Set<() => void>();

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.coaches)) return parsed;
    }
  } catch {
    /* ignore corrupted storage and start from a clean store */
  }
  const fresh = seed();
  try {
    localStorage.setItem(KEY, JSON.stringify(fresh));
  } catch {
    /* storage may be unavailable in private mode; the session still works */
  }
  return fresh;
}

function save(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* ignore quota errors */
  }
  listeners.forEach((fn) => fn());
}

export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getDB(): DB {
  return db;
}

export function log(kind: LogKind, subject: string, note = ""): void {
  db.log.unshift({ id: id("log"), ts: new Date().toISOString(), kind, subject, note });
  db.log = db.log.slice(0, 60);
}

export function resetAll(): void {
  db = seed();
  save();
}

/* ---------------- queries ---------------- */

export function coaches(): Coach[] {
  return db.coaches;
}

export function coach(id: string): Coach | undefined {
  return db.coaches.find((c) => c.id === id);
}

export function clientsOf(coachId: string): Client[] {
  return db.clients.filter((c) => c.coachId === coachId);
}

export function client(id: string): Client | undefined {
  return db.clients.find((c) => c.id === id);
}

export function planOf(c: Coach, planId: string | null): Plan | undefined {
  if (!planId) return undefined;
  return c.plans.find((p) => p.id === planId);
}

export function nutritionOf(c: Coach, nutritionId: string | null): Nutrition | undefined {
  if (!nutritionId) return undefined;
  return c.nutrition.find((n) => n.id === nutritionId);
}

export function videoOf(c: Coach, videoId: string | null): Video | undefined {
  if (!videoId) return undefined;
  return c.videos.find((v) => v.id === videoId);
}

export interface DueReminder {
  entityId: string;
  kind: "client" | "coach";
  name: string;
  coachId: string;
  days: number;
  end: string;
}

export function dueReminders(coachId?: string, now = Date.now()): DueReminder[] {
  const out: DueReminder[] = [];
  for (const cl of db.clients) {
    if (coachId && cl.coachId !== coachId) continue;
    const d = daysLeft(cl.subEnd, now);
    if (REMINDER_DAYS.includes(d)) {
      out.push({ entityId: cl.id, kind: "client", name: cl.name, coachId: cl.coachId, days: d, end: cl.subEnd });
    }
  }
  for (const co of db.coaches) {
    if (coachId && co.id !== coachId) continue;
    const d = daysLeft(co.subEnd, now);
    if (REMINDER_DAYS.includes(d)) {
      out.push({ entityId: co.id, kind: "coach", name: co.name, coachId: co.id, days: d, end: co.subEnd });
    }
  }
  return out.sort((a, b) => a.days - b.days);
}

export function syncReminders(): void {
  let changed = false;
  for (const r of dueReminders()) {
    const key = `${r.entityId}:${r.days}`;
    if (db.remindersSent.includes(key)) continue;
    db.remindersSent.push(key);
    log("reminder", r.name, `${r.days}`);
    changed = true;
  }
  for (const cl of db.clients) {
    const key = `${cl.id}:lock`;
    if (daysLeft(cl.subEnd) <= 0 && !db.remindersSent.includes(key)) {
      db.remindersSent.push(key);
      log("lock", cl.name, "");
      changed = true;
    }
  }
  if (changed) save();
}

/* ---------------- mutations ---------------- */

export interface NewCoach {
  name: string;
  email: string;
  plan: CoachPlan;
  months: number;
  maxClients: number;
}

export function addCoach(input: NewCoach): Coach {
  const now = new Date().toISOString();
  const co: Coach = {
    id: id("coach"),
    name: input.name.trim(),
    email: input.email.trim(),
    plan: input.plan,
    price: PLAN_PRICE[input.plan],
    subStart: now,
    subEnd: addMonths(now, input.months),
    maxClients: input.maxClients,
    status: "active",
    contacts: { whatsapp: "", instagram: "", email: input.email.trim() },
    videos: [],
    plans: [],
    nutrition: [],
    createdAt: now,
  };
  db.coaches.push(co);
  log("create", co.name, `${input.months}m`);
  save();
  return co;
}

export function extendCoach(coachId: string, days: number): void {
  const co = coach(coachId);
  if (!co) return;
  const base = new Date(co.subEnd).getTime() > Date.now() ? co.subEnd : new Date().toISOString();
  co.subEnd = addDays(base, days);
  log("extend", co.name, `+${days}`);
  save();
}

export function setCoachStatus(coachId: string, status: "active" | "suspended"): void {
  const co = coach(coachId);
  if (!co) return;
  co.status = status;
  log(status === "active" ? "resume" : "suspend", co.name);
  save();
}

export function setContacts(coachId: string, contacts: Contacts): void {
  const co = coach(coachId);
  if (!co) return;
  co.contacts = { ...contacts };
  save();
}

export function addVideo(coachId: string, input: Omit<Video, "id">): Video {
  const co = coach(coachId);
  if (!co) throw new Error("coach not found");
  const v: Video = { ...input, id: id("v") };
  co.videos.unshift(v);
  log("video", co.name, v.title);
  save();
  return v;
}

export function addPlan(coachId: string, title: string, level: string): Plan {
  const co = coach(coachId);
  if (!co) throw new Error("coach not found");
  const days: PlanDay[] = [6, 0, 1, 2, 3, 4, 5].map((d) => ({
    day: d,
    title: "",
    items: [],
  }));
  const p: Plan = { id: id("plan"), title, level, days };
  co.plans.unshift(p);
  log("plan", co.name, title);
  save();
  return p;
}

export function addExercise(coachId: string, planId: string, day: number, input: Omit<Exercise, "id">): void {
  const co = coach(coachId);
  const plan = co?.plans.find((p) => p.id === planId);
  if (!plan) return;
  const d = plan.days.find((x) => x.day === day);
  if (!d) return;
  d.items.push({ ...input, id: id("ex") });
  save();
}

export function addNutrition(coachId: string, title: string, kcal: number, protein: number, carbs: number, fat: number): Nutrition {
  const co = coach(coachId);
  if (!co) throw new Error("coach not found");
  const n: Nutrition = { id: id("nut"), title, kcal, protein, carbs, fat, meals: [] };
  co.nutrition.unshift(n);
  log("plan", co.name, title);
  save();
  return n;
}

export function addMeal(coachId: string, nutritionId: string, input: Omit<Meal, "id">): void {
  const co = coach(coachId);
  const n = co?.nutrition.find((x) => x.id === nutritionId);
  if (!n) return;
  n.meals.push({ ...input, id: id("meal") });
  save();
}

export interface NewClient {
  name: string;
  email: string;
  value: number;
  unit: "days" | "weeks" | "months" | "until";
  until?: string;
  planId: string | null;
  nutritionId: string | null;
}

export function addClient(coachId: string, input: NewClient): Client | null {
  const co = coach(coachId);
  if (!co) return null;
  if (clientsOf(coachId).length >= co.maxClients) return null;
  const now = new Date().toISOString();
  let end: string;
  if (input.unit === "until" && input.until) end = new Date(`${input.until}T23:59:59`).toISOString();
  else if (input.unit === "months") end = addMonths(now, Math.max(1, input.value));
  else if (input.unit === "weeks") end = addDays(now, Math.max(1, input.value) * 7);
  else end = addDays(now, Math.max(1, input.value));
  const cl: Client = {
    id: id("client"),
    coachId,
    name: input.name.trim(),
    email: input.email.trim(),
    subStart: now,
    subEnd: end,
    planId: input.planId,
    nutritionId: input.nutritionId,
    createdAt: now,
  };
  db.clients.push(cl);
  log("create", cl.name, "");
  save();
  return cl;
}

export function extendClient(clientId: string, input: { value: number; unit: "days" | "weeks" | "months" | "until"; until?: string }): void {
  const cl = client(clientId);
  if (!cl) return;
  const base = new Date(cl.subEnd).getTime() > Date.now() ? cl.subEnd : new Date().toISOString();
  if (input.unit === "until" && input.until) cl.subEnd = new Date(`${input.until}T23:59:59`).toISOString();
  else if (input.unit === "months") cl.subEnd = addMonths(base, Math.max(1, input.value));
  else if (input.unit === "weeks") cl.subEnd = addDays(base, Math.max(1, input.value) * 7);
  else cl.subEnd = addDays(base, Math.max(1, input.value));
  log("extend", cl.name, `+${input.value}${input.unit[0]}`);
  save();
}

export function assignClient(clientId: string, planId: string | null, nutritionId: string | null): void {
  const cl = client(clientId);
  if (!cl) return;
  cl.planId = planId;
  cl.nutritionId = nutritionId;
  log("assign", cl.name, "");
  save();
}

export function removeClient(clientId: string): void {
  const cl = client(clientId);
  if (!cl) return;
  db.clients = db.clients.filter((c) => c.id !== clientId);
  save();
}

/* ---------------- aggregates ---------------- */

export function platformStats(now = Date.now()) {
  const activeCoaches = db.coaches.filter((c) => c.status === "active" && daysLeft(c.subEnd, now) > 0);
  const endingClients = db.clients.filter((c) => subState(c.subEnd, now) === "ending");
  return {
    coaches: db.coaches.length,
    suspended: db.coaches.filter((c) => c.status === "suspended").length,
    activeCoaches: activeCoaches.length,
    clients: db.clients.length,
    endingClients: endingClients.length,
    mrr: activeCoaches.reduce((sum, c) => sum + c.price, 0),
  };
}
