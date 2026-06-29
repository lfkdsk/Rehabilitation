/** LeetCode langSlug 与本地文件后缀 / 别名映射 */
export interface LangInfo {
  slug: string;   // LeetCode 提交用 langSlug
  ext: string;    // 本地文件后缀
  label: string;
  aliases: string[];
}

export const LANGS: LangInfo[] = [
  { slug: "java", ext: "java", label: "Java", aliases: ["java"] },
  { slug: "cpp", ext: "cpp", label: "C++", aliases: ["cpp", "c++", "cc"] },
  { slug: "python3", ext: "py", label: "Python3", aliases: ["python", "python3", "py", "py3"] },
  { slug: "typescript", ext: "ts", label: "TypeScript", aliases: ["typescript", "ts"] },
  { slug: "javascript", ext: "js", label: "JavaScript", aliases: ["javascript", "js", "node"] },
  { slug: "golang", ext: "go", label: "Go", aliases: ["go", "golang"] },
  { slug: "c", ext: "c", label: "C", aliases: ["c"] },
  { slug: "csharp", ext: "cs", label: "C#", aliases: ["csharp", "c#", "cs"] },
  { slug: "rust", ext: "rs", label: "Rust", aliases: ["rust", "rs"] },
  { slug: "kotlin", ext: "kt", label: "Kotlin", aliases: ["kotlin", "kt"] },
  { slug: "swift", ext: "swift", label: "Swift", aliases: ["swift"] },
  { slug: "ruby", ext: "rb", label: "Ruby", aliases: ["ruby", "rb"] },
  { slug: "scala", ext: "scala", label: "Scala", aliases: ["scala"] },
];

export function resolveLang(input: string): LangInfo | undefined {
  const k = input.toLowerCase();
  return LANGS.find((l) => l.slug === k || l.aliases.includes(k));
}

export function byExt(ext: string): LangInfo | undefined {
  return LANGS.find((l) => l.ext === ext.replace(/^\./, "").toLowerCase());
}
