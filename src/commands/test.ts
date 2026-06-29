import kleur from "kleur";
import { readFileSync } from "node:fs";
import { loadConfig, requireReady } from "../config.js";
import { LeetCodeClient, JudgeResult } from "../api.js";
import { resolve } from "../data/neetcode150.js";
import { findSolution } from "./solve.js";

interface Opts {
  lang?: string;
  input?: string;   // 自定义测试输入（文件路径）
}

export async function testCmd(key: string, opts: Opts): Promise<void> {
  const cfg = loadConfig();
  requireReady(cfg);
  const slug = resolve(key)?.slug || key;

  const client = new LeetCodeClient(cfg);
  const q = await client.getQuestion(slug);
  const sol = findSolution(cfg, slug, q, opts.lang);

  const dataInput = opts.input ? readFileSync(opts.input, "utf8") : q.exampleTestcases;

  console.log(kleur.gray(`运行 ${sol.lang.label}：${sol.file}`));
  console.log(kleur.gray("输入：\n" + indent(dataInput)));
  console.log(kleur.gray("\n判题中…"));

  const id = await client.interpret(slug, q.questionId, sol.lang.slug, sol.code, dataInput);
  const res = await client.poll(id);
  printRun(res);
}

function indent(s: string): string {
  return s.split("\n").map((l) => "    " + l).join("\n");
}

function printRun(r: JudgeResult): void {
  if (r.compile_error || r.full_compile_error) {
    console.log(kleur.red("\n✗ 编译错误"));
    console.log(r.full_compile_error || r.compile_error);
    return;
  }
  if (r.runtime_error) {
    console.log(kleur.red("\n✗ 运行错误"));
    console.log(r.runtime_error);
    return;
  }
  const got = (r.code_answer || []).join(" | ");
  const exp = (r.expected_code_answer || []).join(" | ");
  const ok = r.status_code === 10 && (exp === "" || got === exp);

  console.log(ok ? kleur.green("\n✓ 自测通过") : kleur.yellow("\n· 自测完成（对照预期）"));
  console.log("  你的输出 : " + (got || kleur.gray("(空)")));
  if (exp) console.log("  预期输出 : " + exp);
  if (r.std_output && r.std_output.trim()) {
    console.log(kleur.gray("  stdout   : " + r.std_output.trim()));
  }
  if (r.status_runtime) console.log(kleur.gray(`  用时 ${r.status_runtime}  内存 ${r.status_memory || "-"}`));
}
