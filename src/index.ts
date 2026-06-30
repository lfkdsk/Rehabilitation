#!/usr/bin/env node
import { Command } from "commander";
import kleur from "kleur";

// Node 18+ 才有全局 fetch；v16 会报 "fetch is not defined"
if (typeof fetch === "undefined") {
  console.error(
    kleur.red(`需要 Node 18 及以上（当前 ${process.version}）。`) +
      "\n用 nvm 切换：nvm use 20"
  );
  process.exit(1);
}
import { configCmd } from "./commands/config.js";
import { loginCmd } from "./commands/login.js";
import { whoamiCmd } from "./commands/whoami.js";
import { doctorCmd } from "./commands/doctor.js";
import { resetCmd } from "./commands/reset.js";
import { setDebug, isDebug } from "./debug.js";
import { planCmd } from "./commands/plan.js";
import { todayCmd } from "./commands/today.js";
import { showCmd } from "./commands/show.js";
import { pullCmd } from "./commands/pull.js";
import { testCmd } from "./commands/test.js";
import { submitCmd } from "./commands/submit.js";
import { doneCmd } from "./commands/done.js";

const program = new Command();

program
  .name("lc")
  .description("LeetCode 复健工具 —— 经 Cloudflare Worker 隐蔽刷题 + NeetCode 150 指导")
  .version("0.1.0")
  .option("-v, --verbose", "详细日志（等价 LC_DEBUG=1）：打印每次请求/响应、完整错误体")
  .hook("preAction", (thisCmd) => {
    if (thisCmd.opts().verbose) setDebug(true);
  });

program
  .command("config")
  .description("查看 / 设置配置（worker、secret、cookie、语言）")
  .option("--worker <url>", "Cloudflare Worker 地址")
  .option("--secret <secret>", "代理鉴权密钥（与 worker PROXY_SECRET 一致）")
  .option("--cookie <cookie>", '登录 Cookie，形如 "LEETCODE_SESSION=...; csrftoken=..."')
  .option("--lang <lang>", "默认刷题语言（java/cpp/python3/typescript...）")
  .option("--dir <path>", "本地解题文件目录")
  .option("--show", "仅查看当前配置")
  .action(configCmd);

program
  .command("login")
  .description("打开登录页并从 Chrome 自动抓取登录 cookie（macOS）")
  .option("--profile <name>", "Chrome profile 目录名（默认 Default）")
  .option("--no-open", "不自动打开登录页，直接抓取已登录的 cookie")
  .option("--cn", "使用 leetcode.cn")
  .action(wrap(loginCmd));

program
  .command("whoami")
  .description("查看当前登录态是否有效")
  .action(wrap(whoamiCmd));

program
  .command("doctor")
  .description("自检：配置 / 中转可达 / 鉴权 / 登录态，逐项报告")
  .action(wrap(doctorCmd));

program
  .command("plan")
  .description("查看 NeetCode 150 进度总览")
  .option("--group <name>", "查看某个专题")
  .option("--all", "展开全部题目")
  .action(planCmd);

program
  .command("today")
  .description("今日任务：到期复习 + 下一批新题")
  .option("--new <n>", "新题数量（默认 2）")
  .option("--review <n>", "复习上限（默认 3）")
  .action(todayCmd);

program
  .command("show <题号|slug>")
  .description("拉取并显示题面")
  .action(wrap(showCmd));

program
  .command("pull <题号|slug>")
  .description("拉题并生成本地解题文件（含题面、测试数据、官方模板）")
  .option("--lang <lang>", "语言，覆盖默认配置")
  .option("--force", "覆盖已存在文件")
  .option("--no-desc", "不写入题面/测试数据，只留代码模板")
  .action(wrap(pullCmd));

program
  .command("test <题号|slug>")
  .description("用样例（或自定义输入）在线自测")
  .option("--lang <lang>", "语言")
  .option("--input <file>", "自定义输入文件")
  .action(wrap(testCmd));

program
  .command("submit <题号|slug>")
  .description("提交并轮询判题结果，AC 后自动记进度")
  .option("--lang <lang>", "语言")
  .action(wrap(submitCmd));

program
  .command("reset")
  .description("清理本地记录（进度 / 配置 / cookie / 解题文件）")
  .option("--progress", "只清进度/复习记录")
  .option("--cookie", "只退登录（清 cookie，保留 worker/secret）")
  .option("--config", "清整个配置（worker/secret/cookie/语言）")
  .option("--solutions", "删本地解题文件")
  .option("--all", "进度 + 配置 + 解题文件全清")
  .option("--yes", "跳过确认")
  .action(wrap(resetCmd));

program
  .command("done <题号|slug>")
  .description("手动标记进度（不联网）")
  .option("--review", "标记一次复习通过（推进间隔）")
  .option("--note <text>", "添加备注")
  .action(doneCmd);

program.parseAsync(process.argv);

// 统一捕获异步命令错误，打印友好信息
function wrap<A extends any[]>(fn: (...args: A) => Promise<void>) {
  return async (...args: A) => {
    try {
      await fn(...args);
    } catch (e) {
      console.error(kleur.red("✗ " + (e instanceof Error ? e.message : String(e))));
      if (isDebug() && e instanceof Error && e.stack) {
        console.error(kleur.gray(e.stack.split("\n").slice(1).join("\n")));
      } else {
        console.error(kleur.gray("  加 -v / --verbose（或 LC_DEBUG=1）看详细日志"));
      }
      process.exit(1);
    }
  };
}
