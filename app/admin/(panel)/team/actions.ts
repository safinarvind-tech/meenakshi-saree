"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import type { AdminRole } from "@/generated/prisma/client";

export type TeamState = { ok?: boolean; error?: string; message?: string };

const ROLES = ["OWNER", "MANAGER", "STAFF"] as const;

const addSchema = z.object({
  name: z.string().trim().min(2, "Enter their name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  password: z.string().min(10, "The password needs at least 10 characters.").max(200),
  role: z.enum(ROLES, { error: "Choose what they can do." }),
});

/** Owner: give someone their own admin login. */
export async function addAdmin(_prev: TeamState, formData: FormData): Promise<TeamState> {
  await requireAdmin(["OWNER"]);
  const parsed = addSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password, role } = parsed.data;
  if (await db.adminUser.findUnique({ where: { email }, select: { id: true } })) return { error: `${email} already has an admin login.` };
  await db.adminUser.create({ data: { name, email, role, passwordHash: await bcrypt.hash(password, 12) } });
  revalidatePath("/admin/team");
  return { ok: true, message: `${email} can now log in at /admin with the password you set.` };
}

/** Loads another admin for a change, refusing changes to yourself and to the last active owner. */
async function other(id: string) {
  const me = await requireAdmin(["OWNER"]);
  if (id === me.id) return { error: "To change your own login, use My account." } as const;
  const target = await db.adminUser.findUnique({ where: { id } });
  if (!target) return { error: "This login no longer exists." } as const;
  return { target } as const;
}

async function lastOwner(id: string) {
  const owners = await db.adminUser.count({ where: { role: "OWNER", active: true, id: { not: id } } });
  return owners === 0;
}

export async function setAdminRole(id: string, role: AdminRole): Promise<TeamState> {
  if (!ROLES.includes(role)) return { error: "Unknown role." };
  const r = await other(id);
  if ("error" in r) return { error: r.error };
  if (r.target.role === "OWNER" && role !== "OWNER" && (await lastOwner(id))) return { error: "Keep at least one owner." };
  await db.adminUser.update({ where: { id }, data: { role } });
  revalidatePath("/admin/team");
  return { ok: true };
}

/** Switching a login off signs that person out straight away (every page checks it). */
export async function setAdminActive(id: string, active: boolean): Promise<TeamState> {
  const r = await other(id);
  if ("error" in r) return { error: r.error };
  if (!active && r.target.role === "OWNER" && (await lastOwner(id))) return { error: "Keep at least one owner." };
  await db.adminUser.update({ where: { id }, data: { active } });
  revalidatePath("/admin/team");
  return { ok: true };
}

const passwordSchema = z.string().min(10, "The password needs at least 10 characters.").max(200);

/** Owner sets a new password for someone who forgot theirs; it signs them out everywhere. */
export async function setAdminPassword(id: string, password: string): Promise<TeamState> {
  const r = await other(id);
  if ("error" in r) return { error: r.error };
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.adminUser.update({
    where: { id },
    data: { passwordHash: await bcrypt.hash(parsed.data, 12), passwordChangedAt: new Date() },
  });
  return { ok: true, message: "Password changed. Share it with them privately." };
}

export async function removeAdmin(id: string): Promise<TeamState> {
  const r = await other(id);
  if ("error" in r) return { error: r.error };
  if (r.target.role === "OWNER" && (await lastOwner(id))) return { error: "Keep at least one owner." };
  await db.adminUser.delete({ where: { id } });
  revalidatePath("/admin/team");
  return { ok: true };
}
