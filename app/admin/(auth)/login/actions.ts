"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { clearRateLimit, clientIp, rateLimit } from "@/lib/rate-limit";
import { createAdminSession, destroyAdminSession } from "@/lib/session";

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export async function login(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  const ip = await clientIp();

  // 5 tries per email and 20 per IP address, every 15 minutes
  const [byEmail, byIp] = await Promise.all([rateLimit(`login:email:${email}`, 5, 900), rateLimit(`login:ip:${ip}`, 20, 900)]);
  if (!byEmail.ok || !byIp.ok) return { error: "Too many attempts. Please wait 15 minutes and try again." };

  const admin = await db.adminUser.findUnique({ where: { email } });
  // Always run bcrypt so response time doesn't reveal whether the email exists.
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !admin.active || !ok) return { error: "Incorrect email or password." };

  await clearRateLimit(`login:email:${email}`);
  await db.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await createAdminSession(admin.id);
  redirect("/admin");
}

export async function logout() {
  await destroyAdminSession();
  redirect("/admin/login");
}
