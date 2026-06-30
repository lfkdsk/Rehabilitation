import kleur from "kleur";
import { join } from "node:path";
import { existsSync, rmSync, statSync, readdirSync } from "node:fs";
import { createInterface } from "node:readline";
import { CONFIG_DIR, loadConfig, saveConfig } from "../config.js";

interface Opts {
  progress?: boolean;
  cookie?: boolean;
  config?: boolean;
  solutions?: boolean;
  all?: boolean;
  yes?: boolean;
}

const PROGRESS = join(CONFIG_DIR, "progress.json");
const CONFIG = join(CONFIG_DIR, "config.json");

function exists(p: string): boolean {
  return existsSync(p);
}

function describe(p: string): string {
  try {
    const s = statSync(p);
    if (s.isDirectory()) {
      const n = readdirSync(p).length;
      return kleur.gray(`(目录，${n} 项)`);
    }
    return kleur.gray(`(${s.size} 字节)`);
  } catch {
    return "";
  }
}

/** lc reset —— 清理本地记录（进度 / 配置 / cookie / 解题文件） */
export async function resetCmd(opts: Opts): Promise<void> {
  const solDir = loadConfig().solutionsDir;

  // 决定要清理的目标
  let targets = {
    progress: !!opts.progress || !!opts.all,
    config: !!opts.config || !!opts.all,
    cookie: !!opts.cookie, // --all 不动 config 里的 cookie 之外项？all 已含 config
    solutions: !!opts.solutions || !!opts.all,
  };

  // 没给任何范围：只展示现状 + 用法，绝不删
  const noScope =
    !opts.progress && !opts.cookie && !opts.config && !opts.solutions && !opts.all;
  if (noScope) {
    console.log(kleur.bold("\n本地记录现状：\n"));
    console.log(`  进度   ${exists(PROGRESS) ? describe(PROGRESS) : kleur.gray("(无)")}   ${PROGRESS}`);
    console.log(`  配置   ${exists(CONFIG) ? describe(CONFIG) : kleur.gray("(无)")}   ${CONFIG}`);
    console.log(`  解题   ${exists(solDir) ? describe(solDir) : kleur.gray("(无)")}   ${solDir}`);
    console.log(
      "\n" +
        kleur.bold("选择清理范围：") +
        "\n  lc reset --progress      只清进度/复习记录" +
        "\n  lc reset --cookie        只退登录（清 cookie，保留 worker/secret）" +
        "\n  lc reset --config        清整个配置（worker/secret/cookie/语言）" +
        "\n  lc reset --solutions     删本地解题文件" +
        "\n  lc reset --all           进度 + 配置 + 解题文件全清" +
        kleur.gray("\n（加 --yes 跳过确认）")
    );
    return;
  }

  // 列出将执行的操作
  const actions: { label: string; run: () => void }[] = [];
  if (targets.progress && exists(PROGRESS))
    actions.push({ label: `删除进度 ${PROGRESS}`, run: () => rmSync(PROGRESS, { force: true }) });
  if (targets.config && exists(CONFIG))
    actions.push({ label: `删除配置 ${CONFIG}`, run: () => rmSync(CONFIG, { force: true }) });
  if (targets.cookie && !targets.config)
    actions.push({ label: `清除 cookie（退登录，保留 worker/secret）`, run: () => saveConfig({ cookie: "" }) });
  if (targets.solutions && exists(solDir))
    actions.push({ label: `删除解题目录 ${solDir} ${describe(solDir)}`, run: () => rmSync(solDir, { recursive: true, force: true }) });

  if (actions.length === 0) {
    console.log(kleur.gray("没有可清理的目标（对应记录本就不存在）。"));
    return;
  }

  console.log(kleur.bold("\n将执行：\n"));
  for (const a of actions) console.log("  " + kleur.red("✗ ") + a.label);

  if (!opts.yes) {
    const ok = await confirm(kleur.yellow("\n确认清理？此操作不可撤销 [y/N] "));
    if (!ok) {
      console.log(kleur.gray("已取消。"));
      return;
    }
  }

  for (const a of actions) a.run();
  console.log(kleur.green("\n✓ 已清理"));
}

function confirm(prompt: string): Promise<boolean> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question(prompt, (ans) => {
      rl.close();
      resolve(/^y(es)?$/i.test(ans.trim()));
    });
  });
}
