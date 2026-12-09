import { describe, expect, it } from "vitest";
import { licenseLink, site, user } from "@/lib/db/schema";
import { testDb } from "@/lib/db/test-db";

describe("database schema", () => {
  it("applies every migration to an empty database", async () => {
    const db = await testDb();
    await db.insert(user).values({ id: "u1", name: "Ada", email: "ada@example.com" });
    expect(await db.select().from(user)).toHaveLength(1);
  });

  it("lets a license key belong to one account only", async () => {
    const db = await testDb();
    await db.insert(user).values([
      { id: "u1", name: "Ada", email: "ada@example.com" },
      { id: "u2", name: "Bo", email: "bo@example.com" },
    ]);
    await db.insert(licenseLink).values({ userId: "u1", licenseKeyId: "k1", polarCustomerId: "c1" });
    await expect(db.insert(licenseLink).values({ userId: "u2", licenseKeyId: "k1", polarCustomerId: "c1" })).rejects.toThrow();
  });

  it("removes a user's data with the user", async () => {
    const db = await testDb();
    await db.insert(user).values({ id: "u1", name: "Ada", email: "ada@example.com" });
    await db.insert(site).values({ userId: "u1", id: "s1", doc: { a: 1 } });
    await db.delete(user);
    expect(await db.select().from(site)).toHaveLength(0);
  });
});
