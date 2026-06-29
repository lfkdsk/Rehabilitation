/** test / submit 共用：定位本地解题文件并读出代码 + 语言 */
import { existsSync, readFileSync } from "node:fs";
import { Config } from "../config.js";
import { Problem, bySlug } from "../data/neetcode150.js";
import { LANGS, LangInfo, resolveLang } from "../langs.js";
import { solutionPath } from "../util.js";
import { QuestionData } from "../api.js";

export interface SolveFile {
  file: string;
  code: string;
  lang: LangInfo;
}

export function findSolution(
  cfg: Config,
  slug: string,
  q: QuestionData,
  langOpt?: string
): SolveFile {
  const p: Problem =
    bySlug(slug) ||
    ({ order: Number(q.questionFrontendId) || 0, slug } as Problem);

  // 指定语言优先；否则配置语言；否则扫描所有语言找到第一个存在的文件
  const tryLangs: LangInfo[] = [];
  const want = resolveLang(langOpt || cfg.lang);
  if (want) tryLangs.push(want);
  for (const l of LANGS) if (!tryLangs.includes(l)) tryLangs.push(l);

  for (const lang of tryLangs) {
    const file = solutionPath(cfg, p, lang);
    if (existsSync(file)) {
      return { file, code: readFileSync(file, "utf8"), lang };
    }
  }
  throw new Error(
    `没找到本地解题文件。先运行：lc pull ${slug}` +
      (langOpt ? ` --lang ${langOpt}` : "")
  );
}
