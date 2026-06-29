/**
 * LeetCode 复健代理 —— Cloudflare Worker 透明反向代理。
 *
 * 设计目标：本机只与 *.workers.dev（或你的自定义域）建立 TLS 连接，
 * 真正的请求路径 / 主机名都在 TLS 内部，本地网络监控只能看到一个
 * 普通的 Cloudflare 域名，发现不了你在访问 leetcode。
 *
 * 工作方式（路径透传）：
 *   CLI  ->  POST https://<worker>/graphql/                （携带 X-LC-* 头）
 *   Worker -> POST https://leetcode.com/graphql/           （补齐 Cookie / CSRF / Referer）
 *
 * 鉴权：请求需带 `Authorization: Bearer <PROXY_SECRET>`，否则 401，
 *       避免你的代理被别人当公开跳板用。
 */

export interface Env {
  UPSTREAM: string;        // 例如 https://leetcode.com
  PROXY_SECRET: string;    // wrangler secret put PROXY_SECRET
}

// 透传给上游的请求头里，这些由我们自己控制，需剔除/覆盖
const STRIP_REQUEST_HEADERS = new Set([
  "authorization",
  "x-lc-cookie",
  "x-lc-referer",
  "host",
  "cf-connecting-ip",
  "cf-ipcountry",
  "cf-ray",
  "cf-visitor",
  "x-forwarded-for",
  "x-forwarded-proto",
  "x-real-ip",
]);

// 从上游响应里剔除的头（避免 CORS / 编码 / 安全策略干扰本地解析）
const STRIP_RESPONSE_HEADERS = new Set([
  "content-encoding",
  "content-length",
  "transfer-encoding",
  "connection",
  "set-cookie", // 由 CLI 自行管理 cookie，不回传 Set-Cookie
  "content-security-policy",
  "content-security-policy-report-only",
  "strict-transport-security",
  "x-frame-options",
]);

function parseCsrf(cookie: string): string | null {
  const m = cookie.match(/csrftoken=([^;]+)/);
  return m ? m[1] : null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // 健康检查 / 伪装成普通站点：未带鉴权直接访问根路径返回 200 占位
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") {
      return new Response("ok", { status: 200 });
    }

    // CORS 预检（方便将来从浏览器扩展调用）
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    // 鉴权
    const auth = request.headers.get("authorization") || "";
    const token = auth.replace(/^Bearer\s+/i, "");
    if (!env.PROXY_SECRET || token !== env.PROXY_SECRET) {
      return new Response("unauthorized", { status: 401 });
    }

    const upstream = (env.UPSTREAM || "https://leetcode.com").replace(/\/$/, "");
    const target = upstream + url.pathname + url.search;

    // 组装转发请求头
    const headers = new Headers();
    for (const [k, v] of request.headers) {
      if (!STRIP_REQUEST_HEADERS.has(k.toLowerCase())) headers.set(k, v);
    }

    const cookie = request.headers.get("x-lc-cookie") || "";
    if (cookie) headers.set("cookie", cookie);

    const csrf = parseCsrf(cookie);
    if (csrf) headers.set("x-csrftoken", csrf);

    const host = new URL(upstream).host;
    headers.set("origin", upstream);
    const referer = request.headers.get("x-lc-referer");
    headers.set("referer", referer ? upstream + referer : upstream + "/");
    headers.set("host", host);
    if (!headers.has("user-agent")) {
      headers.set(
        "user-agent",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
          "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"
      );
    }

    const init: RequestInit = {
      method: request.method,
      headers,
      redirect: "manual",
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = await request.arrayBuffer();
    }

    let resp: Response;
    try {
      resp = await fetch(target, init);
    } catch (e) {
      return new Response("upstream fetch failed: " + String(e), { status: 502 });
    }

    const outHeaders = new Headers();
    for (const [k, v] of resp.headers) {
      if (!STRIP_RESPONSE_HEADERS.has(k.toLowerCase())) outHeaders.set(k, v);
    }
    for (const [k, v] of Object.entries(corsHeaders())) outHeaders.set(k, v);

    return new Response(resp.body, {
      status: resp.status,
      statusText: resp.statusText,
      headers: outHeaders,
    });
  },
};

function corsHeaders(): Record<string, string> {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "*",
  };
}
