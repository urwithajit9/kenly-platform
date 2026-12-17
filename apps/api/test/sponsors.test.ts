import { describe, expect, it } from "vitest";
import { rank } from "../src/modules/sponsors";

const offer = (id: string, topics: string[], own = false) =>
  ({ id, tenant_id: own ? "t" : null, sponsor_name: "S", title: id, body: null, cta_label: "Go", url: "https://x.example.com", topics, collect_leads: false });

describe("offer ranking", () => {
  it("weighs missed topics over other topics and drops offers on unrelated topics", () => {
    const r = rank([offer("generic", []), offer("served", ["docker"]), offer("missed", ["rust"]), offer("other", ["golang"])], ["rust"], ["rust", "docker"]);
    expect(r.map((o) => o.id)).toEqual(["missed", "served", "generic"]);
  });
  it("prefers the workspace's own offer on a tie", () => {
    expect(rank([offer("market", ["rust"]), offer("own", ["rust"], true)], [], ["rust"])[0]!.id).toBe("own");
  });
});
