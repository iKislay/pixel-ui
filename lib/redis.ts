// upstash speaks redis over plain https, so a fetch is the whole client
const URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

export const hasRedis = () => Boolean(URL && TOKEN);

export async function redis<T = unknown>(...command: (string | number)[]): Promise<T> {
  if (!URL || !TOKEN) throw new Error("redis is not configured");
  const res = await fetch(URL, {
    method: "POST",
    headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { result?: T; error?: string };
  if (!res.ok || data.error) throw new Error(`redis ${command[0]} failed: ${data.error ?? res.status}`);
  return data.result as T;
}

// true while this key has been hit at most `limit` times in the window
export async function underLimit(key: string, limit: number, seconds: number) {
  const count = await redis<number>("INCR", key);
  if (count === 1) await redis("EXPIRE", key, seconds);
  return count <= limit;
}

export const clientIp = (request: Request) => request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
