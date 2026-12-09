import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { user } from "@/lib/db/schema";
import { testDb } from "@/lib/db/test-db";
import { emptyDoc } from "@/lib/design/doc";
import { build, createNode } from "@/lib/design/node";

const state = vi.hoisted(() => ({ db: undefined as unknown, userId: null as string | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return state.db;
  },
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: async () => (state.userId ? { user: { id: state.userId } } : null) } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

beforeEach(async () => {
  const db = await testDb();
  await db.insert(user).values([
    { id: "u1", name: "Ada", email: "ada@example.com" },
    { id: "u2", name: "Bo", email: "bo@example.com" },
  ]);
  state.db = db;
  state.userId = "u1";
});

afterEach(() => vi.useRealTimers());

const siteWithText = () => {
  const root = emptyDoc().root;
  root.slots.pages = [createNode("page", { slots: { items: [build("text")] } })];
  return { root, saved: 1 };
};

const put = (body: unknown) => new Request("http://x/api/sites", { method: "PUT", body: JSON.stringify(body) });

describe("saved sites", () => {
  it("keeps each account's sites apart", async () => {
    const { GET, PUT } = await import("@/app/api/sites/route");
    expect((await PUT(put(siteWithText()))).status).toBe(200);
    expect((await (await GET()).json()).sites).toHaveLength(1);
    state.userId = "u2";
    expect((await (await GET()).json()).sites).toHaveLength(0);
  });

  it("updates a site in place and deletes it once emptied", async () => {
    const { GET, PUT } = await import("@/app/api/sites/route");
    const s = siteWithText();
    await PUT(put(s));
    await PUT(put({ ...s, saved: 2 }));
    expect((await (await GET()).json()).sites).toHaveLength(1);
    await PUT(put({ root: { ...s.root, slots: { ...s.root.slots, pages: [createNode("page")] } }, saved: 3 }));
    expect((await (await GET()).json()).sites).toHaveLength(0);
  });

  it("refuses anyone signed out", async () => {
    const { GET } = await import("@/app/api/sites/route");
    state.userId = null;
    expect((await GET()).status).toBe(401);
  });
});

describe("shared sites", () => {
  const ctx = (id: string) => ({ params: Promise.resolve({ id }) }) as never;

  it("stores a site under a short id and reads it back", async () => {
    const { POST } = await import("@/app/api/share/route");
    const { GET } = await import("@/app/api/share/[id]/route");
    const res = await POST(new Request("http://x/api/share", { method: "POST", body: JSON.stringify({ root: siteWithText().root }) }));
    const { id } = await res.json();
    expect(id).toMatch(/^[a-f0-9]{12}$/);
    const read = await GET(new Request("http://x"), ctx(id));
    expect(read.status).toBe(200);
    expect((await read.json()).root.kind).toBe("template");
  });

  it("forgets a share once it expires", async () => {
    const { POST } = await import("@/app/api/share/route");
    const { GET } = await import("@/app/api/share/[id]/route");
    const { id } = await (await POST(new Request("http://x/api/share", { method: "POST", body: JSON.stringify({ root: siteWithText().root }) }))).json();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 366 * 24 * 3600 * 1000);
    expect((await GET(new Request("http://x"), ctx(id))).status).toBe(404);
  });

  it("answers not found for an id that is not one", async () => {
    const { GET } = await import("@/app/api/share/[id]/route");
    expect((await GET(new Request("http://x"), ctx("../etc"))).status).toBe(404);
  });
});
