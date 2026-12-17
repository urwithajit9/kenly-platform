// Question upload parsing and validation, shared by the admin import screen and the CLI.
// Accepts JSON, CSV or Markdown; returns valid questions plus row-level errors.
import { LIMITS } from "./limits";

export type Level = "Beginner" | "Expert" | "Master";
export interface UploadQuestion {
  external_id: string | null;
  level: Level;
  question_text: string;
  options: string[];
  correct_index: number;
  explanation: string | null;
  product_hook: string | null;
  /** Topic tags (lowercase slugs, at most five); used to match sponsored offers. */
  topics: string[];
}
export interface UploadError {
  row: number;
  message: string;
}
export interface UploadResult {
  questions: UploadQuestion[];
  errors: UploadError[];
}

const LEVELS: Record<string, Level> = { beginner: "Beginner", expert: "Expert", master: "Master" };

export function normaliseText(s: string): string {
  return s.trim().replace(/\s+/g, " ").toLowerCase();
}

type Raw = Record<string, unknown>;

function validate(raw: Raw, row: number, errors: UploadError[]): UploadQuestion | null {
  const fail = (message: string) => (errors.push({ row, message }), null);
  const text = typeof raw["question"] === "string" ? raw["question"].trim() : typeof raw["question_text"] === "string" ? raw["question_text"].trim() : "";
  if (text.length < 5) return fail("question text is missing or shorter than 5 characters");
  if (text.length > 2000) return fail("question text is longer than 2000 characters");
  const level = LEVELS[String(raw["level"] ?? "").trim().toLowerCase()];
  if (!level) return fail(`level must be Beginner, Expert or Master (got "${String(raw["level"] ?? "")}")`);
  if (!Array.isArray(raw["options"])) return fail("options must be a list");
  const options = raw["options"].map((o) => String(o ?? "").trim());
  if (options.length < 2 || options.length > 6) return fail("a question needs 2 to 6 options");
  if (options.some((o) => !o)) return fail("options cannot be empty");
  if (new Set(options.map(normaliseText)).size !== options.length) return fail("options must be different from each other");
  if (raw["correct_index"] === "multiple" || raw["correct_index"] === -1) return fail("mark exactly one option as correct");
  const ci = Number(raw["correct_index"]);
  if (!Number.isInteger(ci) || ci < 0 || ci >= options.length) return fail(`correct_index must be between 0 and ${options.length - 1}`);
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const topics = parseTopics(raw["topics"]);
  if (typeof topics === "string") return fail(topics);
  return {
    external_id: str(raw["id"]) ?? str(raw["external_id"]),
    level,
    question_text: text,
    options,
    correct_index: ci,
    explanation: str(raw["explanation"]),
    product_hook: str(raw["product_hook"]),
    topics,
  };
}

export const TOPIC_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;

/** Topics from an array or a "rust; memory, async" string. Returns an error message when invalid. */
export function parseTopics(v: unknown): string[] | string {
  const list = Array.isArray(v) ? v.map(String) : typeof v === "string" ? v.split(/[;,|]/) : [];
  const tags = [...new Set(list.map((t) => t.trim().toLowerCase().replace(/\s+/g, "-")).filter(Boolean))];
  if (tags.length > 5) return "at most 5 topics per question";
  const badTag = tags.find((t) => !TOPIC_RE.test(t));
  if (badTag) return `topic "${badTag}" must be letters, digits and dashes (up to 32)`;
  return tags;
}

/** Parse CSV with quoted fields (RFC 4180 subset). */
export function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i]!;
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && input[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim()));
}

function fromCsv(input: string): Raw[] {
  const [header, ...rows] = parseCsv(input);
  if (!header) return [];
  const h = header.map((x) => x.trim().toLowerCase());
  return rows.map((r) => {
    const get = (k: string) => r[h.indexOf(k)] ?? "";
    const options = h
      .map((k, i) => (/^option_?\d$/.test(k) ? r[i] ?? "" : null))
      .filter((v): v is string => v !== null && v.trim() !== "");
    return {
      id: get("id"),
      level: get("level"),
      question: get("question"),
      options,
      correct_index: get("correct_index"),
      explanation: get("explanation"),
      product_hook: get("product_hook"),
      topics: get("topics"),
    };
  });
}

/**
 * Markdown format, one question per "##" heading:
 *   ## [Beginner] env-1
 *   Which file should never be committed?
 *   - [ ] .env.example
 *   - [x] .env
 *   > Explanation: ...
 *   > Hook: ...
 *   > Topics: env, secrets
 */
function fromMarkdown(input: string): Raw[] {
  const blocks = input.split(/^##\s+/m).slice(1);
  return blocks.map((b) => {
    const lines = b.split(/\r?\n/);
    const head = lines.shift() ?? "";
    const m = head.match(/^\[(\w+)\]\s*(.*)$/);
    const options: string[] = [];
    let correct = -1;
    const text: string[] = [];
    let explanation = "";
    let hook = "";
    let topics = "";
    for (const line of lines) {
      const opt = line.match(/^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/);
      const quote = line.match(/^\s*>\s*(explanation|hook|topics):\s*(.*)$/i);
      if (opt) {
        if (opt[1]!.toLowerCase() === "x") correct = correct === -1 ? options.length : -2;
        options.push(opt[2]!);
      } else if (quote) {
        if (quote[1]!.toLowerCase() === "hook") hook = quote[2]!;
        else if (quote[1]!.toLowerCase() === "topics") topics = quote[2]!;
        else explanation = quote[2]!;
      } else if (line.trim() && options.length === 0) text.push(line.trim());
    }
    return {
      id: m?.[2]?.trim() ?? "",
      level: m?.[1] ?? "",
      question: text.join(" "),
      options,
      correct_index: correct === -2 ? "multiple" : correct,
      explanation,
      product_hook: hook,
      topics,
    };
  });
}

export function detectFormat(filename: string, content: string): "json" | "csv" | "markdown" {
  const f = filename.toLowerCase();
  if (f.endsWith(".json")) return "json";
  if (f.endsWith(".csv")) return "csv";
  if (f.endsWith(".md") || f.endsWith(".markdown")) return "markdown";
  const t = content.trimStart();
  return t.startsWith("[") || t.startsWith("{") ? "json" : t.startsWith("##") ? "markdown" : "csv";
}

export function parseUpload(content: string, format: "json" | "csv" | "markdown"): UploadResult {
  const errors: UploadError[] = [];
  let raws: Raw[];
  try {
    if (format === "json") {
      const parsed: unknown = JSON.parse(content);
      const arr = Array.isArray(parsed) ? parsed : (parsed as { questions?: unknown }).questions;
      if (!Array.isArray(arr)) return { questions: [], errors: [{ row: 0, message: "expected a JSON array of questions" }] };
      raws = arr as Raw[];
    } else raws = format === "csv" ? fromCsv(content) : fromMarkdown(content);
  } catch (e) {
    return { questions: [], errors: [{ row: 0, message: `could not parse file: ${(e as Error).message}` }] };
  }
  if (raws.length > LIMITS.maxUploadRows) {
    return { questions: [], errors: [{ row: 0, message: `at most ${LIMITS.maxUploadRows} questions per upload` }] };
  }
  const questions: UploadQuestion[] = [];
  const seenText = new Map<string, number>();
  const seenId = new Map<string, number>();
  raws.forEach((raw, i) => {
    const row = i + 1;
    const q = validate(raw ?? {}, row, errors);
    if (!q) return;
    const key = normaliseText(q.question_text);
    if (seenText.has(key)) return void errors.push({ row, message: `duplicate of row ${seenText.get(key)}` });
    if (q.external_id && seenId.has(q.external_id)) return void errors.push({ row, message: `id "${q.external_id}" also used on row ${seenId.get(q.external_id)}` });
    seenText.set(key, row);
    if (q.external_id) seenId.set(q.external_id, row);
    questions.push(q);
  });
  return { questions, errors };
}
