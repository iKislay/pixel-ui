import { afterEach, describe, expect, it, vi } from "vitest";
import { hasPro, isBlocked, isLicensed, recordFailure, retryAfter } from "@/lib/pro";

function polar(status: number, body: unknown = {}) {
  const fetchMock = vi.fn(async () => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("isLicensed", () => {
  it("accepts a granted key and caches it", async () => {
    const fetchMock = polar(200, { status: "granted" });
    expect(await isLicensed("granted-key", 0)).toBe(true);
    expect(await isLicensed("granted-key", 1000)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("checks the key again once the cache expires", async () => {
    const fetchMock = polar(200, { status: "granted" });
    await isLicensed("expiring-key", 0);
    await isLicensed("expiring-key", 5 * 60_000 + 1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejects a key polar does not know", async () => {
    polar(404, { error: "ResourceNotFound" });
    expect(await isLicensed("unknown-key", 0)).toBe(false);
  });

  it("throws instead of granting when polar is down", async () => {
    polar(500);
    await expect(isLicensed("outage-key", 0)).rejects.toThrow();
  });

  it("scopes the check to the pro benefit", async () => {
    vi.stubEnv("POLAR_PRO_BENEFIT_ID", "benefit-1");
    const fetchMock = polar(200, { status: "granted" });
    await isLicensed("scoped-key", 0);
    const init = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init[1].body)).benefit_id).toBe("benefit-1");
    vi.unstubAllEnvs();
  });
});

describe("failure limit", () => {
  it("blocks an ip after 20 bad keys until the window ends", () => {
    for (let i = 0; i < 19; i++) recordFailure("1.1.1.1", 0);
    expect(isBlocked("1.1.1.1", 0)).toBe(false);
    recordFailure("1.1.1.1", 0);
    expect(isBlocked("1.1.1.1", 0)).toBe(true);
    expect(retryAfter("1.1.1.1", 0)).toBe(600);
    expect(isBlocked("1.1.1.1", 10 * 60_000 + 1)).toBe(false);
  });
});

describe("hasPro", () => {
  function customers(list: { id: string; email: string }[], grants: Record<string, string[]>) {
    const fetchMock = vi.fn(async (url: string) => {
      const state = /customers\/([^/]+)\/state/.exec(url);
      if (state) return Response.json({ granted_benefits: (grants[state[1]] ?? []).map((benefit_id) => ({ benefit_id })) });
      return Response.json({ items: list });
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("finds a buyer whose customer holds the pro benefit, and caches it", async () => {
    vi.stubEnv("POLAR_PRO_BENEFIT_ID", "benefit-1");
    const fetchMock = customers([{ id: "c1", email: "buyer@example.com" }], { c1: ["benefit-1"] });
    expect(await hasPro("Buyer@Example.com", 0)).toBe(true);
    expect(await hasPro("buyer@example.com", 1000)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toContain("email=buyer%40example.com");
  });

  it("refuses a customer without the pro benefit", async () => {
    vi.stubEnv("POLAR_PRO_BENEFIT_ID", "benefit-1");
    customers([{ id: "c2", email: "other@example.com" }], { c2: ["benefit-2"] });
    expect(await hasPro("other@example.com", 0)).toBe(false);
  });

  it("ignores customers polar returns under a different email", async () => {
    vi.stubEnv("POLAR_PRO_BENEFIT_ID", "benefit-1");
    customers([{ id: "c3", email: "someone-else@example.com" }], { c3: ["benefit-1"] });
    expect(await hasPro("me@example.com", 0)).toBe(false);
  });

  it("throws instead of granting when polar is down", async () => {
    polar(500);
    await expect(hasPro("outage@example.com", 0)).rejects.toThrow();
  });
});
