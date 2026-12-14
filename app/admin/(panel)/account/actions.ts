"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit, TOO_MANY } from "@/lib/rate-limit";
import { createAdminSession, requireAdmin } from "@/lib/session";

type State = { ok?: boolean; error?: string };

const schema = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    next: z.string().min(10, "Use at least 10 characters.").max(200),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { message: "The new passwords don't match." });

export async function changePassword(_prev: State, formData: FormData): Promise<State> {
  const admin = await requireAdmin();
  if (!(await rateLimit(`password:${admin.id}`, 5, 900)).ok) return { error: TOO_MANY };
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!(await bcrypt.compare(parsed.data.current, admin.passwordHash))) return { error: "Your current password is wrong." };
  if (parsed.data.next === parsed.data.current) return { error: "Choose a password different from the current one." };

  await db.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.next, 12), passwordChangedAt: new Date() },
  });
  // Every other device is signed out; this one gets a fresh session
  await createAdminSession(admin.id);
  return { ok: true };
}
