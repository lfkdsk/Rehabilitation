import { join } from "node:path";
import TurndownService from "turndown";
import { Problem } from "./data/neetcode150.js";
import { LangInfo } from "./langs.js";
import { Config } from "./config.js";

const td = new TurndownService({ codeBlockStyle: "fenced", headingStyle: "atx" });
// 保留 <pre> 内换行（示例输入输出）
td.addRule("pre", {
  filter: ["pre"],
  replacement: (_c, node) => "\n```\n" + (node.textContent || "").trim() + "\n```\n",
});

export function htmlToMarkdown(html: string): string {
  try {
    return td.turndown(html || "").replace(/\n{3,}/g, "\n\n");
  } catch {
    return (html || "").replace(/<[^>]+>/g, "");
  }
}

/** solutions/0001-two-sum.py 形式的本地文件路径 */
export function solutionPath(cfg: Config, p: Problem, lang: LangInfo): string {
  const num = String(p.order).padStart(4, "0");
  return join(cfg.solutionsDir, `${num}-${p.slug}.${lang.ext}`);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function diffShort(d: string): string {
  return d === "Easy" ? "E" : d === "Medium" ? "M" : "H";
}
