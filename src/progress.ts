import { join } from "node:path";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { CONFIG_DIR, ensureDir } from "./config.js";

export type Status = "todo" | "solving" | "solved" | "review";

export interface ProblemRecord {
  slug: string;
  status: Status;
  attempts: number;
  solvedAt?: string;      // ISO
  lastReviewAt?: string;  // ISO
  nextReviewAt?: string;  // ISO（到期需复习）
  reviewStage: number;    // 间隔复习阶段索引
  lang?: string;
  note?: string;
}

// 间隔复习天数：解出后依次 1 / 3 / 7 / 16 / 35 天回顾
const INTERVALS = [1, 3, 7, 16, 35];

const PATH = join(CONFIG_DIR, "progress.json");

interface Store {
  [slug: string]: ProblemRecord;
}

export function load(): Store {
  ensureDir();
  if (!existsSync(PATH)) return {};
  try {
    return JSON.parse(readFileSync(PATH, "utf8"));
  } catch {
    return {};
  }
}

function save(store: Store): void {
  ensureDir();
  writeFileSync(PATH, JSON.stringify(store, null, 2));
}

export function get(slug: string): ProblemRecord | undefined {
  return load()[slug];
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

/** 标记开始解题 */
export function markSolving(slug: string, lang?: string): void {
  const store = load();
  const r = store[slug] || baseRecord(slug);
  r.status = r.status === "solved" || r.status === "review" ? r.status : "solving";
  r.attempts += 1;
  if (lang) r.lang = lang;
  store[slug] = r;
  save(store);
}

/** 标记解出 —— 安排首次复习 */
export function markSolved(slug: string, nowIso: string, lang?: string): ProblemRecord {
  const store = load();
  const r = store[slug] || baseRecord(slug);
  r.status = "review";
  r.solvedAt = r.solvedAt || nowIso;
  r.lastReviewAt = nowIso;
  r.reviewStage = 0;
  r.nextReviewAt = addDays(nowIso, INTERVALS[0]);
  if (lang) r.lang = lang;
  store[slug] = r;
  save(store);
  return r;
}

/** 复习通过 —— 推进到下一间隔；最后一阶段后视为掌握（solved） */
export function markReviewed(slug: string, nowIso: string): ProblemRecord {
  const store = load();
  const r = store[slug] || baseRecord(slug);
  r.lastReviewAt = nowIso;
  r.reviewStage = Math.min(r.reviewStage + 1, INTERVALS.length);
  if (r.reviewStage >= INTERVALS.length) {
    r.status = "solved";
    r.nextReviewAt = undefined;
  } else {
    r.status = "review";
    r.nextReviewAt = addDays(nowIso, INTERVALS[r.reviewStage]);
  }
  store[slug] = r;
  save(store);
  return r;
}

export function setNote(slug: string, note: string): void {
  const store = load();
  const r = store[slug] || baseRecord(slug);
  r.note = note;
  store[slug] = r;
  save(store);
}

export function dueReviews(nowIso: string): ProblemRecord[] {
  const now = new Date(nowIso).getTime();
  return Object.values(load())
    .filter((r) => r.status === "review" && r.nextReviewAt && new Date(r.nextReviewAt).getTime() <= now)
    .sort((a, b) => (a.nextReviewAt! < b.nextReviewAt! ? -1 : 1));
}

export function isDone(slug: string): boolean {
  const r = get(slug);
  return !!r && (r.status === "solved" || r.status === "review");
}

function baseRecord(slug: string): ProblemRecord {
  return { slug, status: "todo", attempts: 0, reviewStage: 0 };
}
