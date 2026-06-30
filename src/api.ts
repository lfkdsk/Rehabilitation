import { Config } from "./config.js";
import { dlog, clip, redact, isDebug } from "./debug.js";

export interface CodeSnippet {
  lang: string;
  langSlug: string;
  code: string;
}

export interface QuestionData {
  questionId: string;
  questionFrontendId: string;
  title: string;
  titleSlug: string;
  content: string;            // HTML
  difficulty: string;
  exampleTestcases: string;   // 多行，run 时用
  sampleTestCase: string;
  codeSnippets: CodeSnippet[];
  metaData: string;
}

export interface JudgeResult {
  state: string;                 // "SUCCESS" / "PENDING" / "STARTED"
  status_msg?: string;           // "Accepted" / "Wrong Answer" / ...
  status_code?: number;
  total_correct?: number;
  total_testcases?: number;
  runtime_error?: string;
  compile_error?: string;
  full_compile_error?: string;
  code_answer?: string[];
  expected_code_answer?: string[];
  std_output?: string;
  status_runtime?: string;
  status_memory?: string;
  last_testcase?: string;
  expected_output?: string;
  [k: string]: unknown;
}

export class LeetCodeClient {
  constructor(private cfg: Config) {}

  /** 经 Worker 透传一个 LeetCode 路径 */
  private async proxy(
    path: string,
    init: { method?: string; body?: string; referer?: string; json?: boolean } = {}
  ): Promise<Response> {
    const base = this.cfg.workerUrl.replace(/\/$/, "");
    const headers: globalThis.Record<string, string> = {
      authorization: `Bearer ${this.cfg.proxySecret}`,
      "x-lc-cookie": this.cfg.cookie || "",
    };
    if (init.referer) headers["x-lc-referer"] = init.referer;
    if (init.json !== false && init.body) headers["content-type"] = "application/json";

    const method = init.method || "GET";
    const url = base + path;
    if (isDebug()) {
      dlog(`→ ${method} ${url}`);
      dlog(`  auth=Bearer ${redact(this.cfg.proxySecret)} cookie=${redact(this.cfg.cookie)}` +
        (init.referer ? ` referer=${init.referer}` : ""));
      if (init.body) dlog(`  body=${clip(init.body, 500)}`);
    }

    const t0 = Date.now();
    let resp: Response;
    try {
      resp = await fetch(url, { method, headers, body: init.body });
    } catch (e) {
      dlog(`✗ fetch 抛错：${e instanceof Error ? e.stack || e.message : String(e)}`);
      throw new Error(
        `连不上中转 Worker（${url}）：${e instanceof Error ? e.message : String(e)}` +
          "。检查 lc config 的 workerUrl 是否正确、网络是否可达。"
      );
    }
    dlog(`← ${resp.status} ${resp.statusText} (${Date.now() - t0}ms) ${method} ${path}`);
    return resp;
  }

  async graphql<T = any>(query: string, variables: Record<string, unknown>): Promise<T> {
    const resp = await this.proxy("/graphql/", {
      method: "POST",
      body: JSON.stringify({ query, variables }),
    });
    const text = await resp.text();
    if (!resp.ok) {
      throw new Error(`GraphQL ${resp.status}: ${clip(text)}`);
    }
    let parsed: any;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(
        `返回不是 JSON（多半是 Worker/Cookie 配置问题或被风控）：${clip(text, 200)}`
      );
    }
    if (parsed.errors) throw new Error(`GraphQL error: ${JSON.stringify(parsed.errors)}`);
    return parsed.data as T;
  }

  /** 校验登录态，返回用户名（未登录返回 null） */
  async userStatus(): Promise<string | null> {
    const query = `query { userStatus { isSignedIn username } }`;
    const data = await this.graphql<{ userStatus: { isSignedIn: boolean; username: string } | null }>(
      query,
      {}
    );
    return data.userStatus?.isSignedIn ? data.userStatus.username : null;
  }

  /** 判断响应是否是“登录失效”，是则抛出友好提示 */
  private checkAuth(status: number, text: string): void {
    const looksLikeLogin =
      status === 401 ||
      status === 403 ||
      /\/accounts\/login|csrf|authentication credentials|not.*signed/i.test(text);
    if (looksLikeLogin) {
      throw new Error("登录已失效（cookie 过期）。重跑：lc login");
    }
  }

  async getQuestion(slug: string): Promise<QuestionData> {
    const query = `
      query questionData($titleSlug: String!) {
        question(titleSlug: $titleSlug) {
          questionId
          questionFrontendId
          title
          titleSlug
          content
          difficulty
          exampleTestcases
          sampleTestCase
          metaData
          codeSnippets { lang langSlug code }
        }
      }`;
    const data = await this.graphql<{ question: QuestionData | null }>(query, { titleSlug: slug });
    if (!data.question) throw new Error(`未找到题目：${slug}（可能是会员题或 slug 不对）`);
    return data.question;
  }

  /** 运行（自测）—— 返回 interpret_id */
  async interpret(
    slug: string,
    questionId: string,
    lang: string,
    code: string,
    dataInput: string
  ): Promise<string> {
    const resp = await this.proxy(`/problems/${slug}/interpret_solution/`, {
      method: "POST",
      referer: `/problems/${slug}/`,
      body: JSON.stringify({
        lang,
        question_id: questionId,
        typed_code: code,
        data_input: dataInput,
      }),
    });
    const text = await resp.text();
    if (!resp.ok) {
      this.checkAuth(resp.status, text);
      throw new Error(`run 失败 ${resp.status}: ${clip(text)}`);
    }
    const j = JSON.parse(text);
    if (!j.interpret_id) throw new Error(`run 未返回 interpret_id: ${clip(text, 200)}`);
    return j.interpret_id as string;
  }

  /** 提交 —— 返回 submission_id */
  async submit(slug: string, questionId: string, lang: string, code: string): Promise<string> {
    const resp = await this.proxy(`/problems/${slug}/submit/`, {
      method: "POST",
      referer: `/problems/${slug}/`,
      body: JSON.stringify({
        lang,
        question_id: questionId,
        typed_code: code,
      }),
    });
    const text = await resp.text();
    if (!resp.ok) {
      this.checkAuth(resp.status, text);
      throw new Error(`submit 失败 ${resp.status}: ${clip(text)}`);
    }
    const j = JSON.parse(text);
    if (j.submission_id == null) throw new Error(`submit 未返回 submission_id: ${clip(text, 200)}`);
    return String(j.submission_id);
  }

  /** 轮询判题结果（run 与 submit 共用） */
  async poll(checkId: string, timeoutMs = 30000): Promise<JudgeResult> {
    const start = Date.now();
    let delay = 800;
    while (Date.now() - start < timeoutMs) {
      const resp = await this.proxy(`/submissions/detail/${checkId}/check/`);
      const text = await resp.text();
      if (resp.ok) {
        const j = JSON.parse(text) as JudgeResult;
        dlog(`poll ${checkId}: state=${j.state}`);
        if (j.state === "SUCCESS") return j;
      } else {
        dlog(`poll ${checkId}: HTTP ${resp.status} ${clip(text, 120)}`);
      }
      await sleep(delay);
      delay = Math.min(delay + 400, 2500);
    }
    throw new Error("判题超时");
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
