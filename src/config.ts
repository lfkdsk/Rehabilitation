import { homedir } from "node:os";
import { join } from "node:path";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";

export interface Config {
  workerUrl: string;      // https://lc-rehab-proxy.xxx.workers.dev
  proxySecret: string;    // 与 worker PROXY_SECRET 一致
  cookie: string;         // "LEETCODE_SESSION=...; csrftoken=..."
  lang: string;           // 默认提交语言的 langSlug，如 java/cpp/python3
  solutionsDir: string;   // 本地解题文件目录
}

export const CONFIG_DIR = join(homedir(), ".lc-rehab");
const CONFIG_PATH = join(CONFIG_DIR, "config.json");

const DEFAULTS: Config = {
  workerUrl: "",
  proxySecret: "",
  cookie: "",
  lang: "python3",
  solutionsDir: join(process.cwd(), "solutions"),
};

export function ensureDir(): void {
  if (!existsSync(CONFIG_DIR)) mkdirSync(CONFIG_DIR, { recursive: true });
}

export function loadConfig(): Config {
  ensureDir();
  if (!existsSync(CONFIG_PATH)) return { ...DEFAULTS };
  try {
    const raw = JSON.parse(readFileSync(CONFIG_PATH, "utf8"));
    return { ...DEFAULTS, ...raw };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveConfig(cfg: Partial<Config>): Config {
  const merged = { ...loadConfig(), ...cfg };
  ensureDir();
  writeFileSync(CONFIG_PATH, JSON.stringify(merged, null, 2));
  return merged;
}

export function requireReady(cfg: Config): void {
  const missing: string[] = [];
  if (!cfg.workerUrl) missing.push("workerUrl");
  if (!cfg.proxySecret) missing.push("proxySecret");
  if (missing.length) {
    throw new Error(
      `尚未配置 ${missing.join(", ")}。先运行：lc config --worker <url> --secret <secret>`
    );
  }
}
