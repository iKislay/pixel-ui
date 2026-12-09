import { afterEach, describe, expect, it, vi } from "vitest";

// a fake upstash: commands posted to the redis url run against a map, anything else is polar granting the key
function fakeStores(granted: boolean) {
  const store = new Map<string, string>();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (!url.startsWith("https://redis.test")) return Response.json({ status: granted ? "granted" : "revoked" }, { status: granted ? 200 : 404 });
      const [cmd, key, value, flag] = JSON.parse(String(init?.body)) as string[];
      if (cmd === "GET") return Response.json({ result: store.get(key) ?? null });
      if (cmd === "SET") {
        if (flag === "NX" && store.has(key)) return Response.json({ result: null });
        store.set(key, value);
        return Response.json({ result: "OK" });
      }
      return Response.json({ result: null });
    }),
  );
}

async function load() {
  vi.resetModules();
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
  return import("@/lib/pro");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("linking a license key to an account", () => {
  it("links a valid key to one account only", async () => {
    fakeStores(true);
    const { linkLicense } = await load();
    expect(await linkLicense("a@x.dev", "key-123456")).toBe("linked");
    expect(await linkLicense("A@x.dev ", "key-123456")).toBe("linked");
    expect(await linkLicense("b@x.dev", "key-123456")).toBe("taken");
  });

  it("refuses a key polar does not grant", async () => {
    fakeStores(false);
    const { linkLicense } = await load();
    expect(await linkLicense("a@x.dev", "bad-key-1")).toBe("invalid");
  });
});
