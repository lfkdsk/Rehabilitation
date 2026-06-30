#!/usr/bin/env bash
# 一键初始化：部署你自己的 Cloudflare Worker 中转 + 生成密钥 + 写好本地配置。
# 用法：npm run setup   （或 bash scripts/setup.sh）
set -euo pipefail
cd "$(dirname "$0")/.."

bold() { printf '\033[1m%s\033[0m\n' "$1"; }
ok()   { printf '\033[32m✓ %s\033[0m\n' "$1"; }
warn() { printf '\033[33m! %s\033[0m\n' "$1"; }
die()  { printf '\033[31m✗ %s\033[0m\n' "$1" >&2; exit 1; }

bold "LeetCode 复健工具 · 一键初始化"
echo

# 1. Node ≥ 18（联网命令依赖全局 fetch）
if command -v nvm >/dev/null 2>&1 || [ -s "$HOME/.nvm/nvm.sh" ]; then
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"; \. "$NVM_DIR/nvm.sh" >/dev/null 2>&1 || true
fi
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
if [ "$NODE_MAJOR" -lt 18 ]; then
  if command -v nvm >/dev/null 2>&1; then nvm install 20 >/dev/null && nvm use 20 >/dev/null; fi
  NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
fi
[ "$NODE_MAJOR" -lt 18 ] && die "需要 Node ≥ 18（当前 $(node -v 2>/dev/null || echo 无)）"
ok "Node $(node -v)"

# 2. 依赖
[ -d node_modules ] || { echo "安装依赖…"; npm install >/dev/null; }
ok "依赖就绪"

# 3. Cloudflare 登录
if ! npx wrangler whoami >/dev/null 2>&1; then
  bold "→ 需要登录 Cloudflare（浏览器授权一次）"
  npx wrangler login
fi
ok "Cloudflare 已登录"

# 4. 部署 Worker，抓取分配到的 URL
bold "→ 部署中转 Worker…"
DEPLOY_OUT="$(npx wrangler deploy --config worker/wrangler.toml 2>&1)" || { echo "$DEPLOY_OUT"; die "部署失败"; }
WORKER_URL="$(printf '%s\n' "$DEPLOY_OUT" | grep -oE 'https://[a-zA-Z0-9.-]+\.workers\.dev' | head -1)"
[ -z "$WORKER_URL" ] && { echo "$DEPLOY_OUT"; die "没能从部署输出里解析出 Worker URL"; }
ok "中转 URL：$WORKER_URL"

# 5. 生成密钥并设进 Worker
SECRET="$(openssl rand -hex 24)"
printf '%s\n' "$SECRET" | npx wrangler secret put PROXY_SECRET --config worker/wrangler.toml >/dev/null
ok "已生成并设置 PROXY_SECRET"

# 6. 写本地 lc 配置
DEFAULT_LANG="${LC_LANG:-python3}"
npx tsx src/index.ts config --worker "$WORKER_URL" --secret "$SECRET" --lang "$DEFAULT_LANG" >/dev/null
ok "本地配置已写入 ~/.lc-rehab/config.json"

# 7. 探活
CODE="$(curl -s -o /dev/null -w '%{http_code}' "$WORKER_URL/")"
[ "$CODE" = "200" ] && ok "中转探活 HTTP 200" || warn "中转探活返回 $CODE（稍等片刻 DNS 生效后重试）"

echo
bold "完成！下一步："
echo "  1) 把工具装到 PATH（可选）：     npm run binary && cp dist/lc /usr/local/bin/lc"
echo "     或开发模式直接用：           npx tsx src/index.ts <命令>"
echo "  2) 登录 LeetCode：               lc login        （macOS+Chrome 自动抓 cookie）"
echo "  3) 开刷：                        lc today"
echo
warn "密钥已存进配置，建议另存一份到密码管理器："
echo "     PROXY_SECRET = $SECRET"
