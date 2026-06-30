import kleur from "kleur";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import { loadConfig, requireReady } from "../config.js";
import { LeetCodeClient } from "../api.js";
import { resolve, bySlug } from "../data/neetcode150.js";
import { resolveLang, LangInfo } from "../langs.js";
import { solutionPath, htmlToMarkdown } from "../util.js";
import { markSolving } from "../progress.js";

interface Opts {
  lang?: string;
  force?: boolean;
  desc?: boolean; // commander: --no-desc 关闭，默认写入题面
}

export async function pullCmd(key: string, opts: Opts): Promise<void> {
  const cfg = loadConfig();
  requireReady(cfg);

  const meta = resolve(key);
  const slug = meta?.slug || key;
  const lang: LangInfo | undefined = resolveLang(opts.lang || cfg.lang);
  if (!lang) {
    console.error(kleur.red(`未知语言：${opts.lang || cfg.lang}`));
    process.exit(1);
  }

  const client = new LeetCodeClient(cfg);
  const q = await client.getQuestion(slug);

  const snippet = q.codeSnippets.find((s) => s.langSlug === lang.slug);
  if (!snippet) {
    console.error(
      kleur.red(`该题没有 ${lang.label} 模板。可选：`) +
        " " +
        q.codeSnippets.map((s) => s.langSlug).join(", ")
    );
    process.exit(1);
  }

  // 用 neetcode order 命名；非 150 题用题号兜底
  const p = bySlug(slug) || {
    order: Number(q.questionFrontendId) || 0,
    slug,
  } as any;
  const file = solutionPath(cfg, p, lang);

  if (existsSync(file) && !opts.force) {
    console.log(kleur.yellow(`已存在：${file}`));
    console.log(kleur.gray("加 --force 覆盖；或直接编辑后 lc test / lc submit"));
    return;
  }

  // 把完整题面 + 判题测试数据写进文件头注释，方便离线看
  let body = "";
  if (opts.desc !== false) {
    const lines: string[] = [
      `${q.questionFrontendId}. ${q.title}  [${q.difficulty}]` +
        (meta ? `  · ${meta.group}` : ""),
      `https://leetcode.com/problems/${q.titleSlug}/`,
      "",
      ...htmlToMarkdown(q.content).split("\n"),
    ];
    // 判题输入（lc test 默认就喂这份）
    if (q.exampleTestcases?.trim()) {
      lines.push(
        "",
        "─".repeat(48),
        "测试数据（lc test 用的判题输入 / exampleTestcases）:",
        "",
        ...q.exampleTestcases.split("\n")
      );
    }
    body = commentBlock(lang, lines) + "\n\n";
  }

  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body + snippet.code + "\n");
  markSolving(slug, lang.slug);

  console.log(kleur.green("✓ 已生成：") + file);
  console.log(kleur.gray(`写完后：`) + ` lc test ${slug} ` + kleur.gray("/") + ` lc submit ${slug}`);
}

function commentBlock(lang: LangInfo, lines: string[]): string {
  const body = lines.join("\n");
  if (["py", "rb"].includes(lang.ext)) {
    return '"""\n' + body + '\n"""';
  }
  // C 系 / Java / TS / JS / Go / Rust 等用块注释
  return "/*\n" + body.replace(/\*\//g, "*​/") + "\n*/";
}
