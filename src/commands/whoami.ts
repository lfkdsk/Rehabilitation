import kleur from "kleur";
import { loadConfig, requireReady } from "../config.js";
import { LeetCodeClient } from "../api.js";

/** lc whoami —— 查看当前登录态是否有效 */
export async function whoamiCmd(): Promise<void> {
  const cfg = loadConfig();
  requireReady(cfg);

  if (!cfg.cookie) {
    console.log(kleur.yellow("未设置 cookie。") + " 运行 lc login 登录。");
    return;
  }

  const client = new LeetCodeClient(cfg);
  const user = await client.userStatus();
  if (user) {
    console.log(kleur.green("✓ 已登录：") + kleur.bold(user));
  } else {
    console.log(kleur.red("✗ cookie 已失效。") + " 重跑 lc login。");
    process.exitCode = 1;
  }
}
