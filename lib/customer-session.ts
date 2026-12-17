import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

/** Customer sign-in on the shop (separate from the admin sign-in). */
const COOKIE = "sm_customer";
const AUDIENCE = "customer";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set (32+ characters)");
  return new TextEncoder().encode(s);
}

export async function createCustomerSession(customerId: string) {
  const token = await new SignJWT({ sub: customerId })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroyCustomerSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in customer, or null. */
export async function getCustomer() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: AUDIENCE });
    if (!payload.sub) return null;
    const c = await db.customer.findUnique({ where: { id: payload.sub } });
    if (!c?.passwordHash) return null;
    // Changing the password signs out older sessions
    if (c.passwordChangedAt && (payload.iat ?? 0) * 1000 < c.passwordChangedAt.getTime() - 1000) return null;
    return c;
  } catch {
    return null;
  }
}

export async function requireCustomer(next = "/account") {
  const c = await getCustomer();
  if (!c) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return c;
}

/** Only allow redirects back into this site. */
export function safeNext(v: unknown, fallback = "/account") {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : fallback;
}
