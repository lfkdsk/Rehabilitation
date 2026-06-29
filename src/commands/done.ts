import kleur from "kleur";
import { resolve } from "../data/neetcode150.js";
import { markSolved, markReviewed, setNote, get } from "../progress.js";
import { nowIso } from "../util.js";

interface Opts {
  review?: boolean;   // 标记一次复习通过（推进间隔）
  note?: string;
}

/** 不联网的手动进度标记：lc done <题> [--review] [--note "..."] */
export function doneCmd(key: string, opts: Opts): void {
  const p = resolve(key);
  const slug = p?.slug || key;

  if (opts.note != null) {
    setNote(slug, opts.note);
    console.log(kleur.green("✓ 备注已保存"));
  }

  let r;
  if (opts.review) {
    r = markReviewed(slug, nowIso());
    console.log(kleur.cyan(`◉ 复习通过 ${slug}`));
  } else {
    r = markSolved(slug, nowIso());
    console.log(kleur.green(`✓ 标记已解出 ${slug}`));
  }

  if (r.nextReviewAt) {
    console.log(kleur.gray(`  下次复习：${r.nextReviewAt.slice(0, 10)}（第 ${r.reviewStage + 1} 阶段）`));
  } else if (r.status === "solved") {
    console.log(kleur.gray("  已完成全部复习周期，标记为掌握 ✓"));
  }

  const cur = get(slug);
  if (cur?.note) console.log(kleur.gray(`  备注：${cur.note}`));
}
