import kleur from "kleur";
import { loadConfig } from "../config.js";
import { LeetCodeClient } from "../api.js";
import { redact } from "../debug.js";

type Level = "ok" | "warn" | "fail";

function mark(level: Level): string {
  return level === "ok" ? kleur.green("✓") : level === "warn" ? kleur.yellow("!") : kleur.red("✗");
}

/** lc doctor —— 逐项自检，定位到底卡在哪一环 */
export async function doctorCmd(): Promise<void> {
  const cfg = loadConfig();
  let failed = false;
  const line = (lvl: Level, label: string, detail = "") => {
    if (lvl === "fail") failed = true;
    console.log(`  ${mark(lvl)} ${label}${detail ? kleur.gray("  " + detail) : ""}`);
  };

  console.log(kleur.bold("\nlc doctor —— 环境自检\n"));

  // 1) 配置
  console.log(kleur.bold("配置"));
  line(cfg.workerUrl ? "ok" : "fail", "workerUrl", cfg.workerUrl || "未设置 → lc config --worker <url>");
  line(cfg.proxySecret ? "ok" : "fail", "proxySecret", cfg.proxySecret ? redact(cfg.proxySecret) : "未设置 → lc config --secret <secret>");
  line(cfg.cookie ? "ok" : "warn", "cookie", cfg.cookie ? redact(cfg.cookie) : "未设置（只影响 test/submit）→ lc login");
  line("ok", "lang", cfg.lang);

  if (!cfg.workerUrl || !cfg.proxySecret) {
    console.log(kleur.red("\n配置不全，后续检查跳过。"));
    process.exitCode = 1;
    return;
  }

  // 2) 中转可达（健康检查，不需要鉴权）
  console.log(kleur.bold("\n中转 Worker"));
  const base = cfg.workerUrl.replace(/\/$/, "");
  try {
    const t0 = Date.now();
    const r = await fetch(base + "/");
    const body = (await r.text()).trim();
    if (r.ok && body === "ok") line("ok", "可达", `HTTP 200 (${Date.now() - t0}ms)`);
    else line("warn", "可达但响应异常", `HTTP ${r.status} body=${body.slice(0, 40)}`);
  } catch (e) {
    line("fail", "连不上", e instanceof Error ? e.message : String(e));
    console.log(kleur.red("\n中转不可达，检查 workerUrl 与网络。"));
    process.exitCode = 1;
    return;
  }

  const client = new LeetCodeClient(cfg);

  // 3) 鉴权 + 转发（拉一条公开数据，不需要登录）
  console.log(kleur.bold("\n鉴权 + 转发"));
  try {
    const q = await client.getQuestion("two-sum");
    line("ok", "密钥有效，可拉题", `示例：#${q.questionFrontendId} ${q.title}`);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/401|unauthorized/i.test(msg)) line("fail", "密钥不匹配（401）", "lc config --secret 与 Worker 的 PROXY_SECRET 要一致");
    else line("fail", "拉题失败", msg);
    failed = true;
  }

  // 4) 登录态
  console.log(kleur.bold("\n登录态"));
  if (!cfg.cookie) {
    line("warn", "未登录", "test/submit 不可用 → lc login");
  } else {
    try {
      const user = await client.userStatus();
      if (user) line("ok", "已登录", user);
      else line("fail", "cookie 失效", "重跑 lc login");
    } catch (e) {
      line("fail", "校验失败", e instanceof Error ? e.message : String(e));
    }
  }

  console.log(
    failed
      ? kleur.red("\n有检查未通过，见上方 ✗。加 -v 看详细日志。")
      : kleur.green("\n全部通过，可以开刷：lc today")
  );
  if (failed) process.exitCode = 1;
}
