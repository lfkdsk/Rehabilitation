import kleur from "kleur";
import { GROUPS, PROBLEMS, Problem } from "../data/neetcode150.js";
import { load } from "../progress.js";
import { diffShort } from "../util.js";

interface Opts {
  group?: string;
  all?: boolean;
}

function bar(done: number, total: number, width = 16): string {
  const filled = total === 0 ? 0 : Math.round((done / total) * width);
  return kleur.green("█".repeat(filled)) + kleur.gray("░".repeat(width - filled));
}

function statusMark(status?: string): string {
  switch (status) {
    case "solved": return kleur.green("✓");
    case "review": return kleur.cyan("◉");
    case "solving": return kleur.yellow("◐");
    default: return kleur.gray("·");
  }
}

function diffColor(d: string): string {
  const s = diffShort(d);
  return d === "Easy" ? kleur.green(s) : d === "Medium" ? kleur.yellow(s) : kleur.red(s);
}

export function planCmd(opts: Opts): void {
  const store = load();
  const isDone = (p: Problem) => {
    const r = store[p.slug];
    return r && (r.status === "solved" || r.status === "review");
  };

  // 单组详细视图
  if (opts.group) {
    const g = GROUPS.find((x) => x.toLowerCase().includes(opts.group!.toLowerCase()));
    if (!g) {
      console.error(kleur.red(`未找到专题：${opts.group}`));
      console.log("可选：\n  " + GROUPS.join("\n  "));
      return;
    }
    printGroup(g, store);
    return;
  }

  // 总览
  let totalDone = 0;
  console.log(kleur.bold("\nNeetCode 150 复健进度\n"));
  for (const g of GROUPS) {
    const ps = PROBLEMS.filter((p) => p.group === g);
    const done = ps.filter(isDone).length;
    totalDone += done;
    const head = `${bar(done, ps.length)} ${String(done).padStart(2)}/${String(ps.length).padEnd(2)}  ${g}`;
    console.log("  " + head);
    if (opts.all) printGroup(g, store, true);
  }
  console.log(
    "\n  " +
      kleur.bold(`合计 ${totalDone}/${PROBLEMS.length}`) +
      kleur.gray(`  ·  lc plan --group <专题> 查看某组；lc plan --all 展开全部；lc today 取今日任务`)
  );
}

function printGroup(g: string, store: ReturnType<typeof load>, indent = false): void {
  const pad = indent ? "      " : "  ";
  if (!indent) console.log(kleur.bold(`\n${g}\n`));
  for (const p of PROBLEMS.filter((x) => x.group === g)) {
    const r = store[p.slug];
    console.log(
      `${pad}${statusMark(r?.status)} ${kleur.gray(String(p.order).padStart(3))} ` +
        `[${diffColor(p.difficulty)}] ${p.title} ${kleur.gray("#" + p.id)}`
    );
  }
}
