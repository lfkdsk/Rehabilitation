import kleur from "kleur";

// LC_DEBUG=1（或 --verbose）开启详细日志
let on = !!process.env.LC_DEBUG && process.env.LC_DEBUG !== "0" && process.env.LC_DEBUG !== "false";

export function setDebug(v: boolean): void {
  if (v) on = true;
}
export function isDebug(): boolean {
  return on;
}

/** 详细模式下打印到 stderr，不污染正常输出 */
export function dlog(msg: string): void {
  if (on) console.error(kleur.gray("[debug] " + msg));
}

/** 错误响应体：详细模式不截断，否则截断到 n 字符 */
export function clip(text: string, n = 300): string {
  if (on) return text;
  return text.length > n ? text.slice(0, n) + ` …(+${text.length - n} 字符，LC_DEBUG=1 看全部)` : text;
}

/** 脱敏：日志里别打印完整 cookie / secret */
export function redact(s: string): string {
  if (!s) return "(空)";
  return s.length <= 8 ? "****" : s.slice(0, 4) + "…" + s.slice(-2);
}
