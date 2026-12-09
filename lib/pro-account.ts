import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { licenseLink } from "@/lib/db/schema";
import { hasPro, isKeyGranted, keyOwner } from "@/lib/pro";

type Account = { id: string; email: string; emailVerified: boolean };

const isUniqueViolation = (error: unknown) =>
  (error as { code?: string })?.code === "23505" || (error as { cause?: { code?: string } })?.cause?.code === "23505";

// for a buyer whose google email is not the one they paid with; a key serves one account, and linking another key replaces it
export async function linkLicense(userId: string, key: string): Promise<"linked" | "invalid" | "taken"> {
  const owner = await keyOwner(key);
  if (!owner) return "invalid";
  const [held] = await db.select({ userId: licenseLink.userId }).from(licenseLink).where(eq(licenseLink.licenseKeyId, owner.id));
  if (held) return held.userId === userId ? "linked" : "taken";
  try {
    await db
      .insert(licenseLink)
      .values({ userId, licenseKeyId: owner.id, polarCustomerId: owner.customerId })
      .onConflictDoUpdate({ target: licenseLink.userId, set: { licenseKeyId: owner.id, polarCustomerId: owner.customerId, createdAt: new Date() } });
    return "linked";
  } catch (error) {
    // two accounts linking the same key at once: the unique key id lets only one win
    if (isUniqueViolation(error)) return "taken";
    throw error;
  }
}

// the purchase email first, then a linked key, which polar is asked about again so a revoked key stops working
export async function hasProAccount(account: Account) {
  if (account.emailVerified && (await hasPro(account.email))) return true;
  const [link] = await db.select({ keyId: licenseLink.licenseKeyId }).from(licenseLink).where(eq(licenseLink.userId, account.id));
  return !!link && (await isKeyGranted(link.keyId));
}
