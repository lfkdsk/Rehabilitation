import kleur from "kleur";
import { execFile } from "node:child_process";
import { platform } from "node:os";
import { loadConfig, saveConfig, requireReady } from "../config.js";
import { extractLeetCodeCookie } from "../chrome.js";
import { LeetCodeClient } from "../api.js";

interface Opts {
  profile?: string;     // Chrome profile，默认 Default
  open?: boolean;       // 是否先打开登录页（commander: --no-open 关闭）
  cn?: boolean;         // 用 leetcode.cn
}

const LOGIN_URL = (cn?: boolean) =>
  cn ? "https://leetcode.cn/accounts/login/" : "https://leetcode.com/accounts/login/";

function openBrowser(url: string): void {
  const cmd = platform() === "darwin" ? "open" : platform() === "win32" ? "start" : "xdg-open";
  execFile(cmd, [url], () => {});
}

/**
 * lc login —— 打开登录页，登录后从 Chrome 自动抓取 cookie 并校验。
 */
export async function loginCmd(opts: Opts): Promise<void> {
  const cfg = loadConfig();
  requireReady(cfg); // 需要先配好 worker + secret

  // 默认先跳转登录页，方便没登录的情况
  if (opts.open !== false) {
    const url = LOGIN_URL(opts.cn);
    console.log(kleur.gray(`打开登录页：${url}`));
    console.log(kleur.gray("→ 在 Chrome 里登录（或确认已登录），完成后回到这里按 Enter…"));
    openBrowser(url);
    await waitEnter();
  }

  console.log(kleur.gray("从 Chrome 读取登录态…（首次会弹钥匙串授权，请点“允许”）"));
  const host = opts.cn ? "leetcode.cn" : "leetcode";
  const { cookie, csrftoken } = extractLeetCodeCookie({ profile: opts.profile, host });

  saveConfig({ cookie });

  // 校验
  const client = new LeetCodeClient(loadConfig());
  try {
    const user = await client.userStatus();
    if (user) {
      console.log(kleur.green(`✓ 已登录：`) + kleur.bold(user) + kleur.gray("  cookie 已写入配置"));
      console.log(kleur.gray(`  csrftoken: ${csrftoken.slice(0, 6)}…（已保存）`));
      console.log(kleur.gray("现在可以：lc pull <题> → 写代码 → lc test → lc submit"));
    } else {
      console.log(
        kleur.yellow("· cookie 已写入，但服务端显示未登录。") +
          " 可能是 Chrome 里其实没登录，或 cookie 已过期。重新登录后再跑 lc login。"
      );
    }
  } catch (e) {
    console.log(
      kleur.yellow("· cookie 已写入，但校验请求失败：") +
        (e instanceof Error ? e.message : String(e))
    );
  }
}

function waitEnter(): Promise<void> {
  return new Promise((resolve) => {
    process.stdin.resume();
    process.stdin.once("data", () => {
      process.stdin.pause();
      resolve();
    });
  });
}
