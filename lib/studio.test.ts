import { describe, expect, it } from "vitest";
import { chains, type Block } from "@/lib/studio";

const block = (id: string, link: Block["link"] = "stack"): Block => ({ id, entry: id, fields: {}, link });
const ids = (blocks: Block[]) => chains(blocks).map((c) => c.map((b) => b.id));

describe("chains", () => {
  it("keeps stacked blocks apart", () => {
    expect(ids([block("a"), block("b")])).toEqual([["a"], ["b"]]);
  });

  it("joins a flow with the block after it", () => {
    expect(ids([block("a", "flow"), block("b"), block("c")])).toEqual([["a", "b"], ["c"]]);
  });

  it("runs consecutive flows into one chain", () => {
    expect(ids([block("a", "flow"), block("b", "flow"), block("c")])).toEqual([["a", "b", "c"]]);
  });

  it("ignores a flow on the last block", () => {
    expect(ids([block("a"), block("b", "flow")])).toEqual([["a"], ["b"]]);
  });
});
