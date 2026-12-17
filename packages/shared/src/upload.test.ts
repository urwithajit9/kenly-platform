import { describe, expect, it } from "vitest";
import { detectFormat, parseUpload } from "./upload";

describe("parseUpload", () => {
  it("accepts valid JSON and maps ids", () => {
    const r = parseUpload(JSON.stringify([{ id: "q1", level: "beginner", question: "What is a .env file?", options: ["A", "B"], correct_index: 1 }]), "json");
    expect(r.errors).toEqual([]);
    expect(r.questions[0]).toMatchObject({ external_id: "q1", level: "Beginner", correct_index: 1 });
  });
  it("reports row-level errors", () => {
    const r = parseUpload(JSON.stringify([
      { level: "Guru", question: "Valid text here", options: ["a", "b"], correct_index: 0 },
      { level: "Expert", question: "Valid text here", options: ["a", "a"], correct_index: 0 },
      { level: "Expert", question: "Valid text here", options: ["a", "b"], correct_index: 2 },
    ]), "json");
    expect(r.questions).toHaveLength(0);
    expect(r.errors.map((e) => e.row)).toEqual([1, 2, 3]);
  });
  it("flags duplicate questions within a file", () => {
    const q = { level: "Expert", question: "Same   question text", options: ["a", "b"], correct_index: 0 };
    const r = parseUpload(JSON.stringify([q, { ...q, question: "same question text" }]), "json");
    expect(r.questions).toHaveLength(1);
    expect(r.errors[0]?.message).toMatch(/duplicate of row 1/);
  });
  it("parses CSV with quoted commas", () => {
    const csv = 'id,level,question,option_1,option_2,option_3,correct_index\nc1,Master,"Which, exactly?",yes,no,"maybe, later",2\n';
    const r = parseUpload(csv, "csv");
    expect(r.errors).toEqual([]);
    expect(r.questions[0]?.options).toEqual(["yes", "no", "maybe, later"]);
  });
  it("parses Markdown and requires exactly one correct option", () => {
    const md = "## [Beginner] m1\nWhich file holds secrets?\n- [ ] README\n- [x] .env\n> Explanation: It is local.\n\n## [Expert] m2\nPick two?\n- [x] a\n- [x] b\n";
    const r = parseUpload(md, "markdown");
    expect(r.questions).toHaveLength(1);
    expect(r.questions[0]).toMatchObject({ external_id: "m1", correct_index: 1, explanation: "It is local." });
    expect(r.errors[0]).toMatchObject({ row: 2, message: "mark exactly one option as correct" });
  });
  it("detects formats", () => {
    expect(detectFormat("q.md", "")).toBe("markdown");
    expect(detectFormat("x", "[{}]")).toBe("json");
  });

  it("reads topic tags from CSV, Markdown and JSON", () => {
    const csv = parseUpload("level,question,option_1,option_2,correct_index,topics\nBeginner,What is a crate?,A,B,0,Rust; Cargo Build", "csv");
    expect(csv.questions[0]!.topics).toEqual(["rust", "cargo-build"]);
    const md = parseUpload("## [Beginner] t1\nWhat is a crate?\n- [x] A\n- [ ] B\n> Topics: rust, cargo", "markdown");
    expect(md.questions[0]!.topics).toEqual(["rust", "cargo"]);
    const js = parseUpload(JSON.stringify([{ level: "Beginner", question: "What is a crate?", options: ["A", "B"], correct_index: 0, topics: ["a", "b", "c", "d", "e", "f"] }]), "json");
    expect(js.errors[0]!.message).toMatch(/at most 5 topics/);
  });
});
