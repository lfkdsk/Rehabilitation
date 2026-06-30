/**
 * 从本机 Chrome 的 cookie 库读取 LeetCode 登录态（macOS）。
 *
 * macOS Chrome 用 AES-128-CBC 加密 cookie：
 *   key = PBKDF2-SHA1(钥匙串里的 "Chrome Safe Storage" 密码, salt="saltysalt", 1003 次, 16B)
 *   iv  = 16 个 0x20
 * 新版 Chrome 解密后明文前会多一段 32 字节的域名 SHA256，需要剥掉。
 */
import { execFileSync } from "node:child_process";
import { createDecipheriv, pbkdf2Sync } from "node:crypto";
import { homedir, tmpdir, platform } from "node:os";
import { join } from "node:path";
import { copyFileSync, existsSync, rmSync } from "node:fs";

export interface ExtractResult {
  cookie: string;        // "LEETCODE_SESSION=...; csrftoken=..."
  session: string;
  csrftoken: string;
}

const WANTED = ["LEETCODE_SESSION", "csrftoken"];

function sqlite3Bin(): string {
  for (const p of ["sqlite3", "/usr/bin/sqlite3"]) {
    try {
      execFileSync(p, ["--version"], { stdio: "ignore" });
      return p;
    } catch {
      /* try next */
    }
  }
  throw new Error("找不到 sqlite3，无法读取 Chrome cookie 库");
}

function chromeCookieDb(profile: string): string {
  const base = join(homedir(), "Library", "Application Support", "Google", "Chrome");
  const db = join(base, profile, "Cookies");
  if (!existsSync(db)) {
    throw new Error(`Chrome profile 未找到 cookie 库：${db}`);
  }
  return db;
}

function safeStorageKey(): Buffer {
  let pw: string;
  try {
    pw = execFileSync(
      "security",
      ["find-generic-password", "-ws", "Chrome Safe Storage"],
      { encoding: "utf8" }
    ).trim();
  } catch {
    throw new Error(
      "读取钥匙串失败（需在弹窗点“允许”）。可重试，或改用手动：lc config --cookie \"...\""
    );
  }
  return pbkdf2Sync(pw, "saltysalt", 1003, 16, "sha1");
}

function decryptValue(encHex: string, key: Buffer): string {
  const enc = Buffer.from(encHex, "hex");
  const version = enc.subarray(0, 3).toString();
  if (version !== "v10") {
    // 未加密 / 其它格式：直接当明文（去掉可能的版本前缀）
    return enc.toString("utf8");
  }
  const iv = Buffer.alloc(16, 0x20);
  const decipher = createDecipheriv("aes-128-cbc", key, iv);
  decipher.setAutoPadding(false);
  let out = Buffer.concat([decipher.update(enc.subarray(3)), decipher.final()]);
  // 去 PKCS7 padding
  const pad = out[out.length - 1];
  if (pad > 0 && pad <= 16) out = out.subarray(0, out.length - pad);

  const printable = (b: Buffer) => b.length > 0 && /^[\x20-\x7e]+$/.test(b.toString("latin1"));
  // 新版 Chrome 明文前有 32B 域名哈希；旧版没有。哪个可打印用哪个。
  if (printable(out)) return out.toString("utf8");
  return out.subarray(32).toString("utf8");
}

export function extractLeetCodeCookie(opts: { profile?: string; host?: string } = {}): ExtractResult {
  if (platform() !== "darwin") {
    throw new Error("自动抓取目前仅支持 macOS Chrome。其它平台请用 lc config --cookie \"...\"");
  }
  const profile = opts.profile || "Default";
  const hostLike = `%${opts.host || "leetcode"}%`;

  const db = chromeCookieDb(profile);
  const tmp = join(tmpdir(), `lc-ck-${process.pid}.db`);
  copyFileSync(db, tmp); // Chrome 运行时库可能被锁，复制后以 immutable 打开

  try {
    const sql =
      `SELECT name||':::'||hex(encrypted_value) FROM cookies ` +
      `WHERE host_key LIKE '${hostLike}' AND name IN ('${WANTED.join("','")}');`;
    const raw = execFileSync(sqlite3Bin(), [`file:${tmp}?immutable=1`, sql], { encoding: "utf8" });
    const key = safeStorageKey();

    const map: Record<string, string> = {};
    for (const line of raw.split("\n").filter(Boolean)) {
      const i = line.indexOf(":::");
      if (i < 0) continue;
      const name = line.slice(0, i);
      const hex = line.slice(i + 3);
      map[name] = decryptValue(hex, key);
    }

    const session = map["LEETCODE_SESSION"];
    const csrftoken = map["csrftoken"];
    if (!session || !csrftoken) {
      throw new Error(
        "Chrome 里没找到完整的 LeetCode 登录 cookie。请先在 Chrome 登录 LeetCode（lc login 会自动打开登录页）。"
      );
    }
    return {
      session,
      csrftoken,
      cookie: `LEETCODE_SESSION=${session}; csrftoken=${csrftoken}`,
    };
  } finally {
    rmSync(tmp, { force: true });
  }
}
