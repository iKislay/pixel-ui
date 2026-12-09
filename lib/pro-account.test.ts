import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { user } from "@/lib/db/schema";
import { testDb } from "@/lib/db/test-db";

const store = vi.hoisted(() => ({ db: undefined as unknown }));
vi.mock("@/lib/db", () => ({
  get db() {
    return store.db;
  },
}));

// polar as a fake: keys named "good-*" are granted and owned by customer c1, key ids starting "revoked" are revoked
function polar() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/validate")) {
        const { key } = JSON.parse(String(init?.body)) as { key: string };
        return key.startsWith("good-") ? Response.json({ id: `id-${key}`, customer_id: "c1", status: "granted" }) : Response.json({}, { status: 404 });
      }
      if (url.includes("/v1/customers/")) return Response.json({ items: [] });
      const id = decodeURIComponent(url.split("/").pop()!);
      return Response.json({ status: id.includes("revoked") ? "revoked" : "granted", benefit_id: "benefit-1", expires_at: null });
    }),
  );
}

beforeEach(async () => {
  vi.stubEnv("POLAR_PRO_BENEFIT_ID", "benefit-1");
  const db = await testDb();
  await db.insert(user).values([
    { id: "u1", name: "Ada", email: "ada@example.com", emailVerified: true },
    { id: "u2", name: "Bo", email: "bo@example.com", emailVerified: true },
  ]);
  store.db = db;
  polar();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const ada = { id: "u1", email: "ada@example.com", emailVerified: true };

describe("linking a license key to an account", () => {
  it("links a valid key, which then makes the account pro", async () => {
    const { linkLicense, hasProAccount } = await import("@/lib/pro-account");
    expect(await hasProAccount(ada)).toBe(false);
    expect(await linkLicense("u1", "good-1")).toBe("linked");
    expect(await hasProAccount(ada)).toBe(true);
  });

  it("gives a key to one account only", async () => {
    const { linkLicense } = await import("@/lib/pro-account");
    expect(await linkLicense("u1", "good-2")).toBe("linked");
    expect(await linkLicense("u1", "good-2")).toBe("linked");
    expect(await linkLicense("u2", "good-2")).toBe("taken");
  });

  it("refuses a key polar does not grant", async () => {
    const { linkLicense } = await import("@/lib/pro-account");
    expect(await linkLicense("u1", "bad-1")).toBe("invalid");
  });

  it("stops counting a linked key once polar revokes it", async () => {
    const { linkLicense, hasProAccount } = await import("@/lib/pro-account");
    expect(await linkLicense("u2", "good-revoked")).toBe("linked");
    expect(await hasProAccount({ id: "u2", email: "bo@example.com", emailVerified: true })).toBe(false);
  });

  it("stores polar's id for the key, never the key", async () => {
    const { linkLicense } = await import("@/lib/pro-account");
    await linkLicense("u1", "good-3");
    const rows = JSON.stringify(await (store.db as Awaited<ReturnType<typeof testDb>>).query.licenseLink.findMany());
    expect(rows).toContain("id-good-3");
    expect(rows).not.toContain('"good-3"');
  });
});
