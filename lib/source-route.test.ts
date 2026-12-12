import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/source/route";

const state = vi.hoisted(() => ({ status: "yes" }));
vi.mock("@/lib/pro-status", () => ({ proStatus: async () => state.status }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

const github = vi.fn(async () => Response.json({ files: [{ content: "paid source" }] }));
const source = (name: string) => GET(new Request(`http://x/api/source?name=${name}`));

beforeEach(() => vi.stubGlobal("fetch", github));
afterEach(() => {
  vi.unstubAllGlobals();
  github.mockClear();
});

it("gives a pro account the source, and never lets it be cached", async () => {
  state.status = "yes";
  const res = await source("chat-section");
  expect(await res.text()).toBe("paid source");
  expect(res.headers.get("cache-control")).toBe("private, no-store");
});

it.each([["out", 401], ["no", 403], ["unknown", 503]])("keeps pro source from status %s", async (status, code) => {
  state.status = status;
  const res = await source("chat-section");
  expect(res.status).toBe(code);
  expect(await res.text()).not.toContain("paid source");
  expect(github).not.toHaveBeenCalled();
});

it("serves free source to anyone", async () => {
  state.status = "out";
  expect((await source("poster-sphere")).status).toBe(200);
  expect(github).not.toHaveBeenCalled();
});
