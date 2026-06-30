# lc-rehab —— LeetCode 复健工具

一个命令行刷题工具：

- **隐蔽访问** —— 所有 LeetCode 请求经你自己的 Cloudflare Worker 透传。本机只与 `*.workers.dev`（或你的自定义域）建立 TLS 连接，目标主机名 / 路径都在 TLS 内部，本地网络只能看到一个普通的 Cloudflare 域名。
- **刷题指导** —— 内置 NeetCode 150，按专题分组、难度递增的复健序列。
- **完整闭环** —— 拉题 → 本地写代码 → 在线自测 → 提交判题，全部在终端完成；支持 Java / C++ / Python / TypeScript 等多语言。
- **间隔复习** —— AC 后自动按 1/3/7/16/35 天安排复习，`lc today` 提醒到期题。

```
┌──────────┐   只看到 *.workers.dev    ┌───────────────────┐  补 Cookie/CSRF  ┌────────────┐
│ 本机 lc  │ ───── HTTPS(TLS) ───────▶ │ Cloudflare Worker │ ───────────────▶ │ leetcode.com│
└──────────┘   (路径在 TLS 内加密)      └───────────────────┘                  └────────────┘
```

> 用途：在受限网络下用自己的代理访问 LeetCode 做练习。这是个人隐私 / 自用代理，请遵守你所在网络与 LeetCode 的使用条款。

---

## 快速开始（一键）

每个人都用**自己的** Cloudflare 账号部署自己的中转（免费版即可）——中转和登录态都不共用。准备好账号后：

```bash
git clone git@github.com:lfkdsk/Rehabilitation.git && cd Rehabilitation
npm run setup        # 自动：装依赖 → 登录 CF → 部署 Worker → 生成密钥 → 写好配置
lc login             # 登录 LeetCode（macOS+Chrome 自动抓 cookie；其它平台见下）
lc today             # 开刷
```

`npm run setup` 会引导你 `wrangler login`（浏览器授权一次），随后全自动。完成后按提示把 `lc` 装进 PATH：

```bash
npm run binary && cp dist/lc /usr/local/bin/lc   # 单文件二进制，或：
npm link                                          # 用 node 跑（需 Node ≥ 18）
```

> 没有 Cloudflare 账号？去 https://dash.cloudflare.com/sign-up 注册，免费版足够。
> 想手动一步步来，看下面的「手动部署」。

### 蹭别人已搭好的 Worker（不用自己的 Cloudflare）

如果有人已经部署好 Worker 并愿意分享，你**不需要** `npm run setup`、也不需要 Cloudflare 账号。
拿到对方给的 **中转 URL** 和 **共享密钥**，跑两条命令即可：

```bash
git clone git@github.com:lfkdsk/Rehabilitation.git && cd Rehabilitation && npm install
npx tsx src/index.ts config --worker <对方给的URL> --secret <对方给的密钥> --lang python3
npx tsx src/index.ts login        # 登录你自己的 LeetCode（cookie 只走你本机→Worker→LeetCode）
npx tsx src/index.ts today
```

> Worker 是无状态转发：你提交进**你自己**的 LeetCode 账号，别人看不到你的进度。
> 但你的登录 cookie 会经过 Worker 主人的基础设施转发——**只蹭你信得过的人的 Worker**。

---

## 手动部署 Worker

需要一个 Cloudflare 账号（免费版即可）。

```bash
npm install
npx wrangler login                                   # 浏览器授权一次

# 设置代理鉴权密钥（自己随便取一个强密码，记下来）
npx wrangler secret put PROXY_SECRET --config worker/wrangler.toml

npm run worker:deploy
```

部署成功后会打印类似 `https://lc-rehab-proxy.<你的子域>.workers.dev` 的地址。

> 中国大陆站点改用 `leetcode.cn`：编辑 [worker/wrangler.toml](worker/wrangler.toml) 里的 `UPSTREAM`。
> 想更隐蔽可在 Cloudflare 给 Worker 绑一个看起来无关的自定义域名。

## 2. 配置本地 CLI

```bash
npx tsx src/index.ts config \
  --worker https://lc-rehab-proxy.xxx.workers.dev \
  --secret <你设置的 PROXY_SECRET> \
  --lang python3
```

### 登录（提交/自测需要）

**推荐：自动登录（macOS + Chrome）。** 打开登录页，登录后自动从 Chrome 抓取 cookie 并校验：

```bash
lc login                 # 打开登录页 → 你在 Chrome 登录 → 回车 → 自动抓取
lc login --no-open       # 已登录过则直接抓取，不开浏览器
lc login --profile "Profile 1"   # 指定 Chrome 多账户 profile
```

> 首次会弹**钥匙串授权框**（Chrome 用钥匙串里的密钥加密 cookie），点“允许”即可。

**手动方式（任意系统）。** 浏览器登录 → F12 → Application → Cookies，复制两个值：

```bash
lc config --cookie "LEETCODE_SESSION=<值>; csrftoken=<值>"
```

> 只看题面不需要登录；自测 / 提交需要。Cookie 会过期，过期后重跑 `lc login` 即可。

可选：`npm run build` 后 `npm link`，即可全局用 `lc` 命令代替 `npx tsx src/index.ts`。

### 打成单文件二进制（可选）

需要 **Node ≥ 20**（用 Node SEA 内嵌运行时，产物不依赖系统 node）：

```bash
nvm use 20        # 本机默认是 v16，没有全局 fetch，联网命令会失败
npm run binary    # 产物：dist/lc（约 85M，arm64 Mach-O）
./dist/lc plan

# 装到 PATH，全局直接用 lc
cp dist/lc /usr/local/bin/lc
```

> 直接用源码跑也行，但 **联网命令需要 Node ≥ 18**（依赖全局 `fetch`）。
> 二进制把运行时打包进去了，跑它时不挑系统 node 版本。

## 3. 日常刷题

```bash
lc today                      # 今日任务：到期复习 + 下一批新题
lc plan                       # 150 题进度总览
lc plan --group trees         # 看某个专题

lc show two-sum               # 看题面（题号 / slug / 序号都行：lc show 1）
lc pull two-sum               # 生成 solutions/0003-two-sum.py（含官方模板）
#   ... 编辑该文件写解法 ...
lc test two-sum               # 用样例在线自测
lc submit two-sum             # 提交判题，AC 后自动记进度并排复习

lc done two-sum --review      # 复习通过，推进到下一个间隔
lc done 49 --note "哈希分组"   # 手动标记 / 加备注（不联网）
```

题目定位支持三种 key：LeetCode 题号（`1`）、slug（`two-sum`）、或 NeetCode 序号。

## 命令速查

| 命令 | 作用 |
|------|------|
| `lc config` | 查看 / 设置 worker、secret、cookie、语言 |
| `lc login [--no-open] [--profile N]` | 打开登录页并从 Chrome 自动抓 cookie（macOS） |
| `lc whoami` | 查看当前登录态是否有效 |
| `lc doctor` | 自检：配置 / 中转可达 / 鉴权 / 登录态，逐项报告 |
| `lc reset [--progress\|--cookie\|--config\|--solutions\|--all] [--yes]` | 清理本地记录（删前确认；无参数只展示现状） |
| `-v` / `--verbose` | 任意命令加上，打印请求/响应、完整错误体、堆栈（等价 `LC_DEBUG=1`） |
| `lc plan [--group <专题>] [--all]` | 进度总览 / 专题详情 |
| `lc today [--new N] [--review N]` | 今日复习 + 新题 |
| `lc show <题>` | 显示题面 |
| `lc pull <题> [--lang L] [--force]` | 拉题生成本地文件 |
| `lc test <题> [--lang L] [--input f]` | 在线自测 |
| `lc submit <题> [--lang L]` | 提交判题 |
| `lc done <题> [--review] [--note ..]` | 手动标记进度 |

## 数据与隐私

- 配置：`~/.lc-rehab/config.json`（含 secret 与 cookie，注意保管）
- 进度：`~/.lc-rehab/progress.json`
- 解题文件：默认 `./solutions/`，已在 `.gitignore` 中（默认不入库，避免泄露刷题记录）

## 目录结构

```
worker/src/index.ts      Cloudflare Worker 透明反向代理
src/index.ts             CLI 入口
src/api.ts               经 Worker 调 LeetCode GraphQL / run / submit
src/config.ts            配置读写
src/progress.ts          进度 + 间隔复习
src/data/neetcode150.ts  NeetCode 150 题库（分组 / 难度 / 顺序 / slug）
src/commands/            各子命令
```
