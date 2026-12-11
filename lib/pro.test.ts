import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanRef, forgetPro, hasProAccount, proKey } from "@/lib/pro";

describe("cleanRef", () => {
  it("keeps a plain affiliate handle, lowercased", () => {
    expect(cleanRef(" Kislay_Dev ")).toBe("kislay_dev");
  });

  it("drops anything that is not a short handle", () => {
    expect(cleanRef(null)).toBeNull();
    expect(cleanRef("")).toBeNull();
    expect(cleanRef("a b")).toBeNull();
    expect(cleanRef("<script>")).toBeNull();
    expect(cleanRef("x".repeat(33))).toBeNull();
  });
});

// polar as a fake: u-own bought while signed in, bo@example.com bought on polar directly, u-refund's grant is gone
const pro = { benefit_id: "pro", properties: { license_key_id: "k1" } };
const state = (grants: unknown[]) => Response.json({ granted_benefits: grants });
const routes: Record<string, () => Response> = {
  "/v1/customers/external/u-own/state": () => state([{ benefit_id: "other", properties: {} }, pro]),
  "/v1/customers/external/u-refund/state": () => state([]),
  "/v1/customers/?email=bo%40example.com&organization_id=org": () => Response.json({ items: [{ id: "c-bo", email: "Bo@example.com" }] }),
  "/v1/customers/c-bo/state": () => state([pro]),
  "/v1/license-keys/k1": () => Response.json({ key: "PIXELUI_PRO-SECRET" }),
};

describe("pro on an account", () => {
  const calls: string[] = [];
  beforeEach(() => {
    calls.length = 0;
    vi.stubEnv("POLAR_PRO_BENEFIT_ID", "pro");
    vi.stubEnv("POLAR_ORGANIZATION_ID", "org");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const path = url.replace("https://api.polar.sh", "");
        calls.push(path);
        if (path.includes("down")) return new Response("", { status: 500 });
        return routes[path]?.() ?? (path.includes("?email=") ? Response.json({ items: [] }) : new Response("", { status: 404 }));
      }),
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const account = (id: string, email = `${id}@example.com`, emailVerified = true) => ({ id, email, emailVerified });

  it("finds a purchase made while signed in by the account id", async () => {
    expect(await hasProAccount(account("u-own", "typed-another@example.com"))).toBe(true);
  });

  it("finds a purchase made on polar with the same verified email", async () => {
    expect(await hasProAccount(account("u-bo", " BO@example.com"))).toBe(true);
  });

  it("does not trust an email google has not verified", async () => {
    expect(await hasProAccount(account("u-bo-unverified", "bo@example.com", false))).toBe(false);
    expect(calls.some((c) => c.includes("?email="))).toBe(false);
  });

  it("says no once polar has taken the grant back, and for strangers", async () => {
    expect(await hasProAccount(account("u-refund"))).toBe(false);
    expect(await hasProAccount(account("u-stranger"))).toBe(false);
  });

  it("throws when polar is down instead of answering no", async () => {
    await expect(hasProAccount(account("u-down"))).rejects.toThrow();
  });

  it("caches an answer until checkout forgets it", async () => {
    await hasProAccount(account("u-cache"));
    await hasProAccount(account("u-cache"));
    expect(calls.filter((c) => c.includes("external/u-cache"))).toHaveLength(1);
    await forgetPro("u-cache");
    await hasProAccount(account("u-cache"));
    expect(calls.filter((c) => c.includes("external/u-cache"))).toHaveLength(2);
  });

  it("hands the license key only to its owner", async () => {
    expect(await proKey(account("u-own"))).toBe("PIXELUI_PRO-SECRET");
    expect(await proKey(account("u-bo", "bo@example.com"))).toBe("PIXELUI_PRO-SECRET");
    expect(await proKey(account("u-stranger"))).toBeNull();
  });
});
