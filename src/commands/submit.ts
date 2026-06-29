import kleur from "kleur";
import { loadConfig, requireReady } from "../config.js";
import { LeetCodeClient, JudgeResult } from "../api.js";
import { resolve } from "../data/neetcode150.js";
import { findSolution } from "./solve.js";
import { markSolved } from "../progress.js";
import { nowIso } from "../util.js";

interface Opts {
  lang?: string;
}

export async function submitCmd(key: string, opts: Opts): Promise<void> {
  const cfg = loadConfig();
  requireReady(cfg);
  const slug = resolve(key)?.slug || key;

  const client = new LeetCodeClient(cfg);
  const q = await client.getQuestion(slug);
  const sol = findSolution(cfg, slug, q, opts.lang);

  console.log(kleur.gray(`提交 ${sol.lang.label}：${sol.file}\n判题中…`));
  const id = await client.submit(slug, q.questionId, sol.lang.slug, sol.code);
  const res = await client.poll(id, 45000);

  const accepted = printSubmit(res);
  if (accepted) {
    const r = markSolved(slug, nowIso(), sol.lang.slug);
    console.log(
      kleur.green(`\n✓ 已记入进度，安排复习：`) +
        kleur.gray(`${r.nextReviewAt?.slice(0, 10)} 回顾（lc today 会提醒）`)
    );
  }
}

function printSubmit(r: JudgeResult): boolean {
  if (r.compile_error || r.full_compile_error) {
    console.log(kleur.red("\n✗ 编译错误"));
    console.log(r.full_compile_error || r.compile_error);
    return false;
  }
  if (r.runtime_error) {
    console.log(kleur.red("\n✗ 运行错误"));
    console.log(r.runtime_error);
    if (r.last_testcase) console.log(kleur.gray("出错用例：\n" + r.last_testcase));
    return false;
  }

  const msg = r.status_msg || "Unknown";
  const accepted = r.status_code === 10 && msg === "Accepted";
  if (accepted) {
    console.log(kleur.green().bold(`\n✓ Accepted`));
    console.log(
      `  通过 ${r.total_correct}/${r.total_testcases}` +
        kleur.gray(`   用时 ${r.status_runtime}  内存 ${r.status_memory}`)
    );
  } else {
    console.log(kleur.red().bold(`\n✗ ${msg}`));
    if (r.total_testcases) console.log(`  通过 ${r.total_correct}/${r.total_testcases}`);
    if (r.last_testcase) console.log(kleur.gray("最后用例：\n" + r.last_testcase));
    if (r.expected_output != null) {
      console.log(kleur.gray("你的输出 : " + r.code_answer?.join(" | ")));
      console.log(kleur.gray("预期输出 : " + r.expected_output));
    }
  }
  return accepted;
}
