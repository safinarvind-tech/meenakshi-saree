import { headers } from "next/headers";
import { db } from "@/lib/db";

/**
 * Fixed-window rate limit stored in the database, so it holds across restarts and several servers.
 * Returns ok: false once `max` requests were made with this key inside `windowSeconds`.
 */
export async function rateLimit(key: string, max: number, windowSeconds: number) {
  const rows = await db.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSeconds}))
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "RateLimit"."resetAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < now() THEN now() + make_interval(secs => ${windowSeconds}) ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;
  // Now and then, clear old entries so the table stays small
  if (Math.random() < 0.01) await db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 86_400_000) } } });
  const { count, resetAt } = rows[0];
  return { ok: count <= max, retryAfterSeconds: Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 1000)) };
}

export async function clearRateLimit(key: string) {
  await db.rateLimit.deleteMany({ where: { key } });
}

/**
 * The visitor's IP address. Behind Cloudflare, cf-connecting-ip is set by Cloudflare and cannot be faked;
 * otherwise use the last address the hosting proxy added.
 * On a server with no Cloudflare in front (e.g. a VPS behind Coolify's proxy), visitors could send their own
 * cf-connecting-ip, so set CLIENT_IP_HEADER to the one header that proxy sets itself (x-real-ip for Coolify).
 */
export async function clientIp() {
  const h = await headers();
  const only = process.env.CLIENT_IP_HEADER?.trim().toLowerCase();
  if (only) return h.get(only)?.split(",").at(-1)?.trim() || "unknown";
  return h.get("cf-connecting-ip") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "unknown";
}

export const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";
