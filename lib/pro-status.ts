import { auth } from "@/lib/auth";
import { hasProAccount } from "@/lib/pro-account";

export type ProStatus = "yes" | "no" | "out" | "unknown";

// a rejected promise would take the caller down, so every failure becomes an answer
export async function proStatus(request: Headers): Promise<ProStatus> {
  try {
    const session = await auth.api.getSession({ headers: request });
    if (!session) return "out";
    return (await hasProAccount(session.user)) ? "yes" : "no";
  } catch (error) {
    console.error("pro check failed", error);
    return "unknown";
  }
}
