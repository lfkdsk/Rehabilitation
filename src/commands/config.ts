import kleur from "kleur";
import { loadConfig, saveConfig } from "../config.js";
import { resolveLang } from "../langs.js";

interface Opts {
  worker?: string;
  secret?: string;
  cookie?: string;
  lang?: string;
  dir?: string;
  show?: boolean;
}

export function configCmd(opts: Opts): void {
  if (opts.show || Object.keys(opts).length === 0) {
    const c = loadConfig();
    console.log(kleur.bold("当前配置：\n"));
    console.log(`  workerUrl    : ${c.workerUrl || kleur.gray("(未设置)")}`);
    console.log(`  proxySecret  : ${c.proxySecret ? kleur.gray("****已设置****") : kleur.gray("(未设置)")}`);
    console.log(`  cookie       : ${c.cookie ? kleur.gray("****已设置****") : kleur.gray("(未设置)")}`);
    console.log(`  lang         : ${c.lang}`);
    console.log(`  solutionsDir : ${c.solutionsDir}`);
    return;
  }

  const patch: Record<string, string> = {};
  if (opts.worker) patch.workerUrl = opts.worker.replace(/\/$/, "");
  if (opts.secret) patch.proxySecret = opts.secret;
  if (opts.cookie) patch.cookie = opts.cookie.trim();
  if (opts.dir) patch.solutionsDir = opts.dir;
  if (opts.lang) {
    const l = resolveLang(opts.lang);
    if (!l) {
      console.error(kleur.red(`未知语言：${opts.lang}`));
      process.exit(1);
    }
    patch.lang = l.slug;
  }

  saveConfig(patch);
  console.log(kleur.green("✓ 配置已保存"));
  configCmd({ show: true });
}
