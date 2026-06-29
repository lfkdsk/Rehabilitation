#!/usr/bin/env bash
# 用 Node 20 SEA（单文件可执行档）把 lc 打成不依赖 node 的二进制。
# 需要 Node >= 20。产物：dist/lc
set -euo pipefail

cd "$(dirname "$0")/.."

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "需要 Node >= 20（当前 $(node -v)）。先 nvm use 20" >&2
  exit 1
fi

echo "[1/5] tsc + esbuild 打包成单文件 CJS…"
npm run bundle >/dev/null

echo "[2/5] 生成 SEA 配置…"
cat > dist/sea-config.json <<'JSON'
{
  "main": "dist/lc.cjs",
  "output": "dist/lc.blob",
  "disableExperimentalSEAWarning": true
}
JSON

echo "[3/5] 生成 SEA blob…"
node --experimental-sea-config dist/sea-config.json

echo "[4/5] 复制 node 运行时为 lc…"
cp "$(command -v node)" dist/lc
# macOS 需先移除签名，注入后再重新签名
if [[ "$(uname)" == "Darwin" ]]; then
  codesign --remove-signature dist/lc || true
fi

echo "[5/5] 注入 blob…"
POSTJECT_ARGS=(dist/lc NODE_SEA_BLOB dist/lc.blob
  --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2)
if [[ "$(uname)" == "Darwin" ]]; then
  POSTJECT_ARGS+=(--macho-segment-name NODE_SEA)
fi
npx postject "${POSTJECT_ARGS[@]}"

if [[ "$(uname)" == "Darwin" ]]; then
  codesign --sign - dist/lc || true
fi
chmod +x dist/lc

echo
echo "✓ 二进制已生成：dist/lc（$(du -h dist/lc | cut -f1)）"
echo "  试运行： ./dist/lc plan"
