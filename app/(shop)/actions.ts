"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp, rateLimit, TOO_MANY } from "@/lib/rate-limit";

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

const emailSchema = z.object({ email: z.email("Please enter a valid email address.") });

export async function subscribe(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await rateLimit(`subscribe:${await clientIp()}`, 5, 3600)).ok) return { message: TOO_MANY };
  const parsed = emailSchema.safeParse({ email: String(formData.get("email") ?? "").trim().toLowerCase() });
  if (!parsed.success) return { message: parsed.error.issues[0].message };
  await db.subscriber.upsert({ where: { email: parsed.data.email }, update: {}, create: { email: parsed.data.email } });
  return { ok: true, message: "Thank you! You'll be the first to see new weaves." };
}
