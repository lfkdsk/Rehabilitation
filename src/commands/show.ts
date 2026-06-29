import kleur from "kleur";
import { loadConfig, requireReady } from "../config.js";
import { LeetCodeClient } from "../api.js";
import { resolve } from "../data/neetcode150.js";
import { htmlToMarkdown } from "../util.js";

export async function showCmd(key: string): Promise<void> {
  const cfg = loadConfig();
  requireReady(cfg);
  const p = resolve(key);
  const slug = p?.slug || key;

  const client = new LeetCodeClient(cfg);
  const q = await client.getQuestion(slug);

  console.log(
    "\n" +
      kleur.bold(`${q.questionFrontendId}. ${q.title}`) +
      "  " +
      diffColor(q.difficulty) +
      (p ? kleur.gray(`   [${p.group}]`) : "")
  );
  console.log(kleur.gray(`https://leetcode.com/problems/${q.titleSlug}/  （经 Worker 访问）\n`));
  console.log(htmlToMarkdown(q.content));
  console.log();
}

function diffColor(d: string): string {
  return d === "Easy" ? kleur.green(d) : d === "Medium" ? kleur.yellow(d) : kleur.red(d);
}
