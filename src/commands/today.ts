import kleur from "kleur";
import { PROBLEMS, Problem, bySlug } from "../data/neetcode150.js";
import { load, dueReviews } from "../progress.js";
import { nowIso, diffShort } from "../util.js";

interface Opts {
  new?: string;     // 今日新题数量
  review?: string;  // 今日复习上限
}

function diffColor(d: string): string {
  const s = diffShort(d);
  return d === "Easy" ? kleur.green(s) : d === "Medium" ? kleur.yellow(s) : kleur.red(s);
}

function line(p: Problem): string {
  return `[${diffColor(p.difficulty)}] ${p.title} ${kleur.gray(`#${p.id} · ${p.slug}`)}`;
}

export function todayCmd(opts: Opts): void {
  const store = load();
  const newCount = Math.max(0, parseInt(opts.new || "2", 10));
  const reviewCap = Math.max(0, parseInt(opts.review || "3", 10));

  // 到期复习
  const due = dueReviews(nowIso()).slice(0, reviewCap);
  console.log(kleur.bold("\n今日复习（间隔复习到期）"));
  if (due.length === 0) {
    console.log(kleur.gray("  无 —— 暂无到期复习题"));
  } else {
    for (const r of due) {
      const p = bySlug(r.slug);
      if (p) console.log("  " + kleur.cyan("◉ ") + line(p) + kleur.gray(`  (第 ${r.reviewStage + 1} 次回顾)`));
    }
  }

  // 新题：NeetCode 顺序里第一批未完成的
  const isDone = (p: Problem) => {
    const r = store[p.slug];
    return r && (r.status === "solved" || r.status === "review");
  };
  const nextNew = PROBLEMS.filter((p) => !isDone(p)).slice(0, newCount);

  console.log(kleur.bold("\n今日新题（NeetCode 150 顺序）"));
  if (nextNew.length === 0) {
    console.log(kleur.green("  🎉 全部刷完了！"));
  } else {
    for (const p of nextNew) {
      console.log("  " + kleur.gray("· ") + line(p));
    }
    const first = nextNew[0];
    console.log(
      "\n" +
        kleur.gray("开干：") +
        kleur.bold(`lc pull ${first.slug}`) +
        kleur.gray("  → 写代码 → ") +
        kleur.bold(`lc test ${first.slug}`) +
        kleur.gray(" → ") +
        kleur.bold(`lc submit ${first.slug}`)
    );
  }
  console.log();
}
