import { describe, expect, it } from "vitest";
import { createAuth } from "@/lib/auth-config";
import { testDb } from "@/lib/db/test-db";

describe("auth on postgres", () => {
  it("creates a user and session, reads it back, and revokes it", async () => {
    const auth = createAuth(await testDb());
    const ctx = await auth.$context;
    const user = await ctx.internalAdapter.createUser({ name: "Ada", email: "ada@example.com", emailVerified: true }, { method: "admin" });
    const session = await ctx.internalAdapter.createSession(user.id);

    const found = await ctx.internalAdapter.findSession(session.token);
    expect(found?.user.email).toBe("ada@example.com");

    await ctx.internalAdapter.deleteSession(session.token);
    expect(await ctx.internalAdapter.findSession(session.token)).toBeNull();
  });
});
